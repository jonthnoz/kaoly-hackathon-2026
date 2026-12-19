import { maintenanceFee } from "@/lib/portfolio";
import { outsideRange, type Rhythm } from "@/lib/routine";
import { NextRequest, NextResponse } from "next/server";
import { assessReport } from "@/lib/diagnose";
import { getClientDetail } from "@/lib/data";
import { appendSharedAction, readSharedState, resetSharedState } from "@/lib/redis";
import type { LiveActionRecord, LiveActionType } from "@/lib/types";

export async function GET() {
  const state = await readSharedState();
  return NextResponse.json(state);
}

interface ActionPayload {
  rhythm?: Rhythm;
  type: LiveActionType;
  clientRef: string;
  equipementId?: string;
  planifId?: string;
  replacementId?: string;
  invoiceNumber?: string;
  chargeKg?: number;
  temperatureC?: number | null;
  symptomText?: string;
  customLabel?: string;
  techBrief?: LiveActionRecord["techBrief"];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as ActionPayload;
    if (!body?.type || typeof body.clientRef !== "string" || !body.clientRef.trim()) {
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

    const invalid = (error: string) => NextResponse.json({ error }, { status: 400 });
    const machine = client.machines.find((m) => m.equipementId === body.equipementId);
    if (body.equipementId != null && !machine) return invalid("Équipement introuvable");

    // Strict financial separation:
    // - cashUnlockedEur: S1 2027 cash (simulated payments)
    // - recurringResultEurYr: annual P&L improvement toward the Court's +1M€/yr target
    // - savCallsAvoided / p1Prevented / fgasFixed: operational workload relief
    let oneTimeSavingsEur = 0;
    let cashUnlockedEur = 0;
    let recurringResultEurYr = 0;
    let savCallsAvoided = 0;
    let p1Prevented = 0;
    let fgasFixed = 0;
    let label = body.customLabel || body.type;
    let techBrief = body.techBrief;

    if (body.type === "set_rhythm") {
      if (body.rhythm !== "daily" && body.rhythm !== "weekly") return invalid("Fréquence inconnue");
    } else if (body.type === "review_machine") {
      if (!machine && !maintenanceFee(client.clientRef)) return invalid("Machine requise");
    } else if (body.type === "request_maintenance") {
      if (machine || !maintenanceFee(client.clientRef)) return invalid("Étude non disponible");
      label = "Demande de rappel pour un contrat d’entretien";
    } else if (body.type === "confirm_visit") {
      const visit = client.liveVisits.find((v) => v.planifId === body.planifId);
      if (!visit) return invalid("Rendez-vous introuvable");
      let name = visit.technicienNom;
      if (visit.isFgasViolation) {
        const assigned = (await readSharedState()).reassignedVisits[visit.planifId];
        const tech = visit.candidates?.find((candidate) => candidate.matricule === assigned);
        if (!tech) return invalid("Réaffectation requise avant confirmation");
        name = tech.nom;
      }
      label = `Rendez-vous confirmé le ${visit.datePrevue.split("-").reverse().join("/")} de ${visit.creneauPrevu} avec ${name}`;
    } else if (body.type === "pay_invoice") {
      const inv = body.invoiceNumber != null
        ? client.openInvoices.find((i) => i.numero === body.invoiceNumber)
        : client.openInvoices[0];
      if (!inv) return invalid("Facture ouverte introuvable");
      const amount = inv.montantTtc;
      body.invoiceNumber = inv.numero;
      cashUnlockedEur = amount; // CASH ONLY — NEVER added to recurring P&L!
      savCallsAvoided = 1;
      label = `Facture ${inv.numero} · paiement simulé (${amount.toFixed(2)} € TTC)`;
    } else if (body.type === "renew_contract") {
      const ct = client.contracts.find((c) => c.statut === "échu non renouvelé");
      if (!ct) return invalid("Aucun contrat échu à renouveler");
      const arr = ct.prixAnnuelHt;
      recurringResultEurYr = Math.round(arr * 0.65); // ~65% contribution margin on maintenance contract
      savCallsAvoided = 2;
      label = `Contrat ${ct.formule} renouvelé (${arr.toFixed(0)} € HT/an · +${recurringResultEurYr} € marge/an)`;
    } else if (body.type === "unlock_stock_part") {
      const visit = client.liveVisits.find((v) =>
        (body.planifId == null || v.planifId === body.planifId) &&
        v.statut === "en_attente_piece" && v.pieceAttendue && v.stockAvailableInternally
      );
      if (!visit) return invalid("Aucune pièce en attente disponible en interne");
      body.planifId = visit.planifId;
      oneTimeSavingsEur = 95; // Direct revisit cost avoided
      savCallsAvoided = 2; // Eliminates follow-up calls
      label = `Pièce ${visit.pieceAttendue} à retirer avant départ (${visit.planifId})`;
      if (!techBrief) {
        const pickup = visit.stockSameBranch > 0
          ? `${visit.stockSameBranch} en stock à ${visit.agence}`
          : visit.stockVansSameBranch > 0
          ? `${visit.stockVansSameBranch} en véhicule à ${visit.agence}`
          : `${visit.stockOtherBranch} à l’autre agence, transfert à organiser`;
        const part = visit.pieceLibelle?.toLowerCase() || visit.pieceAttendue || "pièce";
        const partCap = part.charAt(0).toUpperCase() + part.slice(1);
        const [hour, minute] = visit.creneauPrevu.split("-")[0].split(":").map(Number);
        const start = minute ? `${hour} heures ${minute}` : `${hour} heures`;
        const day = visit.datePrevue.slice(5).split("-").reverse().join("/");
        techBrief = {
          technicienNom: visit.technicienNom,
          smsText: `${visit.priorite} · ${day} ${visit.creneauPrevu} · ${client.name} · ${visit.planifId}\n${visit.pieceAttendue} — ${pickup}. Confirmer le retrait avant départ.`,
          voiceScriptFr: `Pour ${client.name}, pièce à récupérer avant ${start} : ${part}, ${pickup}.`,
          card: {
            quand: `${day}, ${visit.creneauPrevu.replace("-", " – ")}`,
            ou: `${client.name} · ${client.address}, ${client.city}`,
            quoi: visit.equipementLabel,
            prendre: `${partCap} · ${pickup}`,
          },
        };
      }
    } else if (body.type === "fix_fgas_violation") {
      const visit = client.liveVisits.find((v) =>
        (body.planifId == null || v.planifId === body.planifId) && v.isFgasViolation
      );
      if (!visit) return invalid("Aucune intervention en infraction F-Gas");
      const tech = body.replacementId
        ? visit.candidates?.find((candidate) => candidate.matricule === body.replacementId)
        : visit.candidates?.[0];
      if (!tech) return NextResponse.json({ error: "Créneau à replanifier" }, { status: 409 });
      body.planifId = visit.planifId;
      body.replacementId = tech.matricule;
      oneTimeSavingsEur = 180; // Avoids aborted trip + penalty risk
      savCallsAvoided = 1;
      label = `${visit.creneauPrevu} · ${tech.nom} remplace ${visit.technicienNom} sur ${visit.equipementLabel}.`;
      techBrief = {
        technicienNom: tech.nom,
        smsText: `${visit.planifId} · ${visit.datePrevue} · ${visit.creneauPrevu} · ${client.name} · ${visit.equipementLabel}. Vérifier l’habilitation avant intervention.`,
        voiceScriptFr: `Bonjour ${tech.nom}. Vous reprenez la visite chez ${client.name} sur ${visit.equipementLabel}. Vérifiez votre habilitation avant le départ.`,
        card: {
          quand: `${visit.datePrevue.slice(5).split("-").reverse().join("/")}, ${visit.creneauPrevu.replace("-", " – ")}`,
          ou: `${client.name} · ${client.address}, ${client.city}`,
          quoi: visit.equipementLabel,
          prendre: "Habilitation F-Gas à vérifier avant le départ",
        },
      };
    } else if (body.type === "haccp_ok") {
      if (!machine || typeof body.temperatureC !== "number") return invalid("Température et machine requises");
      if (outsideRange(machine, body.temperatureC)) {
        body.type = "haccp_signal_faible";
        body.symptomText = "Température hors plage";
        label = "À vérifier · " + machine.type + " · " + body.temperatureC + " °C";
      } else label = `Relevé enregistré (${body.equipementId || ""})`;
    } else if (body.type === "haccp_signal_faible") {
      if (!machine || typeof body.symptomText !== "string" || !body.symptomText.trim()) {
        return invalid("Machine et symptôme requis");
      }
      const { urgent, impactDelta } = assessReport(machine, body.symptomText, body.temperatureC);
      ({ recurringResultEurYr, savCallsAvoided, p1Prevented } = impactDelta);
      const reading = typeof body.temperatureC === "number" ? ` · ${body.temperatureC} °C` : "";
      label = `${urgent ? "Urgence P1" : "Signal faible"} · ${machine.type}${reading} · ${body.symptomText}`;
    } else if (body.type === "submit_fgas_charge") {
      if (!machine || !Number.isFinite(body.chargeKg) || (body.chargeKg ?? 0) <= 0) {
        return invalid("Équipement et charge positive requis");
      }
      fgasFixed = 1;
      savCallsAvoided = 1;
      label = `Plaque F-Gas complétée par le client (${body.equipementId || ""} : ${body.chargeKg ?? "?"} kg · Living Loop Lyon)`;
    } else if (body.type === "request_faas_switch") {
      const eq = machine ?? client.machines.find((m) => m.faasOffer?.eligible);
      const offer = eq?.faasOffer;
      if (!eq || !offer?.eligible) return invalid("Aucune offre éligible");
      body.equipementId = eq.equipementId;
      label = `Rappel demandé · étude sans engagement (${eq.equipementId} → ${offer.monthlyLeaseEur} €/mois, 0 € capex Brévane)`;
    } else {
      return invalid("Action inconnue");
    }

    const record: LiveActionRecord = {
      id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: body.type,
      rhythm: body.rhythm,
      clientRef: client.clientRef,
      clientName: client.name,
      label,
      equipementId: body.equipementId,
      planifId: body.planifId,
      replacementId: body.replacementId,
      invoiceNumber: body.invoiceNumber,
      chargeKg: body.chargeKg,
      temperatureC: body.temperatureC,
      symptomText: body.symptomText,
      oneTimeSavingsEur,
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
