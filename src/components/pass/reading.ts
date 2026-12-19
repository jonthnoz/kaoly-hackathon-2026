import type { VisionResult } from "./api";

export function parseReading(text: string): number | null {
  const match = text.trim().replace("−", "-").match(/^([+-]?\s*\d{1,2}(?:[.,]\d{1,2})?)\s*(?:°\s*C?)?$/i);
  if (!match) return null;
  const value = Number(match[1].replace(/\s/g, "").replace(",", "."));
  return value >= -50 && value <= 70 ? value : null;
}

export function displayTemperature(result: VisionResult) {
  if (!result.available || !["haute", "moyenne"].includes(result.confidence ?? "")) return null;
  return parseReading(String(result.temperatureC));
}

export async function readDisplay(url: string) {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    langPath: "/ocr",
    corePath: "/ocr/tesseract-core-lstm.wasm.js",
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
    const { data } = await worker.recognize(url);
    return data.confidence >= 60 ? parseReading(data.text) : null;
  } finally {
    await worker.terminate();
  }
}
