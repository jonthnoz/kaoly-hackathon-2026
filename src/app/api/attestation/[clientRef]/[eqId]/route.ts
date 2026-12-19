import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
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

  const machine = client.machines.find((m) => m.equipementId === eqId);
  if (!machine) {
    return new NextResponse("Équipement introuvable", { status: 404 });
  }

  const shared = await readSharedState();
  const patchedCharge = shared.fgasChargePatches?.[machine.equipementId];
  const chargeKg = typeof patchedCharge === "number" ? patchedCharge : machine.chargeKg;
  const teqCo2 =
    chargeKg !== null && machine.prg > 0
      ? Math.round(((chargeKg * machine.prg) / 1000) * 100) / 100
      : machine.teqCo2;
  const r404aBanned = machine.fluide === "R404A" && teqCo2 !== null && teqCo2 >= 40;
  const period =
    teqCo2 === null || teqCo2 < 5
      ? "Exempté (< 5 t éq. CO2)"
      : teqCo2 >= 50
      ? "Tous les 6 mois (≥ 50 t éq. CO2)"
      : "Tous les 12 mois (≥ 5 t éq. CO2)";

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Attestation F-Gas — ${esc(machine.equipementId)} · Brévane 2.0</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 760px; margin: 24px auto; padding: 24px; color: #0f172a; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 20px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: #e0f2fe; color: #0369a1; }
    .warn { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 12px 14px; border-radius: 8px; margin: 16px 0; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; font-size: 14px; }
    th { background: #f8fafc; width: 38%; color: #334155; }
    .actions { margin-top: 24px; display: flex; gap: 12px; }
    button { background: #0284c7; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    @media print { .actions { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="badge">BRÉVANE FROID &amp; CUISINE SAS · REGISTRE F-GAS / DREAL</div>
      <h1 style="margin:8px 0 4px;font-size:22px;">Fiche de Conformité Fluides Frigorigènes</h1>
      <div style="font-size:13px;color:#475569;">Générée en direct via Froid-Pass · Export de référence 01/12/2026</div>
    </div>
    <div style="text-align:right;font-size:13px;color:#334155;">
      <strong>Agence :</strong> ${esc(client.agence)}<br/>
      <strong>Client :</strong> ${esc(client.clientRef)}
    </div>
  </div>

  <table>
    <tr><th>Exploitant (Client)</th><td><strong>${esc(client.name)}</strong> — ${esc(client.address)} ${esc(client.postalCode)} ${esc(client.city)}</td></tr>
    <tr><th>SIRET</th><td>${esc(client.siret || "Non renseigné")}</td></tr>
    <tr><th>Équipement</th><td><strong>${esc(machine.equipementId)}</strong> — ${esc(machine.type)} ${esc(machine.marque)} ${esc(machine.modele)}</td></tr>
    <tr><th>N° de série / Localisation</th><td>${esc(machine.numeroSerie || "À compléter")} · ${esc(machine.localisation || "—")}</td></tr>
    <tr><th>Fluide frigorigène &amp; PRG</th><td><strong>${esc(machine.fluide || "Aucun")}</strong> (PRG : ${machine.prg})</td></tr>
    <tr><th>Charge nominale (kg)</th><td><strong>${chargeKg !== null ? `${chargeKg} kg` : "Non renseignée (à compléter par le client)"}${typeof patchedCharge === "number" ? " (complété via Froid-Pass)" : ""}</strong></td></tr>
    <tr><th>Équivalent CO2</th><td><strong>${teqCo2 !== null ? `${teqCo2} tonnes éq. CO2` : "Non calculable"}</strong></td></tr>
    <tr><th>Périodicité légale DREAL</th><td>${esc(period)}</td></tr>
    <tr><th>Dernier contrôle d'étanchéité</th><td>${esc(machine.dernierControleEtancheite || "Aucun contrôle enregistré")}</td></tr>
    <tr><th>Prochaine échéance estimée</th><td>${esc(machine.prochainControleDue || "À planifier")}</td></tr>
  </table>

  ${
    r404aBanned
      ? `<div class="warn"><strong>⚠️ INTERDICTION DE RECHARGE EN FLUIDE VIERGE (Règlement F-Gas UE) :</strong> Cet équipement au R404A dépasse 40 tonnes éq. CO2 (${teqCo2} t). Toute recharge en R404A vierge est interdite : anticipez un rétrofit ou un remplacement financé vers R290 / R744 (CO2).</div>`
      : ""
  }

  <div style="font-size:12px;color:#64748b;margin-top:20px;">
    Document synthétique issu de la base unifiée Brévane 2.0 (données synthétiques hackathon). Ne remplace pas un CERFA 15497*04 signé par un opérateur attesté.
  </div>

  <div class="actions">
    <button onclick="window.print()">Imprimer / Enregistrer en PDF</button>
    <button style="background:#475569" onclick="window.close()">Fermer</button>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
