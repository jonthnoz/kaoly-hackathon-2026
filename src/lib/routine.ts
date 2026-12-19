import type { MachineItem } from "./types";

export type Rhythm = "daily" | "weekly";

// Seules les enceintes de conservation entrent dans la tournée de relevés.
export function needsReading(m: Pick<MachineItem, "type">) {
  return /chambre froide|vitrine réfrigérée|armoire réfrigérée|table réfrigérée|saladette/i.test(m.type);
}

export function outsideRange(m: Pick<MachineItem, "type">, value: number) {
  return /négative|congél/i.test(m.type) ? value > -18 : value < 0 || value > 4;
}

const parisDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" });

export function readingPeriod(date: Date, rhythm: Rhythm) {
  const local = parisDate.format(date);
  if (rhythm === "daily") return local;
  const monday = new Date(local + "T00:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  return monday.toISOString().slice(0, 10);
}
