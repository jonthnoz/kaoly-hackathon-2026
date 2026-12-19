"""Rebuild after etl_build_data.py. One commercial segment per canonical site."""

import json
from collections import Counter
from datetime import date

from etl_build_data import (
    CLIENTS_OUT_DIR,
    EXPORT_DATE,
    OUT_DIR,
    ROOT,
    load_csv,
    parse_date,
    parse_num,
)

aliases = json.loads((OUT_DIR / "alias_map.json").read_text())


def canonical(ref):
    return aliases.get(ref, {}).get("canonical", ref)


visits = {}
failures = Counter()
returns = Counter()
for lyon in (False, True):
    region = "lyon" if lyon else "idf"
    for row in load_csv(f"interventions/interventions_{region}.csv"):
        ref = canonical(row["Code client" if lyon else "client_ref"])
        eq = row["Matériel" if lyon else "equipement_id"].strip()
        day = parse_date(row["Date interv" if lyon else "debut_intervention"])
        kind = row["Type" if lyon else "type"].lower()
        if kind in ("dep", "depannage") and day and day.year == 2026:
            failures[ref] += 1
        if kind not in ("dep", "depannage", "retour", "revisite"):
            continue
        if (
            kind in ("retour", "revisite")
            and day
            and date(2025, 12, 1) <= day < EXPORT_DATE
            and row["Etat" if lyon else "statut"].lower() == "terminee"
        ):
            returns[ref] += 1
        if eq.startswith("EQ-") and row.get("nb_equipements", "1") == "1":
            visits[row["N° bon" if lyon else "intervention_id"].strip()] = (ref, eq)

billed = Counter()
for lyon in (False, True):
    source = "lyon_ebp" if lyon else "idf_sage"
    for row in load_csv(f"finance/factures_{source}.csv"):
        key = visits.get(row["Réf. bon" if lyon else "intervention_id"].strip())
        day = parse_date(row["Date" if lyon else "date_facture"])
        if not key or not day or not date(2024, 12, 1) <= day < EXPORT_DATE:
            continue
        if key[0] == canonical(row["Code client" if lyon else "client_ref"]):
            billed[key] += parse_num(row["Total HT" if lyon else "montant_ht"]) or 0

offers = {}
prospects = {}
pool = Counter()
for path in sorted(CLIENTS_OUT_DIR.glob("*.json")):
    for ref, client in json.loads(path.read_text()).items():
        if not client["active"]:
            continue
        machines = client["machines"]
        contracts = client["contracts"]
        expired = [c for c in contracts if c["statut"] == "échu non renouvelé"]
        cooling = [m for m in machines if m["fluide"]]
        candidates = []
        for m in cooling:
            offer = m["faasOffer"]
            eq = m["equipementId"]
            if not offer or m["breakdowns24m"] < 4 or billed[ref, eq] <= 0:
                continue
            repairs = round(billed[ref, eq] / 2, 2)
            rent = offer["monthlyLeaseEur"]
            energy = offer["annualEnergySavingEur"]
            gain = round(repairs + energy - rent * 12, 2)
            candidates.append(
                {
                    "id": eq,
                    "machine": m["type"],
                    "repairs": repairs,
                    "energy": energy,
                    "rent": rent,
                    "gain": gain,
                    "failures": m["breakdowns24m"],
                }
            )
        best = max(candidates, key=lambda x: x["gain"], default=None)
        if best:
            offers[ref] = {**best, "study": False}
        if any(c["statut"] == "actif" for c in contracts):
            pool["returns"] += returns[ref]
        elif expired:
            pool["renewals"] += len(expired)
            pool["renewalSales"] += sum(c["prixAnnuelHt"] for c in expired)
        elif best and best["gain"] > 0:
            offers[ref]["study"] = True
            pool["studies"] += 1
            if not client["overdueTotalTtc"]:
                pool["financeable"] += 1
                pool["lostRepairSales"] += best["repairs"]
        elif failures[ref] >= 3 and cooling:
            prospects[ref] = 480 + 60 * len(cooling)
            pool["prospects"] += 1
            pool["annualFees"] += 480 + 60 * len(cooling)
        else:
            for m in cooling:
                if m["fgasStatus"] == "OVERDUE" and not m["contratId"]:
                    pool["checks"] += 1
                    pool["checkSales"] += (
                        135 if client["agence"] == "Vénissieux" else 145
                    )

print(pool, len(offers), offers.get("CLI-12939"))
output = {
    "prospects": dict(sorted(prospects.items())),
    "pool": dict(sorted(pool.items())),
    "offers": dict(sorted(offers.items())),
}
(ROOT / "src/lib/portfolio.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2) + "\n"
)
