"use client";

import { useState } from "react";
import type { ClientPassDetail, ContractItem } from "@/lib/types";
import { postAction } from "./api";
import { Btn, Card, DoneNote, Kicker, Pill, displayName, eur, eur0, shortDate } from "./ui";

interface Props {
  onUpdate: (patch: Partial<ClientPassDetail>) => void;
  onRhythm: (value: "daily" | "weekly") => void;
  client: ClientPassDetail;
  done: Record<string, string>;
  markDone: (key: string, value?: string) => void;
}

export default function TabCompte({ onUpdate, client, done, markDone, onRhythm }: Props) {
  const [busy, setBusy] = useState<string | null>(null);

  const [paid,setPaid] = useState("");
  async function run(key: string, payload: Parameters<typeof postAction>[0]) {
    setBusy(key);
    try {
      await postAction(payload);
      if (payload.type === "pay_invoice") {
        setPaid("Facture " + payload.invoiceNumber + " réglée · simulation");
        onUpdate({openInvoices:client.openInvoices.filter(inv=>inv.numero!==payload.invoiceNumber)});
      } else if (key === "callback") onUpdate({callbackRequested:true});
      else markDone(key);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(null);
    }
  }

  const contractIds = new Set(client.contracts.map((c) => c.contratId));
  const uncovered = client.contracts.length
    ? client.machines.filter((m) => !m.contratId || !contractIds.has(m.contratId))
    : [];
  const pendingQuotes = client.quotes.filter((q) => q.statut === "sans_reponse" || q.statut === "en_attente");

  const invoices = [...client.openInvoices].sort((a,b)=>b.daysOverdue-a.daysOverdue).map((inv) => {
        const key = `pay:${inv.numero}`;
        const overdue = inv.daysOverdue > 0;
        return (
          <Card key={inv.numero} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-[15px] font-semibold">Facture {inv.numero}</div>
              <div className="font-display text-xl font-bold">{eur(inv.montantTtc)}</div>
            </div>
            <div className="text-[13px] text-[#4A5866]">
              {overdue ? `À régler depuis le ${shortDate(inv.dateEcheance)}` : `À régler avant le ${shortDate(inv.dateEcheance)}`} · {inv.nature}
            </div>
            <Btn
                kind="success"
                disabled={!!busy}
                onClick={() => run(key, { type: "pay_invoice", clientRef: client.clientRef, invoiceNumber: inv.numero })}
              >
                Payer {eur(inv.montantTtc)} · simulation
              </Btn>
          </Card>
        );
      });
  const {maintenanceFee,clientRef} = client;
  const study = client.study?.study ? client.study : undefined;
  return (
    <div className="flex flex-col gap-3.5">
      {paid && <DoneNote>{paid}</DoneNote>}
      {invoices[0]}
      {invoices.length>1 && <details><summary className="cursor-pointer font-semibold">Autres factures ({invoices.length-1})</summary>{invoices.slice(1)}</details>}
      {(study || maintenanceFee) && <Card className="flex flex-col gap-2">
        {study ? <>
          <strong>{study.machine} · {study.failures} pannes en deux ans</strong>
          <p>Gain estimé de {eur0(study.gain)}/an avec une location à {eur0(study.rent)} HT/mois, entretien compris.</p>
          <details className="text-sm"><summary className="cursor-pointer font-semibold">Voir le calcul</summary>
            Si le remplacement évite {eur0(study.repairs)} de réparations annuelles et économise {eur0(study.energy)} d’énergie, déduction faite de {eur0(study.rent*12)} de loyer annuel. Apport de 0 € sous réserve d’accord du financeur.
          </details>
        </> : <><strong>Entretien Essentiel · {eur0(maintenanceFee!)} HT/an</strong><p>Une visite préventive par an. Tarif indicatif à confirmer avec votre agence.</p></>}
        {client.callbackRequested ? <DoneNote>Demande reçue par votre agence</DoneNote> :
          <Btn disabled={!!busy} onClick={()=>run("callback",study ? {type:"request_faas_switch",clientRef,equipementId:study.id} : {type:"request_maintenance",clientRef})}>{study ? "Être rappelé pour le remplacement" : "Être rappelé pour l’entretien"}</Btn>}
      </Card>}
      {!invoices.length && !paid && <p className="text-sm">Aucune facture à régler</p>}
      {client.contracts.length === 0 ? (!maintenanceFee && !study && (
        <Card className="flex flex-col gap-2">
          <div className="text-[17px] font-bold">Pas de contrat d'entretien</div>
          <p className="text-sm leading-relaxed text-[#4A5866]">
            Chaque dépannage vous est facturé. Avec un contrat, le déplacement est inclus et on passe en préventif.
          </p>
        </Card>
      )) : (
        client.contracts.map((c) => (
          <ContractCard
            key={c.contratId}
            c={c}
            renewed={!!done[`renew:${c.contratId}`]}
            busy={busy === `renew:${c.contratId}`}
            onRenew={() => run(`renew:${c.contratId}`, { type: "renew_contract", clientRef: client.clientRef })}
          />
        ))
      )}

      {client.study && client.study.gain <= 0 && <details className="rounded-xl bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold">{client.study.machine} · conserver ou remplacer ?</summary>
        <p className="mt-2">Privilégier l’entretien. À {eur0(client.study.rent)} HT/mois, louer coûterait environ {eur0(-client.study.gain)} de plus par an, même en économisant {eur0(client.study.repairs)} de réparations et {eur0(client.study.energy)} d’énergie.</p>
      </details>}
      {uncovered.length > 0 && (
        <Card className="flex flex-col gap-1.5">
          <div className="text-[15px] font-semibold">
            {uncovered.length === 1 ? "Une machine n'est pas couverte" : `${uncovered.length} machines ne sont pas couvertes`}
          </div>
          {uncovered.slice(0, 4).map((m) => (
            <div key={m.equipementId} className="text-[13px] leading-snug text-[#4A5866]">
              {m.type} {m.marque}
              {m.dateMiseEnService ? `, posée le ${shortDate(m.dateMiseEnService)}` : ""}
            </div>
          ))}
          <div className="text-[13px] text-[#142231]">Demandez à votre agence de revoir la couverture.</div>
        </Card>
      )}

      {pendingQuotes.length > 0 && (
        <Card className="flex flex-col gap-2">
          <Kicker>Devis en attente de votre réponse</Kicker>
          {pendingQuotes.slice(0, 3).map((q) => (
            <div key={q.devisId} className="flex justify-between gap-3 text-[13px]">
              <span>
                {q.objet} · {shortDate(q.dateEnvoi || q.dateDemande)}
              </span>
              <span className="font-semibold">{eur0(q.montantHt)} HT</span>
            </div>
          ))}
        </Card>
      )}

      <Card>
        <label className="flex items-center justify-between gap-2 font-semibold">Rythme des relevés
          <select className="rounded-lg border border-[#D9DFE5] p-2 text-sm" disabled={!!busy} value={client.rhythm ?? "daily"} onChange={async e => {
            const rhythm = e.target.value === "weekly" ? "weekly" : "daily";
            setBusy("rhythm");
            try {
              await postAction({ type: "set_rhythm", clientRef: client.clientRef, rhythm });
              onRhythm(rhythm);
            } catch { alert("Fréquence non enregistrée. Réessayez."); }
            finally { setBusy(null); }
          }}>
            <option value="daily">Chaque jour</option>
            <option value="weekly">Chaque semaine</option>
          </select>
        </label>
      </Card>

      <Card className="flex flex-col gap-1 text-[13px] text-[#4A5866]">
        <div className="font-semibold text-[#142231]">{displayName(client.name)}</div>
        <div>
          {client.address}, {client.postalCode} {client.city}
        </div>
        <div>Agence Brévane : {client.agence}</div>
      </Card>
    </div>
  );
}

