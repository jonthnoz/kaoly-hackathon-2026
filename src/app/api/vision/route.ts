import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";

// Lecture de l’afficheur uniquement. Les observations sont saisies par le client.
export const runtime = "nodejs";
export const maxDuration = 30;

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type MediaType = (typeof MEDIA_TYPES)[number];
const MAX_BASE64 = 4_000_000; // ~3 Mo d'image : la photo est déjà réduite côté téléphone

export interface VisionResponse {
  available: boolean;
  temperatureC?: number | null;
  confidence?: "haute" | "moyenne" | "faible";
  reason?: string;
}

export async function POST(req: NextRequest) {
  let body: { clientRef?: string; equipementId?: string; imageBase64?: string; mediaType?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const { clientRef, equipementId, imageBase64, mediaType } = body;
  if (!clientRef || !equipementId || !imageBase64) {
    return NextResponse.json({ error: "Fiche, machine et photo requises" }, { status: 400 });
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
    required: ["temperatureC", "confidence"],
    properties: {
      temperatureC: { type: ["number", "null"], description: "Température lue sur l'afficheur ou le thermomètre, sinon null" },
      confidence: { type: "string", enum: ["haute", "moyenne", "faible"] },
    },
  };

  const prompt = "Recopie uniquement la température affichée en °C, signe et décimales compris. Un nombre isolé en gros plan suffit, même sans unité. Si le signe ou les chiffres sont incertains, si plusieurs valeurs sont visibles ou si la photo ne montre pas de valeur lisible, retourne null. Ne déduis rien du reste de la photo.";

  try {
    const anthropic = new Anthropic();
    const response = await anthropic.beta.messages.create(
      {
        model: "claude-sonnet-5-5",
        max_tokens: 400,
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

    console.info("vision.tokens", response.usage.input_tokens, response.usage.output_tokens);
    if (response.stop_reason === "refusal") {
      return NextResponse.json({ available: false, reason: "refusal" } satisfies VisionResponse);
    }
    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json({ available: false, reason: "empty" } satisfies VisionResponse);
    }
    const parsed = JSON.parse(text.text) as Required<Omit<VisionResponse, "available" | "reason">>;
    const t = typeof parsed.temperatureC === "number" && parsed.temperatureC >= -50 && parsed.temperatureC <= 70 ? parsed.temperatureC : null;
    return NextResponse.json({
      available: true,
      temperatureC: t,
      confidence: parsed.confidence,
    } satisfies VisionResponse);
  } catch (err) {
    console.error("vision", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return NextResponse.json({ available: false, reason: "error" } satisfies VisionResponse);
  }
}
