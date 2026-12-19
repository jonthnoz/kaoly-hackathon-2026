"use client";

import Mascot from "@/components/Mascot";
import { displayTemperature, parseReading, readDisplay } from "./reading";
import { needsReading, outsideRange, readingPeriod } from "@/lib/routine";
import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Droplets, FileText, Flame, Mic, Snowflake } from "lucide-react";
import type { ClientPassDetail, MachineItem } from "@/lib/types";
import { postAction, postDiagnose, postVision, shrinkPhoto, type HaccpEntry } from "./api";
import { Btn, Card, DoneNote, Pill, shortDate } from "./ui";

interface Props {
  fromLink: boolean;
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
  if (m.fgasStatus === "MISSING_CHARGE") return { tone: "warn", label: "Info gaz à compléter" };
  if (m.isLemon) return { tone: "warn", label: `${m.breakdowns24m} pannes en 2 ans` };
  if (m.fgasStatus === "OVERDUE" || m.fgasStatus === "NEVER_CHECKED") return { tone: "warn", label: "Contrôle de fuite à prévoir" };
  if (m.inManufacturerWarranty) return { tone: "info", label: "Sous garantie" };
  return { tone: "ok", label: "OK" };
}

export default function TabMachines(props: Props) {
  const { client, register } = props;
  const [selected, setSelected] = useState<string | null>(() =>
    props.fromLink ? new URLSearchParams(location.search).get("machine") : null
  );
  const rhythm = client.rhythm ?? "daily";
  const period = readingPeriod(new Date(), rhythm);
  const completed = new Set(register.filter(e => e.temperatureC !== null &&
    readingPeriod(new Date(e.at), rhythm) === period).map(e => e.equipementId));
  const pending = client.machines.filter(m => needsReading(m) && !completed.has(m.equipementId));
  const next = pending[0];
  const machine = client.machines.find(m => m.equipementId === selected);
  const open = (id: string | null) => {
    setSelected(id);
    window.scrollTo(0, 0);
  };
  if (machine) return <MachineDetail key={machine.equipementId} {...props} machine={machine}
    back={() => open(null)} next={next ? () => open(next.equipementId) : undefined} />;

  return (
    <div className="flex flex-col gap-3.5">
      {client.machines.some(needsReading) && (
        <Card data-guide="reading" className="flex flex-col gap-3">
          {next ? <>
            <div className="flex items-center justify-between text-sm font-medium text-[#4A5866]">
              <span>{rhythm === "weekly" ? "Cette semaine" : "Aujourd’hui"}</span>
              <span>{pending.length} à relever</span>
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">{next.type}</h2>
              <p className="text-sm text-[#4A5866]">{[next.localisation, next.marque].filter(Boolean).join(" · ")}</p>
            </div>
            <Btn big onClick={() => open(next.equipementId)}>
              {rhythm === "weekly" ? "Faire mon relevé de la semaine" : "Faire mon relevé du jour"}
            </Btn>
          </> : <DoneNote>{rhythm === "weekly" ? "Relevés de la semaine terminés" : "Relevés du jour terminés"}</DoneNote>}
        </Card>
      )}

      <details className="rounded-2xl bg-white p-4">
        <summary className="cursor-pointer font-semibold">Historique des températures</summary>
        {register.length === 0 && <p className="mt-3 text-sm">Aucun relevé enregistré.</p>}
        {register.map(e => (
          <div key={e.at + e.equipementId} className="mt-3 flex justify-between gap-2 border-t border-[#E7EBEF] pt-3 text-sm">
            <div>{e.label} · {e.equipementId}
              <div className="text-xs text-[#4A5866]">{new Date(e.at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" })}</div>
              {e.note && <div>{e.note}</div>}
            </div>
            <strong className="whitespace-nowrap">{e.temperatureC !== null ? e.temperatureC + " °C" : "Observation"}</strong>
          </div>
        ))}
      </details>

      <details open={!next} className="rounded-2xl bg-white p-4">
        <summary className="cursor-pointer font-semibold">Mes machines ({client.machines.length})</summary>
      <div className="overflow-hidden rounded-2xl border border-[#D9DFE5] bg-white">
        {[...client.machines].sort((a, b) => Number(machineStatus(b).tone === "warn") - Number(machineStatus(a).tone === "warn")).map((m, i) => {
          const s = machineStatus(m);
          const Icon = isCold(m) ? Snowflake : /lave|plonge/i.test(m.type) ? Droplets : Flame;
          return (
            <button
              key={m.equipementId}
              onClick={() => open(m.equipementId)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left active:bg-[#F3F5F7] ${
                i ? "border-t border-[#E7EBEF]" : ""
              }`}
            >
              <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${s.tone === "warn" ? "bg-[#FFF1E6] text-[#B4470B]" : "bg-[#E2F2EC] text-[#1F7A63]"}`}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{m.type}</span>
                <span className="block text-[13px] leading-snug text-[#4A5866]">
                  {[m.marque, m.dateMiseEnService?.slice(0, 4) && `installée en ${m.dateMiseEnService.slice(0, 4)}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className="mt-1 block"><Pill tone={s.tone}>{s.label}</Pill></span>
              </span>
              <ChevronRight size={18} className="flex-none text-[#8C99A6]" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      </details>
    </div>
  );
}

function MachineDetail({ client, done, markDone, register, setRegister, machine: m, back, next }: Props & { machine: MachineItem; back: () => void; next?: () => void }) {
  const cold = needsReading(m);
  const [reading, setReading] = useState("");
  const temp = parseReading(reading);
  const [preview, setPreview] = useState("");
  const [showSymptoms, setShowSymptoms] = useState(!cold);
  const [chips, setChips] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [charge, setCharge] = useState("");
  const [vision, setVision] = useState<"idle" | "analyzing" | "done" | "unavailable">("idle");

  async function analyzePhoto(file: File) {
    setReading("");
    setPreview("");
    setVision("analyzing");
    try {
      const { base64, mediaType } = await shrinkPhoto(file);
      const url = "data:" + mediaType + ";base64," + base64;
      setPreview(url);
      const value = client.canReadPhoto
        ? displayTemperature(await postVision({
            clientRef: client.clientRef, equipementId: m.equipementId, imageBase64: base64, mediaType,
          }))
        : await Promise.race([readDisplay(url), new Promise<null>(resolve => setTimeout(() => resolve(null), 8000))]);
      if (value === null) return setVision("unavailable");
      setReading(String(value));
      setVision("done");
    } catch {
      setVision("unavailable");
    }
  }

  const tooWarm = cold && temp !== null && outsideRange(m, temp);
  const issue = chips.length > 0 || !!note.trim();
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
      record(tooWarm ? "signal" : "ok", tooWarm ? "Température hors plage" : "");
      setSavedOk(true);
      window.scrollTo(0, 0);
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
      setSavedOk(true);
      window.scrollTo(0, 0);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(false);
    }
  }

  async function act(type: "submit_fgas_charge", key: string, chargeKg?: number) {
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
    <div className="-mx-4 -mt-4 mb-1 flex flex-col gap-1 bg-[#1F3A3D] px-5 pb-4 pt-3 text-white">
      <button onClick={back} className="flex min-h-11 items-center gap-1 self-start text-sm font-medium text-[#A9C7C0]">
        <ChevronLeft size={18} aria-hidden="true" /> Mes machines
      </button>
      <h2 className="font-display text-2xl font-bold leading-tight">{m.type}</h2>
      <div className="text-sm text-[#D5DEE7]">
        {[m.localisation, m.marque].filter(Boolean).join(" · ")}
      </div>
    </div>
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

  if (savedOk) return (
    <div className="flex flex-col gap-4">
      {header}
      <DoneNote>{cold ? temp + " °C enregistré dans votre cahier" : "Observation transmise"}</DoneNote>
      {(issue || tooWarm) && <p className="text-sm">Votre agence peut consulter {tooWarm ? "l’écart de température" : "votre observation"}. Aucune visite programmée automatiquement.</p>}
      {next && <Btn big onClick={next}>Relevé suivant</Btn>}
      {!next && <Btn kind="outline" onClick={back}>Terminer</Btn>}
      {history.length > 0 && <details><summary className="cursor-pointer py-3 font-semibold">Historique des interventions</summary>{historyCard}</details>}
    </div>
  );

  return (
    <div className="flex flex-col gap-3.5">
      {header}

      {cold && (
        <Card data-guide="photo-card" className="flex flex-col gap-2.5">
          <label
            data-guide="photo"
            className={`flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-xl text-[17px] font-semibold ${
              vision === "analyzing" ? "bg-[#E7EBEF] text-[#4A5866]" : "bg-[#1F7A63] text-white"
            }`}
          >
            {vision === "analyzing" ? <span data-guide="photo-analyzing" className="-my-3"><Mascot mood="thinking" size={40} /></span> : <Camera size={22} aria-hidden="true" />}
            {vision === "analyzing" ? "Glaçon lit l’afficheur…" : preview ? "Reprendre la photo" : "Photographier l’afficheur"}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              disabled={vision === "analyzing"}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) analyzePhoto(f);
              }}
            />
          </label>

          {preview && <img src={preview} alt="Votre photo à vérifier" className="max-h-28 rounded-lg object-contain" />}
          {vision === "done" && <p data-guide="photo-done" className="text-center text-sm">Vérifiez le signe et les chiffres.</p>}
          {vision === "unavailable" && (
            <p data-guide="photo-done" role="status" className="text-center text-sm font-semibold text-[#9A3A08]">Lecture impossible. Saisissez la valeur ou reprenez la photo.</p>
          )}
        </Card>
      )}

      {cold && (
        <Card className="flex flex-col items-center gap-2.5">
          <label className="text-center text-sm font-semibold">Ou saisir la température (°C)
            <div className="mt-2 flex items-center justify-center gap-2">
              <button type="button" className="size-12 rounded-full bg-[#E2F2EC] text-2xl" aria-label="Changer le signe" disabled={vision === "analyzing"} onClick={() => setReading(reading.startsWith("-") ? reading.slice(1) : "-" + reading)}>±</button>
              <input aria-label="Température affichée" inputMode="decimal" placeholder="—" value={reading} disabled={vision === "analyzing"} onChange={e => setReading(e.target.value)} className="w-40 rounded-xl border border-[#8C99A6] py-2 text-center text-4xl font-bold" />
            </div>
          </label>
          {reading && temp === null && <p role="alert">Vérifiez la valeur en °C.</p>}
          <div className={`text-[13px] ${tooWarm ? "font-semibold text-[#9A3A08]" : "text-[#4A5866]"}`}>
            {isNegative(m) ? "Doit être à −18 °C ou moins" : "Doit être entre 0 et 4 °C"}
          </div>
        </Card>
      )}

      {tooWarm && <p role="status" className="text-sm font-semibold text-[#9A3A08]">Hors plage. Vérifiez la valeur. Si vous confirmez, l’agence verra cet écart.</p>}
      {cold && <div data-guide="save-reading" className="grid"><Btn kind={tooWarm ? "warn" : "success"} big disabled={busy || vision === "analyzing" || temp === null} onClick={issue ? signal : allGood}>
        {busy ? "Enregistrement…" : temp === null ? "Enregistrer le relevé" : "Enregistrer " + temp.toLocaleString("fr-FR") + " °C"}
      </Btn></div>}
      <div className="flex flex-col gap-2">
          <button className="min-h-11 text-left font-semibold text-[#165A49]" aria-expanded={showSymptoms} onClick={() => setShowSymptoms(!showSymptoms)}>{showSymptoms ? "− Observation pour le technicien" : "+ Une observation pour le technicien"}</button>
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
          {!cold && <Btn disabled={busy || !issue} onClick={signal}>Transmettre l’observation</Btn>}
      </div>
      {history.length > 0 && <details><summary className="cursor-pointer py-3 font-semibold">Historique des interventions ({history.length})</summary>{historyCard}</details>}

      {m.fluide && (
        <details open={!m.chargeKg && !cold}><summary className="cursor-pointer py-3 font-semibold">{m.chargeKg ? "Gaz de la machine" : "Compléter l’info gaz"}</summary>
        <Card className="flex flex-col gap-2">
          <div className="text-[15px] font-semibold">Gaz frigorigène</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
            <span className="text-[#4A5866]">Type de gaz</span><span>{m.fluide}</span>
            <span className="text-[#4A5866]">Charge</span>
            <span>{m.chargeKg ? `${m.chargeKg.toLocaleString("fr-FR")} kg` : done[`charge:${m.equipementId}`] ? `${done[`charge:${m.equipementId}`]} kg` : "inconnue"}</span>
            {m.teqCo2 !== null && (<><span className="text-[#4A5866]">Équivalent CO₂</span><span>{m.teqCo2.toLocaleString("fr-FR")} t</span></>)}
            <span className="text-[#4A5866]">Dernier contrôle</span><span>{shortDate(m.dernierControleEtancheite)}</span>
            {m.prochainControleDue && (<><span className="text-[#4A5866]">Prochain contrôle</span><span>{shortDate(m.prochainControleDue)}</span></>)}
          </div>
          {m.r404aVirginRechargeBanned && (
            <div className="text-[13px] font-semibold text-[#9A3A08]">Avant une recharge, demandez au technicien de vérifier les options pour ce gaz.</div>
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
                Recopiez le poids de gaz écrit sur l’étiquette de la machine (en kg) :
              </label>
              <div className="flex gap-2">
                <input id={`charge-${m.equipementId}`} inputMode="decimal" value={charge} onChange={(e) => setCharge(e.target.value)} placeholder="ex. 4,8" className="min-h-12 w-28 rounded-xl border border-[#D9DFE5] px-3 text-base" />
                <div className="flex-1"><Btn type="submit" disabled={busy || !charge}>Envoyer</Btn></div>
              </div>
            </form>
          )}
          <a href={`/api/attestation/${encodeURIComponent(client.clientRef)}/${encodeURIComponent(m.equipementId)}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#1F7A63]">
            <FileText size={18} aria-hidden="true" /> Mon attestation de contrôle
          </a>
        </Card></details>
      )}

    </div>
  );
}
