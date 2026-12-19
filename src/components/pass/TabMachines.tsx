"use client";

import { displayTemperature, parseReading, readDisplay } from "./reading";
import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, FileText, Loader2, Mic, Sparkles } from "lucide-react";
import type { ClientPassDetail, DiagnosisResponse, MachineItem } from "@/lib/types";
import { postAction, postDiagnose, postVision, shrinkPhoto, type HaccpEntry, type VisionResult } from "./api";
import { Btn, Card, DoneNote, Kicker, Pill, eur0, shortDate } from "./ui";

interface Props {
  client: ClientPassDetail;
  done: Record<string, string>;
  markDone: (key: string, value?: string) => void;
  register: HaccpEntry[];
  setRegister: (r: HaccpEntry[]) => void;
}

const isCold = (m: MachineItem) => !!m.fluide || /froid|réfrig|refrig|vitrine|saladette|congél|glaç|cellule|armoire/i.test(m.type);
const isNegative = (m: MachineItem) => /négative|congél/i.test(m.type);

function chipsFor(m: MachineItem) {
  if (/glaç/i.test(m.type)) return ["Glaçons creux ou petits", "Fait de l'eau au lieu de glaçons", "Bruit inhabituel", "Ne produit plus de glaçons"];
  if (isCold(m)) return ["Givre", "Bruit inhabituel", "Flaque d'eau", "Porte qui ferme mal", "Ne refroidit plus"];
  return ["Bruit inhabituel", "Fuite d'eau", "Vibre énormément", "Ne chauffe plus", "Disjoncte"];
}

function machineStatus(m: MachineItem): { tone: "ok" | "warn" | "info"; label: string } {
  if (m.fgasStatus === "MISSING_CHARGE") return { tone: "warn", label: "Plaque à compléter" };
  if (m.isLemon) return { tone: "warn", label: `${m.breakdowns24m} pannes / 24 mois` };
  if (m.fgasStatus === "OVERDUE" || m.fgasStatus === "NEVER_CHECKED") return { tone: "warn", label: "Contrôle gaz à faire" };
  if (m.inManufacturerWarranty) return { tone: "info", label: "Sous garantie" };
  return { tone: "ok", label: "OK" };
}

