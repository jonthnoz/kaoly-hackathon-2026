import { displayTemperature, parseReading } from "../src/components/pass/reading";
import { beforeEach, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { POST as diagnose } from "../src/app/api/diagnose/route";
import { DELETE as reset, GET as state, POST as act } from "../src/app/api/state/route";
import { getClientDetail, getClientsIndex, getOverview } from "../src/lib/data";

// Keep test actions in memory and exercise the offline diagnosis.
for (const key of ["ANTHROPIC_API_KEY", "GEMINI_API_KEY", "UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"]) {
  delete process.env[key];
}

beforeEach(async () => { await reset(); });

const client = getClientDetail("CLI-14483");
const clientRef = client.clientRef;
const equipementId = "EQ-156841";
const post = (handler, body) =>
  handler(new NextRequest("https://test.invalid", { method: "POST", body: JSON.stringify(body) }));

test("all SIRETs and aliases resolve to the indexed client", () => {
  const index = getClientsIndex();
  expect(index.length).toBe(getOverview().counts.clientsTotal);
  expect(new Set(index.filter((c) => c.siret).map((c) => c.siret)).size).toBe(getOverview().counts.uniqueSiretsTotal);
  for (const c of index) {
    for (const ref of [c.clientRef, ...c.aliases]) {
      expect(getClientDetail(ref)?.clientRef).toBe(c.clientRef);
    }
  }
});

test("hard failure takes precedence over noise in both briefs", async () => {
  const response = await post(diagnose, { clientRef, equipementId, symptomText: "Bruit et plus de froid" });
  const result = await response.json();
  expect(result.severity).toBe("panne_franche");
  expect(result.techBrief.smsText).toContain("P1");
  expect(result.techBrief.voiceScriptFr).toContain("urgence");
  expect(result.techBrief.voiceScriptFr).not.toContain("tournée normale");
});

test("noise alone stays preventive unless the temperature triggers an alert", async () => {
  for (const [temperatureC, priority] of [[-18, "P2"], [-5, "P1"]]) {
    const response = await post(diagnose, { clientRef, equipementId, symptomText: "Bruit", temperatureC });
    const result = await response.json();
    expect(result.mode).toBe("deterministic-catalog");
    expect(result.suggestedPriority).toStartWith(priority);
    expect(result.impactDelta.p1Prevented).toBe(0);
  }
});

test("invalid diagnoses never default to another machine", async () => {
  for (const [changes, status] of [[{ symptomText: " " }, 400], [{ symptomText: 4 }, 400],
    [{ clientRef: "%" }, 404], [{ equipementId: "unknown" }, 404]]) {
    expect((await post(diagnose, { clientRef, equipementId, symptomText: "bruit", ...changes })).status).toBe(status);
  }
});

test("invalid actions leave the counters untouched", async () => {
  const before = await (await state()).json();
  expect(before.storage).toBe("memory-fallback");
  for (const action of [
    { type: "pay_invoice", invoiceNumber: "unknown" },
    { type: "request_faas_switch", equipementId: "unknown" },
    { type: "submit_fgas_charge", equipementId, chargeKg: -1 },
    { type: "fix_fgas_violation", planifId: "unknown" },
    { type: "unlock_stock_part", planifId: "unknown" },
    { type: "unknown" },
  ]) {
    expect((await post(act, { clientRef, ...action })).status).toBe(400);
  }
  expect(await (await state()).json()).toEqual(before);
});

test("payment only credits the actual invoice amount to cash", async () => {
  const invoice = client.openInvoices[0];
  const response = await post(act, { type: "pay_invoice", clientRef, invoiceNumber: invoice.numero });
  const { counters } = await response.json();
  expect(counters.cashUnlockedEur).toBe(invoice.montantTtc);
  expect(counters.recurringResultEurYr).toBe(0);
});

test("the four demo clients can complete their eligible actions", async () => {
  const lyon = getClientDetail("411LY1350");
  const missing = lyon.machines.find((m) => m.fgasStatus === "MISSING_CHARGE");
  for (const action of [
    { type: "request_faas_switch", clientRef, equipementId },
    { type: "unlock_stock_part", clientRef: "CLI-15663", planifId: "PLAN-2026-0007" },
    { type: "submit_fgas_charge", clientRef: lyon.clientRef, equipementId: missing.equipementId, chargeKg: 3 },
    { type: "renew_contract", clientRef: lyon.clientRef },
    { type: "fix_fgas_violation", clientRef: "CLI-20232", planifId: "PLAN-2026-0030" },
  ]) {
    const response = await post(act, action);
    expect(response.status).toBe(200);
    expect((await response.json()).recentActions[0]).toMatchObject(action);
  }
});

test("the complete cold room history includes the January 12°C emergency", () => {
  const history = client.recentVisits.filter((v) => v.equipementId === equipementId);
  expect(history.find((v) => v.id === "INT-IDF-2026-00216")).toMatchObject({
    date: "2026-01-05",
    priorite: "P1",
    symptome: expect.stringContaining("12°"),
    compteRendu: expect.stringContaining("condenseur"),
  });
  expect(history).toHaveLength(15);
});

test("another phone can read the confirmation and the client's HACCP register", async () => {
  const { GET: pass } = await import("../src/app/api/pass/[clientRef]/route");
  const read = async (clientRef) =>
    (await pass(null, { params: Promise.resolve({ clientRef }) })).json();
  const visit = { type: "confirm_visit", clientRef: "CLI-15663", planifId: "PLAN-2026-0007" };
  expect((await post(act, { ...visit, clientRef })).status).toBe(400);
  const confirmed = await (await post(act, visit)).json();
  expect(confirmed.confirmedVisits[visit.planifId]).toBeTruthy();
  expect((await read(visit.clientRef)).liveVisits[0].confirmedAt).toBe(confirmed.confirmedVisits[visit.planifId]);

  const reading = { type: "haccp_signal_faible", clientRef, equipementId, temperatureC: -15, symptomText: "givre" };
  await post(act, reading);
  await post(act, { type: "haccp_ok", clientRef, equipementId, temperatureC: -18 });
  const register = (await read(clientRef)).haccpLog;
  expect(register[0].temperatureC).toBe(-18);
  expect(register[1]).toMatchObject(reading);
  expect((await read(visit.clientRef)).haccpLog).toEqual([]);
});

test("the stock briefing gives the pickup location and visit time in one short message", async () => {
  const response = await post(act, {
    type: "unlock_stock_part", clientRef: "CLI-15663", planifId: "PLAN-2026-0007",
  });
  const { smsText, voiceScriptFr } = (await response.json()).latestTechBrief;
  expect(smsText).toContain("08:00-10:00");
  expect(smsText).toContain("VEVAP-KAL-100");
  expect(smsText).toContain("13");
  expect(voiceScriptFr).toContain("Gennevilliers");
  expect(voiceScriptFr).toContain("ventilateur");
  expect(voiceScriptFr.split(/\s+/).length).toBeLessThanOrEqual(24);
});

test("the diagnosis uses the same historical rates as the dashboard", async () => {
  for (const [symptomText, rate] of [["vibre", 1.2], ["en panne", 62.1]]) {
    const response = await post(diagnose, { clientRef, equipementId, symptomText, temperatureC: -17 });
    const result = await response.json();
    expect(result.p1RiskPct).toBe(rate);
    expect(result.techBrief.voiceScriptFr).toContain("-17");
    expect(result.techBrief.voiceScriptFr.split(/\s+/).length).toBeLessThanOrEqual(28);
  }
});

test("the spoken pickup time preserves half-hour slots", async () => {
  const response = await post(act, {
    type: "unlock_stock_part", clientRef: "411LY0734", planifId: "PLAN-2026-0054",
  });
  expect((await response.json()).latestTechBrief.voiceScriptFr).toContain("13 heures 30");
});

test("Lyon plate entry reveals an overdue check in the pass and printable record", async () => {
  const { GET: pass } = await import("../src/app/api/pass/[clientRef]/route");
  const { GET: sheet } = await import("../src/app/api/attestation/[clientRef]/[eqId]/route");
  const clientRef = "411LY1350";
  const eqId = "EQ-266156";
  const context = { params: Promise.resolve({ clientRef, eqId }) };
  const print = async () => (await sheet(null, context)).text();
  expect(await print()).toContain("Charge à renseigner");
  await post(act, { type: "submit_fgas_charge", clientRef, equipementId: eqId, chargeKg: 3 });
  const result = await (await pass(null, context)).json();
  expect(result.machines.find((m) => m.equipementId === eqId)).toMatchObject({
    fgasStatus: "OVERDUE", prochainControleDue: "2025-03-22", teqCo2: 11.77,
  });
  const html = await print();
  expect(html).toContain("Contrôle en retard");
  expect(html).toContain("22/03/2025");
  expect(html).toContain("11,77");
});

test("an urgent HACCP report does not count as a prevented breakdown on stage", async () => {
  for (const [symptomText, temperatureC] of [
    ["Ne refroidit plus", -18], ["Givre", -5], ["Ne produit plus de glaçons", null], ["Ne chauffe plus", null],
  ]) {
    const input = { clientRef, equipementId, symptomText, temperatureC };
    const diagnosis = await (await post(diagnose, input)).json();
    expect(diagnosis.suggestedPriority).toStartWith("P1");
    const result = await (await post(act, { ...input, type: "haccp_signal_faible" })).json();
    expect(result.recentActions[0].p1Prevented).toBe(0);
    expect(result.recentActions[0].label).toContain("Urgence");
    expect(result.recentActions[0].recurringResultEurYr).toBe(0);
  }
});

test("the replacement is on duty, free and shared across phones", async () => {
  const { GET: pass } = await import("../src/app/api/pass/[clientRef]/route");
  const clientRef = "CLI-20232";
  const planifId = "PLAN-2026-0030";
  const visit = getClientDetail(clientRef).liveVisits.find((v) => v.planifId === planifId);
  const tech = visit.candidates[0];
  expect(tech).toMatchObject({ matricule: "E051", caseId: "INT-IDF-2026-12498" });
  expect(tech.reason).toContain("20/08/2026");
  const rota = await Bun.file("data/rh/planning_techniciens.csv").text();
  expect(rota).toContain(`${visit.datePrevue},${tech.matricule},travail,`);
  const jobs = await Bun.file("data/interventions/interventions_planifiees.csv").text();
  expect(jobs.split("\n").some((line) => line.includes(`,${visit.datePrevue},${visit.creneauPrevu},`) &&
    line.includes(`,${tech.matricule},`))).toBe(false);
  const action = { type: "fix_fgas_violation", clientRef, planifId };
  const confirmation = await (await post(act, action)).json();
  const result = await (await pass(null, { params: Promise.resolve({ clientRef }) })).json();
  expect(result.liveVisits[0].technicienNom).toBe(tech.nom);
  expect(result.liveVisits[0].isDoubleBooked).toBe(false);
  expect((await (await post(act, action)).json()).counters).toEqual(confirmation.counters);
});

test("no reassignment is offered when the only on-duty specialist is booked", async () => {
  const response = await post(act, {
    type: "fix_fgas_violation", clientRef: "411LY1842", planifId: "PLAN-2026-0177",
  });
  expect(response.status).toBe(409);
});

test("Claude can only suggest an available candidate with a verbatim report excerpt", async () => {
  const { POST: dispatch } = await import("../src/app/api/dispatch/route");
  const input = { clientRef: "CLI-20232", planifId: "PLAN-2026-0030" };
  expect((await post(dispatch, input)).status).toBe(503);
  const originalFetch = globalThis.fetch;
  try {
    process.env.ANTHROPIC_API_KEY = "test";
    const answer = { choix: 2, motif: "Connaît cette machine.", source: 2, extrait: "micro-fuite sur raccord flare" };
    globalThis.fetch = async (_, options) => {
      expect(options.body).not.toContain("Yasmine");
      return Response.json({ content: [{ type: "text", text: JSON.stringify(answer) }] });
    };
    const result = await (await post(dispatch, input)).json();
    expect(result.candidate.matricule).toBe("E070");
    expect(result.source).toBe("INT-IDF-2026-12498");
    answer.choix = 99;
    expect((await post(dispatch, input)).status).toBe(503);
    answer.choix = 1;
    answer.extrait = "pièce inventée";
    expect((await post(dispatch, input)).status).toBe(503);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.ANTHROPIC_API_KEY;
  }
});

test("simultaneous invoice and stock actions both reach the three stage counters", async () => {
  const before = (await (await state()).json()).counters;
  const invoice = client.openInvoices[0];
  await Promise.all([
    post(act, { type: "pay_invoice", clientRef, invoiceNumber: invoice.numero }),
    post(act, { type: "unlock_stock_part", clientRef: "CLI-15663", planifId: "PLAN-2026-0007" }),
  ]);
  const after = (await (await state()).json()).counters;
  expect(after.actionsCount - before.actionsCount).toBe(2);
  expect(after.cashUnlockedEur - before.cashUnlockedEur).toBeCloseTo(invoice.montantTtc);
  expect(after.recurringResultEurYr).toBe(0);
  expect(after.oneTimeSavingsEur).toBe(95);
  expect(after.savCallsAvoided - before.savCallsAvoided).toBe(3);
});

test("display reading keeps decimals and rejects missing or ambiguous values", () => {
  expect(parseReading("−18,5 °C")).toBe(-18.5);
  expect(parseReading("0")).toBe(0);
  for (const text of ["", "12 18", "18°F", "E4", "−", "118"]) expect(parseReading(text)).toBeNull();
});

test("requests are not sales and repeat pickups are counted once", async () => {
  const request = await (await post(act, { type: "request_faas_switch", clientRef, equipementId })).json();
  expect(request.counters).toMatchObject({ cashUnlockedEur: 0, recurringResultEurYr: 0, p1Prevented: 0 });
  const pickup = { type: "unlock_stock_part", clientRef: "CLI-15663", planifId: "PLAN-2026-0007" };
  await post(act, pickup);
  const next = await (await post(act, pickup)).json();
  expect(next.counters.oneTimeSavingsEur).toBe(95);
  expect(next.processed["unlock_stock_part:" + pickup.planifId]).toBe(true);
});

test("a cropped display can be read independently of machine visibility", () => {
  const crop = { available: true, temperatureC: -18.5, confidence: "moyenne" };
  expect(displayTemperature(crop)).toBe(-18.5);
  expect(displayTemperature({ ...crop, temperatureC: null, confidence: "haute" })).toBeNull();
  expect(displayTemperature({ ...crop, confidence: "faible" })).toBeNull();
  expect(displayTemperature({ ...crop, available: false })).toBeNull();
});

test("the bakery routine uses local days and weeks and syncs across phones", async () => {
  const { readingPeriod, needsReading } = await import("../src/lib/routine");
  const { GET: pass } = await import("../src/app/api/pass/[clientRef]/route");
  const bakery = "CLI-16444";
  const read = async () => (await pass(null, { params: Promise.resolve({ clientRef: bakery }) })).json();
  expect((await read()).rhythm).toBe("daily");
  expect((await read()).machines.filter(needsReading)).toHaveLength(3);
  const moment = new Date("2026-12-20T23:10:00Z");
  expect(readingPeriod(moment, "daily")).toBe("2026-12-21");
  expect(readingPeriod(moment, "weekly")).toBe("2026-12-21");
  expect(readingPeriod(new Date("2026-12-20T22:59:00Z"), "weekly")).toBe("2026-12-14");
  await post(act, { type: "set_rhythm", clientRef: bakery, rhythm: "weekly" });
  expect((await read()).rhythm).toBe("weekly");
  const response = await post(act, { type: "haccp_ok", clientRef: bakery, equipementId: "EQ-179564", temperatureC: 12 });
  const result = await response.json();
  expect(result.haccpLog[0].type).toBe("haccp_signal_faible");
  expect(result.confirmedVisits).toEqual({});
  expect(result.latestTechBrief).toBeNull();
  expect(result.counters.recurringResultEurYr).toBe(0);
});

test("a study opens an agency callback, payment clears only the invoice", async () => {
  const { GET: pass } = await import("../src/app/api/pass/[clientRef]/route");
  const { GET: parc } = await import("../src/app/api/portfolio/route");
  const clientRef = "CLI-12939";
  const get = async () => (await pass(null, {params:Promise.resolve({clientRef})})).json();
  const account = await get();
  expect(account.study).toMatchObject({id:"EQ-138778", repairs:1389, gain:253});
  const equipementId = account.study.id;
  const action = {clientRef,equipementId,type:"request_faas_switch"};
  expect((await post(act,action)).status).toBe(200);
  expect((await get()).callbackRequested).toBe(true);
  expect((await (await parc()).json())[0]).toMatchObject({equipment:equipementId,callback:true,reviewed:false});
  expect((await (await state()).json()).counters.recurringResultEurYr).toBe(0);
  await post(act,{...action,type:"review_machine"});
  expect((await (await parc()).json()).find(r=>r.key===equipementId).reviewed).toBe(true);
  const invoiceNumber=account.openInvoices[0].numero;
  await post(act,{clientRef,type:"pay_invoice",invoiceNumber});
  expect((await get()).openInvoices.some(i=>i.numero===invoiceNumber)).toBe(false);
});

test("agency triage puts temperature before maintenance and keeps reviewed readings", async () => {
  const {GET:parc}=await import("../src/app/api/portfolio/route");
  const rows=async()=> (await parc()).json();
  await post(act,{clientRef:"CLI-10016",type:"request_maintenance"});
  expect((await rows())[0].clientRef).toBe("CLI-10016");
  await post(act,{clientRef,equipementId,type:"haccp_signal_faible",temperatureC:-5,symptomText:"Écart"});
  expect((await rows())[0]).toMatchObject({equipment:equipementId,priority:0});
  await post(act,{clientRef,equipementId,type:"review_machine"});
  expect((await rows()).find(r=>r.key===equipementId).reviewed).toBe(true);
});

test("commercial model keeps one-off work out of annual contribution", async () => {
  const { scenario } = await import("../src/lib/scenario");
  const { pool, maintenanceFee } = await import("../src/lib/portfolio");
  expect(scenario(pool, 0, 0).recurring).toBe(-11760);
  expect(scenario(pool, 20, 10)).toMatchObject({ recurring: 148547, extra: 5821, saved: 158 });
  expect(scenario({...pool,checkSales:0},20,10).recurring).toBe(148547);
  expect(scenario(pool, 20, 0).recurring).toBe(133537);
  expect(maintenanceFee("CLI-12939")).toBeUndefined();
});

test("agency keeps live tasks after the activity feed rolls over and clears reviewed issues", async () => {
  const { GET: parc } = await import("../src/app/api/portfolio/route");
  const pending = async () => (await (await parc()).json()).filter(r => r.at && !r.reviewed);
  const bakery = { clientRef: "CLI-16444", equipementId: "EQ-179564" };
  await post(act, { ...bakery, type: "haccp_ok", temperatureC: -5 });
  await post(act, { type: "request_faas_switch", clientRef: "CLI-12939", equipementId: "EQ-138778" });
  for (let i = 0; i < 10; i++) {
    await post(act, { type: "haccp_ok", clientRef, equipementId, temperatureC: -18 });
  }
  expect((await pending()).map(r => [r.key, r.urgent, r.callback])).toEqual([
    ["EQ-179564", true, false], ["EQ-138778", false, true],
  ]);
  await post(act, { ...bakery, type: "review_machine" });
  expect((await pending()).map(r => r.key)).toEqual(["EQ-138778"]);
});
