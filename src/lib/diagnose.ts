import { getCatalogueStock, getOverview } from "./data";
import type {
  CataloguePartItem,
  ClientPassDetail,
  DiagnosisRequest,
  DiagnosisResponse,
  MachineItem,
} from "./types";

const HARD_KEYWORDS = [
  "panne",
  "arrêt",
  "arret",
  "plus de froid",
  "ne refroidit plus",
  "ne fait plus",
  "ne produit plus",
  "ne chauffe plus",
  "disjoncte",
  "marchandise",
  "urgent",
  "chaud",
  "HS",
  "alarme rouge",
];

const PART_FAMILY_HINTS: Array<{ keywords: string[]; prefixes: string[]; cause: string }> = [
  {
    keywords: ["ventil", "bruit", "vibre", "givre", "évapo", "evapo"],
    prefixes: ["VEVAP", "VCOND", "MOTEX"],
    cause: "Ventilateur évaporateur EC ou condenseur en fin de vie (cause fréquente de prise en glace).",
  },
  {
    keywords: ["carte", "affich", "clignot", "régul", "regul", "température", "temperature", "dérive", "derive", "degivr", "dégivr"],
    prefixes: ["REGUL", "SONDE", "RESIS"],
    cause: "Dérive du régulateur électronique ou sonde NTC (hors kit véhicule 2019 — pièce #1 des revisites).",
  },
  {
    keywords: ["eau", "flaque", "fuite", "glaçon", "glacon", "creux", "pompe", "vidange"],
    prefixes: ["POMPE", "ELECV"],
    cause: "Pompe de vidange ou électrovanne d'arrivée d'eau défaillante.",
  },
  {
    keywords: ["porte", "joint", "ferme", "charnière", "charniere"],
    prefixes: ["JOINT", "CHARN"],
    cause: "Défaut d'étanchéité de porte / joint magnétique entraînant surconsommation et givre.",
  },
  {
    keywords: ["compresseur", "disjoncte", "ne refroidit plus", "plus de froid", "chaud"],
    prefixes: ["COMP", "CONTA", "CONDO", "REGUL"],
    cause: "Défaut groupe froid (compresseur, contacteur ou carte de commande).",
  },
  {
    keywords: ["fluide", "gaz", "r404"],
    prefixes: ["FLUID", "DETEN", "FILTR"],
    cause: "Suspicion de fuite ou manque de charge fluide frigorigène (intervention frigoriste habilité requise).",
  },
];

function pickBestPart(
  machine: MachineItem | undefined,
  symptomLower: string
): { part: CataloguePartItem | null; cause: string } {
  const catalogue = getCatalogueStock();
  const brand = (machine?.marque || "").toLowerCase();

  let matchedPrefixes: string[] = ["REGUL", "VEVAP", "ELECV", "SONDE"];
  let cause =
    "Dérive détectée au relevé HACCP : vérification régulation électronique, sonde et ventilation avant panne franche.";

  for (const hint of PART_FAMILY_HINTS) {
    if (hint.keywords.some((kw) => symptomLower.includes(kw))) {
      matchedPrefixes = hint.prefixes;
      cause = hint.cause;
      break;
    }
  }

  // Score every real part from catalogue_stock.json
  let best: CataloguePartItem | null = null;
  let bestScore = -1;

  for (const item of catalogue) {
    const prefix = item.ref.split("-")[0];
    if (!matchedPrefixes.includes(prefix)) continue;

    let score = 0;
    if (brand && item.marque.toLowerCase() === brand) score += 100;
    else if (item.marque.toLowerCase().includes("univ") || item.ref.includes("-UNI-")) score += 40;

    // Prefer parts matching prefix priority order
    score += (matchedPrefixes.length - matchedPrefixes.indexOf(prefix)) * 20;
    // Prefer high real 24m usage & available stock
    score += Math.min(item.usage24m / 5, 50);
    if (item.stockGennevilliers + item.stockVenissieux + item.stockVansTotal > 0) score += 15;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return { part: best, cause };
}

async function tryLlmRefinement(
  machine: MachineItem | undefined,
  symptomText: string,
  candidatePart: CataloguePartItem | null
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey || !machine) return null;

  try {
    const prompt = `Tu es un expert frigoriste français chez Brévane. En 1 seule phrase courte (<25 mots), explique la cause probable pour un restaurateur : Machine=${machine.type} ${machine.marque} (${machine.fluide || "sans fluide"}, ${machine.ageYears ?? "?"} ans, ${machine.breakdowns24m} pannes en 24m). Symptôme="${symptomText}". Pièce probable du catalogue="${candidatePart?.ref ?? ""} ${candidatePart?.libelle ?? ""}".`;
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 80, temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(3500),
      }
    );
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}

export function assessReport(machine: MachineItem, symptomText: string, temperatureC?: number | null) {
  const lower = symptomText.toLowerCase();
  const hasHard = HARD_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
  const threshold = /négative|congél/i.test(machine.type) ? -14 : 7;
  const urgent = hasHard || (typeof temperatureC === "number" && temperatureC > threshold);
  return {
    hasHard,
    urgent,
    impactDelta: {
      recurringResultEurYr: urgent ? 0 : 95,
      savCallsAvoided: urgent ? 1 : 2,
      p1Prevented: urgent ? 0 : 1,
    },
  };
}

