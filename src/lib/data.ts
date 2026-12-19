import fs from "node:fs";
import path from "node:path";
import type {
  CataloguePartItem,
  ClientPassDetail,
  ClientSummary,
  MachineItem,
  OverviewData,
} from "./types";

const DATA_ROOT = path.join(process.cwd(), "public", "data");

let overviewCache: OverviewData | null = null;
let indexCache: ClientSummary[] | null = null;
let aliasCache: Record<string, { canonical: string; bucket: string }> | null = null;
let catalogueCache: CataloguePartItem[] | null = null;
const bucketCache = new Map<string, Record<string, ClientPassDetail>>();

function readJson<T>(...segments: string[]): T {
  const fullPath = path.join(DATA_ROOT, ...segments);
  const raw = fs.readFileSync(fullPath, "utf-8");
  return JSON.parse(raw) as T;
}

export function getOverview(): OverviewData {
  if (!overviewCache) {
    overviewCache = readJson<OverviewData>("overview.json");
  }
  return overviewCache;
}

export function getClientsIndex(): ClientSummary[] {
  if (!indexCache) {
    indexCache = readJson<ClientSummary[]>("clients_index.json");
  }
  return indexCache;
}

export function getAliasMap(): Record<string, { canonical: string; bucket: string }> {
  if (!aliasCache) {
    aliasCache = readJson<Record<string, { canonical: string; bucket: string }>>(
      "alias_map.json"
    );
  }
  return aliasCache;
}

export function getCatalogueStock(): CataloguePartItem[] {
  if (!catalogueCache) {
    catalogueCache = readJson<CataloguePartItem[]>("catalogue_stock.json");
  }
  return catalogueCache;
}

export function getClientDetail(rawRef: string): ClientPassDetail | null {
  const cleaned = rawRef.trim();
  if (!cleaned) return null;

  const aliases = getAliasMap();
  const key = cleaned.toUpperCase();
  const hit = Object.hasOwn(aliases, key) ? aliases[key] : null;

  if (!hit) return null;

  let bucketData = bucketCache.get(hit.bucket);
  if (!bucketData) {
    bucketData = readJson<Record<string, ClientPassDetail>>(
      "clients",
      `${hit.bucket}.json`
    );
    bucketCache.set(hit.bucket, bucketData);
  }

  return bucketData[hit.canonical] || null;
}

export function searchClients(params: {
  q?: string;
  filter?: string;
  limit?: number;
}): { totalMatched: number; items: ClientSummary[] } {
  const all = getClientsIndex();
  const q = (params.q || "").trim().toLowerCase();
  const filter = (params.filter || "all").trim().toLowerCase();
  const limit = Math.min(Math.max(params.limit || 25, 1), 100);

  let list = all;

  if (filter === "heroes") {
    list = list.filter((c) => c.heroNumber !== null);
  } else if (filter === "stuck_part") {
    list = list.filter((c) => c.hasStuckPartInStock);
  } else if (filter === "live_week") {
    list = list.filter((c) => c.hasLiveVisit);
  } else if (filter === "lemon_r404a") {
    list = list.filter((c) => c.hasLemonOrR404a);
  } else if (filter === "lyon_fgas") {
    list = list.filter((c) => c.agence === "Vénissieux" && c.missingFgasCount > 0);
  } else if (filter === "expired_contract") {
    list = list.filter((c) => c.contractStatus === "échu non renouvelé");
  } else if (filter === "debtors") {
    list = list.filter((c) => c.overdueTtc > 0);
  }

  if (q) {
    list = list.filter(
      (c) =>
        c.clientRef.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.siret.includes(q) ||
        c.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }

  return {
    totalMatched: list.length,
    items: list.slice(0, limit),
  };
}

// Same inspection intervals and reference date as the Brévane export.
export function withReportedCharge(machine: MachineItem, chargeKg?: number): MachineItem {
  if (!chargeKg || chargeKg <= 0) return machine;

  const teqCo2 = machine.prg > 0 ? Math.round(chargeKg * machine.prg / 10) / 100 : null;
  let prochainControleDue = null;
  let fgasStatus: MachineItem["fgasStatus"] = "EXEMPT";
  if (machine.prg > 3 && teqCo2 !== null && teqCo2 >= 5) {
    fgasStatus = "NEVER_CHECKED";
    if (machine.dernierControleEtancheite) {
      const due = new Date(machine.dernierControleEtancheite);
      due.setUTCDate(due.getUTCDate() + (teqCo2 >= 50 ? 182 : 365));
      prochainControleDue = due.toISOString().slice(0, 10);
      fgasStatus = prochainControleDue < getOverview().exportDate ? "OVERDUE" : "OK";
    }
  }
  return {
    ...machine, chargeKg, teqCo2, prochainControleDue, fgasStatus,
    r404aVirginRechargeBanned: machine.fluide === "R404A" && teqCo2 !== null && teqCo2 >= 40,
  };
}