export default function TabMachines(props: Props) {
  const { client, register } = props;
  const [selected, setSelected] = useState<string | null>(() => new URLSearchParams(location.search).get("machine"));
  const machine = client.machines.find((m) => m.equipementId === selected);

  if (machine) return <MachineDetail {...props} machine={machine} back={() => setSelected(null)} />;

  const toCheck = client.machines.filter(isCold);
  const checkedToday = new Set(
    register.filter((e) => e.at.slice(0, 10) === new Date().toISOString().slice(0, 10)).map((e) => e.equipementId)
  );
  const next = toCheck.find((m) => !checkedToday.has(m.equipementId));

  return (
    <div className="flex flex-col gap-3.5">
      {toCheck.length > 0 && (
        <Card className="flex flex-col gap-3">
          <div className="text-[15px] font-semibold">Relevé du jour</div>
          <p className="text-sm leading-relaxed text-[#4A5866]">
            10 secondes par frigo. Ça remplace votre feuille de températures, et on voit les pannes arriver.
          </p>
          {next ? (
            <Btn big onClick={() => setSelected(next.equipementId)}>
              Faire mon relevé ({toCheck.length - checkedToday.size} restant{toCheck.length - checkedToday.size > 1 ? "s" : ""})
            </Btn>
          ) : (
            <DoneNote>Tous les relevés du jour sont faits</DoneNote>
          )}
        </Card>
      )}

      <div className="mt-1 text-[13px] font-semibold uppercase tracking-wide text-[#4A5866]">
        Mes {client.machines.length} machines
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#D9DFE5] bg-white">
        {client.machines.map((m, i) => {
          const s = machineStatus(m);
          return (
            <button
              key={m.equipementId}
              onClick={() => setSelected(m.equipementId)}
              className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-[#F3F5F7] ${
                i ? "border-t border-[#E7EBEF]" : ""
              }`}
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold">{m.type}</span>
                <span className="block text-[13px] leading-snug text-[#4A5866]">
                  {[m.marque, m.dateMiseEnService?.slice(0, 4), m.fluide && `${m.fluide}${m.chargeKg ? ` ${m.chargeKg.toLocaleString("fr-FR")} kg` : ""}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="flex flex-none items-center gap-1">
                <Pill tone={s.tone}>{s.label}</Pill>
                <ChevronRight size={18} className="text-[#8C99A6]" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>

      {register.length > 0 && (
        <Card className="flex flex-col gap-2">
          <Kicker>Mon registre HACCP</Kicker>
          {register.slice(0, 6).map((e) => (
            <div key={e.at + e.equipementId} className="flex justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate">
                {shortDate(e.at)} · {e.label}
              </span>
              <span className={e.status === "ok" ? "text-[#11592F]" : "font-semibold text-[#9A3A08]"}>
                {e.temperatureC !== null ? `${e.temperatureC} °C` : ""} {e.status === "ok" ? "✓" : "signalé"}
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function MachineDetail({ client, done, markDone, register, setRegister, machine: m, back }: Props & { machine: MachineItem; back: () => void }) {
  const cold = isCold(m);
  const [reading, setReading] = useState("");
  const temp = parseReading(reading);
  const [preview, setPreview] = useState("");
  const [showSymptoms, setShowSymptoms] = useState(!cold);
  const [chips, setChips] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [savedOk, setSavedOk] = useState(false);
  const [charge, setCharge] = useState("");
  const [vision, setVision] = useState<{ state: "idle" | "analyzing" | "done" | "unavailable"; result?: VisionResult }>({ state: "idle" });

  // Photo → IA (vision) → symptômes pré-cochés + afficheur lu. Le client confirme avant d'envoyer.
  async function analyzePhoto(file: File) {
    setPhoto(file.name);
    setReading("");
    setPreview("");
    setChips([]);
    setVision({ state: "analyzing" });
    try {
      const { base64, mediaType } = await shrinkPhoto(file);
      const url = "data:" + mediaType + ";base64," + base64;
      setPreview(url);
      if (!client.canReadPhoto) {
        const value = await Promise.race([readDisplay(url), new Promise<null>(resolve => setTimeout(() => resolve(null), 8000))]);
        if (value === null) return setVision({ state: "unavailable" });
        setReading(String(value));
        setVision({ state: "done", result: { available: true, usable: true, summary: "Vérifiez le signe et les chiffres." } });
        return;
      }
      const r = await postVision({
        clientRef: client.clientRef,
        equipementId: m.equipementId,
        imageBase64: base64,
        mediaType,
        allowedSymptoms: chipsFor(m),
      });
      const value = displayTemperature(r);
      if (cold ? value === null : !r.usable || r.confidence === "faible") {
        setVision({ state: "unavailable" });
        return;
      }
      const symptoms = r.usable ? r.symptoms ?? [] : [];
      setChips(symptoms);
      if (symptoms.length) setShowSymptoms(true);
      if (cold) setReading(String(value));
      setVision({ state: "done", result: { ...r, symptoms } });
    } catch {
      setVision({ state: "unavailable" });
    }
  }

  const tooWarm = cold && temp !== null && (isNegative(m) ? temp > -18 : temp > 4 || temp < 0);
  const issue = tooWarm || chips.length > 0 || !!note.trim();
  const history = client.recentVisits.filter((r) => r.equipementId === m.equipementId);

  // Le relevé est enregistré côté serveur par l'action ; on l'ajoute aussi tout de suite à l'affichage.
  function record(status: "ok" | "signal", text: string) {
    setRegister([
      { equipementId: m.equipementId, label: m.type, temperatureC: cold ? temp : null, status, note: text, at: new Date().toISOString() },
      ...register,
    ]);
  }

  async function allGood() {
    setBusy(true);
    try {
      await postAction({
        type: "haccp_ok",
        clientRef: client.clientRef,
        equipementId: m.equipementId,
        temperatureC: cold ? temp : null,
      });
      record("ok", "");
      setSavedOk(true);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(false);
    }
  }

  async function signal() {
    // La température part dans son propre champ ; on ne l'écrit dans le texte que si rien d'autre n'est signalé
    // (sinon le mot « température » oriente le diagnostic vers le régulateur au lieu du vrai symptôme).
    const described = [...chips, note.trim()].filter(Boolean);
    const symptomText = (described.length ? described : tooWarm ? [`température hors plage (${temp} °C)`] : []).join(", ");
    if (!symptomText) {
      alert("Choisissez ce qui ne va pas, ou écrivez-le en quelques mots.");
      return;
    }
    setBusy(true);
    try {
      const diag = await postDiagnose({
        clientRef: client.clientRef,
        equipementId: m.equipementId,
        symptomText,
        temperatureC: cold ? temp : null,
        hasPhoto: false,
      });
      await postAction({
        type: "haccp_signal_faible",
        clientRef: client.clientRef,
        equipementId: m.equipementId,
        temperatureC: cold ? temp : null,
        symptomText,
        techBrief: diag.techBrief,
      });
      record("signal", symptomText);
      setResult(diag);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(false);
    }
  }

  async function act(type: "request_faas_switch" | "submit_fgas_charge", key: string, chargeKg?: number) {
    setBusy(true);
    try {
      await postAction({ type, clientRef: client.clientRef, equipementId: m.equipementId, chargeKg });
      markDone(key, chargeKg !== undefined ? String(chargeKg) : undefined);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <div className="-mx-4 -mt-4 mb-1 flex flex-col gap-1 bg-[#142231] px-5 pb-4 pt-3 text-white">
      <button onClick={back} className="flex min-h-11 items-center gap-1 self-start text-sm font-medium text-[#B9C6D3]">
        <ChevronLeft size={18} aria-hidden="true" /> Mes machines
      </button>
      <h2 className="font-display text-2xl font-bold leading-tight">{m.type}</h2>
      <div className="text-sm text-[#D5DEE7]">
        {[m.equipementId, m.marque, m.dateMiseEnService && `mise en service ${m.dateMiseEnService.slice(0, 4)}`, m.localisation].filter(Boolean).join(" · ")}
      </div>
    </div>
  );

  const faas = m.faasOffer?.eligible ? m.faasOffer : null;
  const faasCard = faas && (
    <Card className="flex flex-col gap-2 border-0 bg-[#142231] text-white">
      <div className="text-[15px] font-semibold">
        {m.ageYears ? `Cette machine a ${Math.floor(m.ageYears)} ans` : "Cette machine vous coûte cher"}
      </div>
      <p className="text-[13px] leading-relaxed text-[#D5DEE7]">
        {[
          m.breakdowns24m > 0 && `${m.breakdowns24m} panne${m.breakdowns24m > 1 ? "s" : ""} en 24 mois`,
          m.fluide === "R404A" && "son gaz (R404A) est en fin de vie",
        ]
          .filter(Boolean)
          .join(", ")
          .replace(/^./, (c) => c.toUpperCase()) || "Elle tombe souvent en panne"}
        . Passez à une machine neuve, moins gourmande, payée par mois, entretien compris.
      </p>
      <div className="grid grid-cols-2 gap-2 text-[13px]">
        <div className="rounded-lg bg-[#1E3245] p-2.5">
          <div className="text-[#B9C6D3]">Par mois</div>
          <div className="text-lg font-bold">{eur0(faas.monthlyLeaseEur)}</div>
        </div>
        <div className="rounded-lg bg-[#1E3245] p-2.5">
          <div className="text-[#B9C6D3]">Économies estimées</div>
          <div className="text-lg font-bold">{eur0(faas.annualRepairAvoidedEur + faas.annualEnergySavingEur)}/an</div>
        </div>
      </div>
      <p className="text-[13px]">Loyer annuel de {eur0(faas.monthlyLeaseEur * 12)}. Écart après économies estimées de {eur0(faas.monthlyLeaseEur * 12 - faas.annualRepairAvoidedEur - faas.annualEnergySavingEur)}/an. Apport prévu de 0 € sous réserve de financement partenaire.</p>
      <div className="text-xs text-[#B9C6D3]">Estimations indicatives. {faas.ceeNote}</div>
      {done[`faas:${m.equipementId}`] ? (
        <DoneNote>Demande envoyée, un conseiller vous rappelle</DoneNote>
      ) : (
        <Btn kind="light" disabled={busy} onClick={() => act("request_faas_switch", `faas:${m.equipementId}`)}>
          Être rappelé pour cette offre
        </Btn>
      )}
    </Card>
  );

  const historyCard = history.length > 0 && (
    <Card className="flex flex-col gap-2.5">
      <div className="text-[15px] font-semibold">L'historique de cette machine</div>
      {history.map((r) => (
        <div key={r.id} className={`flex gap-3 text-[13px] leading-snug ${r.priorite === "P1" ? "font-semibold text-[#9A3A08]" : ""}`}>
          <span className={`w-[78px] flex-none ${r.priorite === "P1" ? "" : "text-[#4A5866]"}`}>{shortDate(r.date)}</span>
          <span>
            {r.priorite === "P1" ? "Panne urgente : " : ""}
            {r.symptome || r.type.replace(/_/g, " ")}
          </span>
        </div>
      ))}
    </Card>
  );

  // Écran après un signalement
  if (result) {
    const urgent = result.suggestedPriority.startsWith("P1");
    return (
      <div className="flex flex-col gap-3.5">
        <div className={`-mx-4 -mt-4 flex flex-col gap-1 px-5 pb-4 pt-3 text-white ${urgent ? "bg-[#B4470B]" : "bg-[#146C3A]"}`}>
          <button onClick={back} className="flex min-h-11 items-center gap-1 self-start text-sm font-medium text-white/80">
            <ChevronLeft size={18} aria-hidden="true" /> Mes machines
          </button>
          <h2 className="font-display text-2xl font-bold leading-tight">
            {urgent ? "Urgence prise en compte" : "C'est noté, on s'en occupe."}
          </h2>
          <div className="text-sm text-white/90">{m.type}</div>
        </div>
        <Card className="flex flex-col gap-2.5">
          <Kicker>{urgent ? "Intervention urgente" : "Visite préventive"}</Kicker>
          <p>Votre agence a reçu le signalement. Elle doit confirmer le créneau.</p>
          {result.warrantyAlert && /garantie/i.test(result.warrantyAlert) && (
            <div className="text-[13px] font-semibold text-[#08467F]">Votre machine est peut-être encore sous garantie fabricant : on s'en occupe.</div>
          )}
        </Card>
        <details><summary className="cursor-pointer py-3 font-semibold">Historique · {history.length} interventions</summary>{historyCard}</details>
        {faasCard}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {header}

      {!savedOk && (cold || client.canReadPhoto) && (
        <Card className="flex flex-col gap-2.5">
          <label
            className={`flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-xl text-[17px] font-semibold ${
              vision.state === "analyzing" ? "bg-[#E7EBEF] text-[#4A5866]" : "bg-[#0A58A8] text-white"
            }`}
          >
            {vision.state === "analyzing" ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <Camera size={22} aria-hidden="true" />}
            {vision.state === "analyzing" ? "Lecture en cours…" : photo ? "Reprendre la photo" : cold ? "Photographier l’afficheur" : "Photographier la machine"}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              disabled={vision.state === "analyzing"}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) analyzePhoto(f);
              }}
            />
          </label>
          {vision.state === "idle" && (
            <div className="text-center text-[13px] text-[#4A5866]">
              Cadrez uniquement les chiffres et le signe, ou saisissez la valeur ci-dessous.
            </div>
          )}
          {preview && <img src={preview} alt="Votre photo à vérifier" className="max-h-28 rounded-lg object-contain" />}
          {vision.state === "done" && vision.result && (
            <div className={`flex gap-2.5 rounded-xl p-3 ${vision.result.symptoms?.length ? "bg-[#FFF1E6]" : "bg-[#E9F5EE]"}`}>
              <Sparkles size={18} className={`mt-0.5 flex-none ${vision.result.symptoms?.length ? "text-[#9A3A08]" : "text-[#11592F]"}`} aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <div className="text-sm font-semibold">{cold && !vision.result.symptoms?.length ? "Vérifiez le signe et les chiffres." : vision.result.summary}</div>
              </div>
            </div>
          )}
          {vision.state === "unavailable" && (
            <div className="text-center text-[13px] text-[#4A5866]">{cold ? "Lecture impossible. Saisissez la valeur ou reprenez la photo." : "Photo illisible. Choisissez un symptôme ou reprenez la photo."}</div>
          )}
        </Card>
      )}

      {cold && (
        <Card className="flex flex-col items-center gap-2.5">
          <label className="text-center text-sm font-semibold">Température affichée (°C)
            <div className="mt-2 flex items-center justify-center gap-2">
              <button type="button" className="size-12 rounded-full bg-[#E6F0FA] text-2xl" aria-label="Changer le signe" disabled={vision.state === "analyzing"} onClick={() => setReading(reading.startsWith("-") ? reading.slice(1) : "-" + reading)}>±</button>
              <input aria-label="Température affichée" inputMode="decimal" placeholder="—" value={reading} disabled={vision.state === "analyzing"} onChange={e => setReading(e.target.value)} className="w-40 rounded-xl border border-[#8C99A6] py-2 text-center text-4xl font-bold" />
            </div>
          </label>
          {reading && temp === null && <p role="alert">Vérifiez la valeur en °C.</p>}
          <div className={`text-[13px] ${tooWarm ? "font-semibold text-[#9A3A08]" : "text-[#4A5866]"}`}>
            {isNegative(m) ? "Doit être à −18 °C ou moins" : "Doit être entre 0 et 4 °C"}
          </div>
        </Card>
      )}

      {savedOk ? (
        <>
          <DoneNote>Enregistré dans votre registre HACCP</DoneNote>
          <Btn kind="outline" onClick={back}>Relevé suivant</Btn>
        </>
      ) : (
        <>
          <button className="min-h-11 text-left font-semibold text-[#08467F]" aria-expanded={showSymptoms} onClick={() => setShowSymptoms(!showSymptoms)}>{showSymptoms ? "− Symptômes" : "+ Ajouter un symptôme"}</button>
          {showSymptoms && <>

          <div className="flex flex-wrap gap-2">
            {chipsFor(m).map((c) => {
              const on = chips.includes(c);
              return (
                <button
                  key={c}
                  aria-pressed={on}
                  onClick={() => setChips((x) => (on ? x.filter((y) => y !== c) : [...x, c]))}
                  className={`min-h-11 rounded-full px-3.5 text-sm ${
                    on ? "border-2 border-[#B4470B] bg-[#FFF1E6] font-semibold text-[#9A3A08]" : "border border-[#D9DFE5] bg-white font-medium"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-dashed border-[#8C99A6] bg-white px-3">
            <Mic size={20} className="flex-none text-[#4A5866]" aria-hidden="true" />
            <span className="sr-only">Décrire le problème</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ou dites-le en quelques mots (dictée du clavier)"
              className="min-h-12 w-full bg-transparent text-sm outline-none"
            />
          </label>
          </>}
          <Btn kind={issue ? "warn" : "success"} big disabled={busy || vision.state === "analyzing" || (cold && temp === null)} onClick={issue ? signal : allGood}>
            {busy ? "Envoi…" : issue ? "Signaler à Brévane" : cold && temp !== null ? "Confirmer " + temp + " °C" : "Enregistrer le relevé"}
          </Btn>
        </>
      )}

      <details><summary className="cursor-pointer py-3 font-semibold">Historique · {history.length} interventions</summary>{historyCard}</details>

      {m.fluide && (
        <details open={!m.chargeKg}><summary className="cursor-pointer py-3 font-semibold">{m.chargeKg ? "Gaz et attestation" : "Compléter la plaque"}</summary>
        <Card className="flex flex-col gap-2">
          <div className="text-[15px] font-semibold">Gaz frigorigène</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
            <span className="text-[#4A5866]">Gaz</span><span>{m.fluide}</span>
            <span className="text-[#4A5866]">Charge</span>
            <span>{m.chargeKg ? `${m.chargeKg.toLocaleString("fr-FR")} kg` : done[`charge:${m.equipementId}`] ? `${done[`charge:${m.equipementId}`]} kg` : "inconnue"}</span>
            {m.teqCo2 !== null && (<><span className="text-[#4A5866]">Équivalent CO₂</span><span>{m.teqCo2.toLocaleString("fr-FR")} t</span></>)}
            <span className="text-[#4A5866]">Dernier contrôle</span><span>{shortDate(m.dernierControleEtancheite)}</span>
            {m.prochainControleDue && (<><span className="text-[#4A5866]">Prochain contrôle</span><span>{shortDate(m.prochainControleDue)}</span></>)}
          </div>
          {m.r404aVirginRechargeBanned && (
            <div className="text-[13px] font-semibold text-[#9A3A08]">Recharge en fluide neuf interdite sur cette machine.</div>
          )}
          {!m.chargeKg && !done[`charge:${m.equipementId}`] && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const kg = Number(charge.replace(",", "."));
                if (kg > 0) act("submit_fgas_charge", `charge:${m.equipementId}`, kg);
              }}
            >
              <label className="text-[13px] text-[#4A5866]" htmlFor={`charge-${m.equipementId}`}>
                Recopiez la charge écrite sur la plaque de la machine (en kg) :
              </label>
              <div className="flex gap-2">
                <input id={`charge-${m.equipementId}`} inputMode="decimal" value={charge} onChange={(e) => setCharge(e.target.value)} placeholder="ex. 4,8" className="min-h-12 w-28 rounded-xl border border-[#D9DFE5] px-3 text-base" />
                <div className="flex-1"><Btn type="submit" disabled={busy || !charge}>Envoyer</Btn></div>
              </div>
            </form>
          )}
          <a href={`/api/attestation/${encodeURIComponent(client.clientRef)}/${encodeURIComponent(m.equipementId)}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#0A58A8]">
            <FileText size={18} aria-hidden="true" /> Mon attestation de contrôle
          </a>
        </Card></details>
      )}

      {faas && <details><summary className="cursor-pointer py-3 font-semibold">Étudier un remplacement</summary>{faasCard}</details>}
    </div>
  );
}