export async function runDiagnosis(
  client: ClientPassDetail,
  machine: MachineItem,
  req: DiagnosisRequest
): Promise<DiagnosisResponse> {
  const { hasHard, urgent, impactDelta } = assessReport(machine, req.symptomText, req.temperatureC);
  const severity = hasHard ? "panne_franche" : "signal_faible";
  const priority = urgent ? "P1 (Urgence jour même)" : "P2 (Préventif planifié)";
  const { part, cause: deterministicCause } = pickBestPart(machine, req.symptomText.toLowerCase());
  const llmCause = await tryLlmRefinement(machine, req.symptomText, part);
  const mode = llmCause ? "llm" : "deterministic-catalog";
  const probableCause = llmCause || deterministicCause;

  const isLyon = client.agence === "Vénissieux";
  let stockStatusLabel = "Vérification magasin requise";
  if (part) {
    const localStock = isLyon ? part.stockVenissieux : part.stockGennevilliers;
    const otherStock = isLyon ? part.stockGennevilliers : part.stockVenissieux;
    if (localStock > 0) {
      stockStatusLabel = `${localStock} en stock à ${client.agence} (prête à embarquer)`;
    } else if (part.stockVansTotal > 0) {
      stockStatusLabel = `${part.stockVansTotal} unité(s) en stock dans les véhicules du réseau`;
    } else if (otherStock > 0) {
      stockStatusLabel = `${otherStock} en stock à l'autre agence (transfert J+1)`;
    } else {
      stockStatusLabel = "Rupture interne — commande fournisseur anticipée avant passage";
    }
  }

  let warrantyAlert: string | null = null;
  if (machine?.inManufacturerWarranty) {
    warrantyAlert = `Garantie constructeur ${machine.marque} (${machine.warrantyMonths} mois, jusqu'au ${machine.warrantyUntil}) : pré-déclaration automatique (+65 € MO + prix d'achat pièce, délai < 60 j).`;
  } else if (machine?.r404aVirginRechargeBanned) {
    warrantyAlert = `ALERTE R404A (${machine.teqCo2} t éq. CO2 ≥ 40 t) : recharge en fluide vierge interdite — présenter l'offre Froid-as-a-Service sur place.`;
  }

  const techNom = client.recommendedTech.nom;
  const partShort = part ? `${part.ref} (${part.libelle})` : "contrôle diagnostic complet";
  const tempInfo =
    typeof req.temperatureC === "number" ? ` Relevé HACCP : ${req.temperatureC}°C.` : "";
  const photoInfo = req.hasPhoto ? " Photo client jointe." : "";

  const smsText = `[BRÉVANE 2.0 · BRIEF AUTO · ${priority}] ${client.name} (${client.city}) — ${
    machine ? `${machine.type} ${machine.marque} (${machine.equipementId})` : "Machine"
  }.${tempInfo} Symptôme : "${req.symptomText}".${photoInfo} → Pièce probable : ${partShort} [${stockStatusLabel}].${
    machine && machine.breakdowns24m >= 4
      ? ` Historique : ${machine.breakdowns24m} pannes en 24m (citron).`
      : ""
  }${machine?.inManufacturerWarranty ? " SOUS GARANTIE CONSTRUCTEUR." : ""}`;

  // Ce que le technicien lit / entend dans son camion : 4 informations, phrases courtes.
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const symptom = cap(req.symptomText.trim().replace(/[.\s]+$/, ""));
  const reading = typeof req.temperatureC === "number" ? ` (${req.temperatureC} °C)` : "";
  const partName = part ? part.libelle.toLowerCase() : "";
  const where = part ? stockStatusLabel.replace(/\s*\(.*\)$/, "") : "";
  const card = {
    quand: urgent ? "Aujourd’hui, en urgence" : "À votre prochaine tournée",
    ou: `${client.name} · ${client.address}, ${client.city}`,
    quoi: `${machine.type} : ${symptom.toLowerCase()}${reading}`,
    prendre: part ? `${cap(partName)} · ${where}` : "Rien de précis : diagnostic sur place",
  };
  const voiceScriptFr = [
    `${urgent ? "En urgence aujourd’hui" : "Pour votre prochaine tournée"} : ${client.name}, à ${client.city}.`,
    `${machine.type}${typeof req.temperatureC === "number" ? `, ${req.temperatureC} degrés` : ""}. ${symptom}.`,
    part ? `Prenez : ${partName}.` : "Prévoyez un diagnostic.",
  ].join(" ");

  const rates = getOverview().metrics.weakSignalVsHardP1;
  return {
    mode,
    severity,
    p1RiskPct: hasHard ? rates.hardP1Pct : rates.numericValue,
    suggestedPriority: priority,
    probableCause,
    recommendedPart: part
      ? {
          ref: part.ref,
          libelle: part.libelle,
          prixVenteHt: part.prixVenteHt,
          stockGennevilliers: part.stockGennevilliers,
          stockVenissieux: part.stockVenissieux,
          stockVansTotal: part.stockVansTotal,
          stockStatusLabel,
          in2019Kit: part.in2019Kit,
        }
      : null,
    warrantyAlert,
    techBrief: {
      technicienNom: techNom,
      smsText,
      voiceScriptFr,
      card,
    },
    impactDelta,
  };
}
