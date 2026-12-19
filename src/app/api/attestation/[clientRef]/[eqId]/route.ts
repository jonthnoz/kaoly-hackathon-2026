import { NextRequest, NextResponse } from "next/server";
import { getClientDetail, getOverview, withReportedCharge } from "@/lib/data";
import { readSharedState } from "@/lib/redis";

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ clientRef: string; eqId: string }> }
) {
  const { clientRef, eqId } = await context.params;
  const client = getClientDetail(clientRef);
  if (!client) {
    return new NextResponse("Client introuvable", { status: 404 });
  }

  const original = client.machines.find((m) => m.equipementId === eqId);
  if (!original) {
    return new NextResponse("Équipement introuvable", { status: 404 });
  }

  const shared = await readSharedState();
  const machine = withReportedCharge(original, shared.fgasChargePatches[eqId]);
  const { chargeKg, teqCo2, fgasStatus } = machine;
  const frDate = (iso: string) => iso.split("-").reverse().join("/");
  const due = machine.prochainControleDue && frDate(machine.prochainControleDue);
  const status = {
    MISSING_CHARGE: ["Charge à renseigner", "Relevez la charge en kg sur la plaque de la machine pour déterminer la fréquence des contrôles."],
    EXEMPT: ["Hors seuil de contrôle", "Aucun contrôle périodique prévu dans le registre Brévane."],
    NEVER_CHECKED: ["Contrôle à planifier", "Aucun contrôle d’étanchéité enregistré pour cette machine."],
    OVERDUE: ["Contrôle en retard", `Échéance dépassée le ${due}. Contactez l’agence pour planifier le contrôle.`],
    OK: ["Contrôle à jour", `Prochaine échéance le ${due}.`],
  }[fgasStatus];
  const period = fgasStatus === "MISSING_CHARGE" ? "À déterminer"
    : fgasStatus === "EXEMPT" ? "Sans objet"
    : teqCo2 !== null && teqCo2 >= 50 ? "Tous les 6 mois" : "Tous les 12 mois";
  const rows = [
    ["Exploitant", client.name],
    ["Adresse", `${client.address} · ${client.postalCode} ${client.city}`],
    ["SIRET", client.siret || "Non renseigné"],
    ["Modèle et série", [machine.modele, machine.numeroSerie].filter(Boolean).join(" · ") || "Non renseignés"],
    ["Emplacement", machine.localisation || "Non renseigné"],
    ["PRG du fluide", machine.prg ? machine.prg.toLocaleString("fr-FR") : "—"],
    ["Dernier contrôle", machine.dernierControleEtancheite ? frDate(machine.dernierControleEtancheite) : "Aucun enregistré"],
    ["Fréquence", period],
    ["Échéance estimée", due || "—"],
  ];

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Attestation F-Gas · ${esc(machine.equipementId)}</title>
  <style>
    body { margin: 0; background: #f0f5f6; color: #102f40; font: 15px/1.45 system-ui,sans-serif }
    main { max-width: 680px; margin: 3vh auto; padding: clamp(16px,4vw,36px); background: white; border-top: 5px solid #08786e }
    header, tr { display: flex; justify-content: space-between; gap: 12px }
    header { color: #08695f; font-size: 13px; font-weight: 700 }
    h1 { margin: 24px 0 4px; font-size: clamp(22px,4vw,30px); line-height: 1.15 }
    p { margin: 0; color: #476074 }
    section { margin: 20px 0; padding: 14px; border-left: 4px solid; background: #fff5df; color: #814900 }
    section strong { display: block; font-size: 18px }
    .OK,.EXEMPT { background: #e6f8f2; color: #076451 }
    .OVERDUE { background: #fff1ed; color: #a4301e }
    dl { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; margin: 20px 0 }
    dt, small, footer { font-size: 12px; color: #476074 }
    dd { margin: 3px 0 0; font-size: clamp(16px,3vw,22px); font-weight: 700 }
    table { border-collapse: collapse; width: 100%; font-size: 14px }
    tr { padding: 9px 0; border-top: 1px solid #d6e1e4 }
    th { text-align: left; font-weight: 500; color: #476074; flex: 0 0 34% }
    td { text-align: right; overflow-wrap: anywhere; min-width: 0 }
    footer { margin: 16px 0 }
    button { background: #08695f; color: white; font: inherit; font-weight: 600; width: 100%; border: 0; border-radius: 8px; padding: 14px; cursor: pointer }
    @media print { body { background: white } main { margin: 0; padding: 12px } button { display: none } }
  </style>
</head>
<body><main>
  <header><span>BRÉVANE · REGISTRE F-GAS</span><span>${esc(client.agence)}</span></header>
  <h1>${esc(machine.type)} ${esc(machine.marque)}</h1>
  <p>${esc(machine.equipementId)} · ${esc(client.clientRef)}</p>
  <section class="${fgasStatus}"><strong>${status[0]}</strong>${status[1]}</section>
  <dl>
    <div><dt>Fluide</dt><dd>${esc(machine.fluide || "—")}</dd></div>
    <div><dt>Charge (kg)</dt><dd>${chargeKg?.toLocaleString("fr-FR") ?? "—"}</dd></div>
    <div><dt>Tonnes éq. CO₂</dt><dd>${teqCo2?.toLocaleString("fr-FR") ?? "—"}</dd></div>
  </dl>
  ${machine !== original ? "<p>Charge déclarée par le client via Froid-Pass.</p>" : ""}
  ${machine.r404aVirginRechargeBanned ? "<p><strong>Alerte Brévane · R404A</strong> — Recharge en fluide vierge exclue. Étudier le remplacement avec l’agence.</p>" : ""}
  <table>${rows.map(([key, value]) => `<tr><th scope="row">${key}</th><td>${esc(value)}</td></tr>`).join("")}</table>
  <footer>Froid-Pass · Situation au ${frDate(getOverview().exportDate)} selon le mémo Brévane. Données de démonstration. Cette fiche ne remplace pas une attestation signée.</footer>
  <button onclick="window.print()">Imprimer ou enregistrer en PDF</button>
</main></body></html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
