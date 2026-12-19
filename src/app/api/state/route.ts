import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
import { appendSharedAction, readSharedState, resetSharedState } from "@/lib/redis";
import type { LiveActionRecord, LiveActionType } from "@/lib/types";

export async function GET() {
  const state = await readSharedState();
  return NextResponse.json(state);
}

interface ActionPayload {
  type: LiveActionType;
  clientRef: string;
  equipementId?: string;
  planifId?: string;
  invoiceNumber?: string;
  chargeKg?: number;
  customLabel?: string;
  techBrief?: LiveActionRecord["techBrief"];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ActionPayload;
    if (!body?.type || !body?.clientRef) {
      return NextResponse.json(
        { error: "type et clientRef sont requis" },
        { status: 400 }
      );
    }

    const client = getClientDetail(body.clientRef);
    if (!client) {
      return NextResponse.json(
        { error: `Client introuvable : ${body.clientRef}` },
        { status: 404 }
      );
    }

    // Strict financial separation:
    // - cashUnlockedEur: S1 2027 cash (overdue invoices paid, lessor day-5 equipment buyout)
    // - recurringResultEurYr: annual P&L improvement toward the Court's +1M€/yr target
    // - savCallsAvoided / p1Prevented / fgasFixed: operational workload relief
    let cashUnlockedEur = 0;
    let recurringResultEurYr = 0;
    let savCallsAvoided = 0;
    let p1Prevented = 0;
    let fgasFixed = 0;
    let label = body.customLabel || body.type;
    let techBrief = body.techBrief;

    if (body.type === "pay_invoice") {
      const inv = body.invoiceNumber
        ? client.openInvoices.find((i) => i.numero === body.invoiceNumber)
        : client.openInvoices[0];
      const amount = inv ? inv.montantTtc : client.overdueTotalTtc || 180;
      cashUnlockedEur = amount; // CASH ONLY — NEVER added to recurring P&L!
      savCallsAvoided = 1;
      label = `Facture ${inv?.numero || ""} réglée en 1 tap (${amount.toFixed(2)} € TTC · Cash S1)`;
    } else if (body.type === "renew_contract") {
      const ct =
        client.contracts.find((c) => c.statut === "échu non renouvelé") ||
        client.contracts[0];
      const arr = ct ? ct.prixAnnuelHt : 890 + 110 * Math.max(1, client.machines.length);
      recurringResultEurYr = Math.round(arr * 0.65); // ~65% contribution margin on maintenance contract
      savCallsAvoided = 2;
      label = `Contrat ${ct?.formule || "Confort"} renouvelé (${arr.toFixed(0)} € HT/an · +${recurringResultEurYr} € marge/an)`;
    } else if (body.type === "unlock_stock_part") {
      const visit =
        client.liveVisits.find((v) => v.planifId === body.planifId) ||
        client.liveVisits[0];
      recurringResultEurYr = 95; // Direct revisit cost avoided
      savCallsAvoided = 2; // Eliminates follow-up calls
      label = `Pièce ${visit?.pieceAttendue || ""} débloquée du stock interne (${visit?.planifId || ""})`;
      if (!techBrief && visit) {
        techBrief = {
          technicienNom: visit.technicienNom,
          smsText: `[BRÉVANE 2.0 · STOCK DÉBLOQUÉ] ${client.name} (${visit.planifId}) : pièce ${visit.pieceAttendue} (${visit.pieceLibelle || ""}) DISPONIBLE en stock magasin (${visit.stockSameBranch} à ${visit.agence}). Récupération comptoir validée avant passage !`,
          voiceScriptFr: `Bonjour ${visit.technicienNom}. Bonne nouvelle pour ${client.name} : la pièce ${visit.pieceLibelle || visit.pieceAttendue} est bien en stock au magasin de ${visit.agence}, avec ${visit.stockSameBranch} unités disponibles. Elle est mise de côté pour votre passage.`,
        };
      }
    } else if (body.type === "fix_fgas_violation") {
      const visit =
        client.liveVisits.find((v) => v.planifId === body.planifId) ||
        client.liveVisits[0];
      recurringResultEurYr = 180; // Avoids aborted trip + penalty risk
      savCallsAvoided = 1;
      fgasFixed = 1;
      label = `Infraction F-Gas / triple-booking ${visit?.planifId || ""} bloqué → réaffecté à ${client.recommendedTech.nom}`;
      if (!techBrief && visit) {
        techBrief = {
          technicienNom: client.recommendedTech.nom,
          smsText: `[BRÉVANE 2.0 · RÉAFFECTATION F-GAS] ${visit.planifId} retiré à ${visit.technicienNom} (Tech cuisine, triple-booké) et réaffecté à ${client.recommendedTech.nom} (Frigoriste habilité). Client : ${client.name} (${visit.equipementLabel}).`,
          voiceScriptFr: `Alerte sécurité fluides pour ${client.recommendedTech.nom}. L'intervention ${visit.planifId} chez ${client.name} a été réaffectée sur votre tournée car elle concerne une chambre froide R404A nécessitant votre attestation d'aptitude.`,
        };
      }
    } else if (body.type === "haccp_ok") {
      savCallsAvoided = 1;
      label = `Relevé HACCP 10s validé (✅ RAS) — Registre numérique à jour (${body.equipementId || ""})`;
    } else if (body.type === "haccp_signal_faible") {
      recurringResultEurYr = 95; // Prevented P1 / revisit direct cost
      savCallsAvoided = 2;
      p1Prevented = 1;
      label = `Signal faible HACCP remonté (${body.equipementId || ""}) → Brief technicien généré`;
    } else if (body.type === "submit_fgas_charge") {
      fgasFixed = 1;
      recurringResultEurYr = client.agence === "Vénissieux" ? 135 : 145; // Billable regulatory check enabled
      savCallsAvoided = 1;
      label = `Plaque F-Gas complétée par le client (${body.equipementId || ""} : ${body.chargeKg ?? "?"} kg · Living Loop Lyon)`;
    } else if (body.type === "request_faas_switch") {
      const eq =
        client.machines.find((m) => m.equipementId === body.equipementId) ||
        client.machines.find((m) => m.faasOffer !== null);
      const offer = eq?.faasOffer;
      cashUnlockedEur = offer ? offer.brevaneCashAtDay5Eur : 9500; // Paid by 3rd-party lessor at day 5
      recurringResultEurYr = offer ? offer.brevaneRecurringMarginEurYr : 1200; // 5y maintenance margin + avoided repairs
      p1Prevented = 3;
      label = `Switch Froid-as-a-Service demandé (${eq?.equipementId || ""} → ${offer?.monthlyLeaseEur || 280} €/mois, 0 € capex Brévane)`;
    }

    const record: LiveActionRecord = {
      id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: body.type,
      clientRef: client.clientRef,
      clientName: client.name,
      label,
      equipementId: body.equipementId,
      planifId: body.planifId,
      invoiceNumber: body.invoiceNumber,
      chargeKg: body.chargeKg,
      cashUnlockedEur,
      recurringResultEurYr,
      savCallsAvoided,
      p1Prevented,
      fgasFixed,
      techBrief,
    };

    const nextState = await appendSharedAction(record);
    return NextResponse.json(nextState);
  } catch (err) {
    return NextResponse.json(
      { error: "Erreur écriture action live", details: String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const fresh = await resetSharedState();
  return NextResponse.json(fresh);
}
