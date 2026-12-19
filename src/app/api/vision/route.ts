import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";

/**
 * Analyse de la photo prise par le client (vision Claude).
 * L'IA ne fait que REGARDER : elle choisit parmi les symptômes proposés pour cette machine
 * et lit l'afficheur si on le voit. Le choix de la pièce, du stock et du technicien reste
 * calculé ensuite par /api/diagnose sur les données réelles.
 * Sans clé ANTHROPIC_API_KEY, renvoie { available: false } et l'écran garde les boutons manuels.
 */

export const runtime = "nodejs";
export const maxDuration = 30;

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type MediaType = (typeof MEDIA_TYPES)[number];
const MAX_BASE64 = 4_000_000; // ~3 Mo d'image : la photo est déjà réduite côté téléphone

export interface VisionResponse {
  available: boolean;
  usable?: boolean;
  symptoms?: string[];
  temperatureC?: number | null;
  summary?: string;
  confidence?: "haute" | "moyenne" | "faible";
  reason?: string;
}

export async function POST(req: NextRequest) {
  let body: { clientRef?: string; equipementId?: string; imageBase64?: string; mediaType?: string; allowedSymptoms?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const { clientRef, equipementId, imageBase64, mediaType } = body;
  const allowed = Array.isArray(body.allowedSymptoms)
    ? body.allowedSymptoms.filter((s): s is string => typeof s === "string" && s.length > 0 && s.length < 60).slice(0, 8)
    : [];
  if (!clientRef || !equipementId || !imageBase64 || !allowed.length) {
    return NextResponse.json({ error: "clientRef, equipementId, imageBase64 et allowedSymptoms sont requis" }, { status: 400 });
  }
  if (!MEDIA_TYPES.includes(mediaType as MediaType)) {
    return NextResponse.json({ error: "Format d'image non pris en charge" }, { status: 400 });
  }
  if (imageBase64.length > MAX_BASE64) {
    return NextResponse.json({ error: "Image trop lourde" }, { status: 413 });
  }

  const client = getClientDetail(clientRef);
  const machine = client?.machines.find((m) => m.equipementId === equipementId);
  if (!client || !machine) {
    return NextResponse.json({ error: "Machine inconnue" }, { status: 404 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ available: false, reason: "no_key" } satisfies VisionResponse);
  }

  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["usable", "symptoms", "temperatureC", "summary", "confidence"],
    properties: {
      usable: { type: "boolean", description: "Vrai si la température est lisible ou si un symptôme est visible. Un gros plan des chiffres suffit." },
      symptoms: { type: "array", items: { type: "string", enum: allowed } },
      temperatureC: { type: ["number", "null"], description: "Température lue sur l'afficheur ou le thermomètre, sinon null" },
      summary: { type: "string", description: "Une phrase courte en français, adressée au restaurateur" },
      confidence: { type: "string", enum: ["haute", "moyenne", "faible"] },
    },
  };

  const prompt = [
    `Tu aides un restaurateur à faire le relevé de sa machine : ${machine.type} ${machine.marque} ${machine.ageYears ? `, ${Math.floor(machine.ageYears)} ans` : ""}.`,
    `Regarde la photo et coche uniquement les symptômes réellement visibles parmi : ${allowed.map((s) => `« ${s} »`).join(", ")}.`,
    "Si rien d'anormal n'est visible, renvoie une liste vide. N'invente pas de symptôme invisible sur une photo (un bruit, par exemple).",
    "Lis en priorité la température. Un nombre isolé en gros plan sur un écran de démonstration suffit, même sans unité ni machine visible. Préserve signe et décimales. Si plusieurs valeurs, unité Fahrenheit, texte non pertinent, image vide ou chiffres ambigus, renvoie null. Ne déduis jamais la valeur attendue.",
    "La confiance concerne la lecture des chiffres quand ils sont présents. Ne demande pas de montrer le reste de la machine.",
    "summary : une phrase simple, sans jargon, qui dit ce que tu vois (ex. « Je vois une couche de givre sur l'évaporateur. »).",
  ].join("\n");

  try {
    const anthropic = new Anthropic();
    const response = await anthropic.beta.messages.create(
      {
        model: "claude-sonnet-5-5",
        max_tokens: 2000,
        output_config: { effort: "low", format: { type: "json_schema", schema } },
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType as MediaType, data: imageBase64 } },
              { type: "text", text: prompt },
            ],
          },
        ],
      },
      { timeout: 9_000, maxRetries: 0 },
    );

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ available: false, reason: "refusal" } satisfies VisionResponse);
    }
    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json({ available: false, reason: "empty" } satisfies VisionResponse);
    }
    const parsed = JSON.parse(text.text) as Required<Omit<VisionResponse, "available" | "reason">>;
    const symptoms = (parsed.symptoms ?? []).filter((s) => allowed.includes(s));
    const t = typeof parsed.temperatureC === "number" && parsed.temperatureC > -40 && parsed.temperatureC < 120 ? parsed.temperatureC : null;
    return NextResponse.json({
      available: true,
      usable: !!parsed.usable,
      symptoms,
      temperatureC: t,
      summary: String(parsed.summary ?? "").slice(0, 200),
      confidence: parsed.confidence,
    } satisfies VisionResponse);
  } catch (err) {
    console.error("vision", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return NextResponse.json({ available: false, reason: "error" } satisfies VisionResponse);
  }
}