function ContractCard({ c, renewed, busy, onRenew }: { c: ContractItem; renewed: boolean; busy: boolean; onRenew: () => void }) {
  const ended = c.statut !== "actif";
  const inc: string[] = [];
  const bill: string[] = [];
  if (c.coverage.preventivesAn) inc.push(`${c.coverage.preventivesAn} visite${c.coverage.preventivesAn > 1 ? "s" : ""} préventive${c.coverage.preventivesAn > 1 ? "s" : ""} par an`);
  (c.coverage.deplacement === "Inclus" ? inc : bill).push("Déplacement");
  (c.coverage.mainOeuvre === "Incluse" ? inc : bill).push("Main-d'œuvre");
  (c.coverage.pieces === "Incluses" ? inc : bill).push("Pièces");
  inc.push("Contrôle d'étanchéité");

  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[17px] font-bold">Contrat {c.formule}</div>
        {renewed ? (
          <Pill tone="ok">Renouvelé</Pill>
        ) : ended ? (
          <Pill tone="warn">{c.statut === "résilié" ? "Résilié" : `Terminé le ${shortDate(c.dateFin)}`}</Pill>
        ) : (
          <Pill tone="ok">Actif</Pill>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 text-[13px] leading-relaxed">
        <div>
          <div className="mb-0.5 font-semibold text-[#11592F]">{ended && !renewed ? "Était inclus" : "Inclus"}</div>
          {inc.map((x) => (
            <div key={x}>{x}</div>
          ))}
        </div>
        <div>
          <div className="mb-0.5 font-semibold text-[#4A5866]">{ended && !renewed ? "Était facturé" : "Facturé"}</div>
          {bill.length ? bill.map((x) => <div key={x}>{x}</div>) : <div>Rien</div>}
        </div>
      </div>
      <div className="text-xs text-[#4A5866]">
        Délai d'intervention garanti : {c.coverage.delaiGaranti} · {c.nbEquipements} machine{c.nbEquipements > 1 ? "s" : ""} couverte
        {c.nbEquipements > 1 ? "s" : ""}
      </div>
      {c.statut === "échu non renouvelé" &&
        (renewed ? (
          <DoneNote>Contrat renouvelé, vous êtes couvert</DoneNote>
        ) : (
          <Btn disabled={busy} onClick={onRenew}>
            Renouveler · {eur0(c.prixAnnuelHt)} HT/an
          </Btn>
        ))}
      {!ended && c.dateFin && <div className="text-xs text-[#4A5866]">Jusqu'au {shortDate(c.dateFin)}</div>}
    </Card>
  );
}
