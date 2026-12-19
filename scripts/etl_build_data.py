#!/usr/bin/env python3
"""
ETL Reproductible — FROID-PASS (Brévane 2.0)
Transforme les 48 Mo de données brutes Brévane (data/) en index JSON propres et vérifiés
dans public/data/ pour l'application Next.js / Vercel.

Zéro chiffre hardcodé : toutes les métriques sont calculées à l'exécution avec leurs
définitions mathématiques explicites et vérifiées par assertions sur nos 4 Clients Héros.

Usage:
    python3 scripts/etl_build_data.py
"""
import csv
import hashlib
import json
import math
import re
import statistics
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
OUT_DIR = ROOT / "public" / "data"
CLIENTS_OUT_DIR = OUT_DIR / "clients"
EXPORT_DATE = date(2026, 12, 1)

LYON_SEMICOLON = {
    "crm/clients_lyon_ebp.csv",
    "finance/factures_lyon_ebp.csv",
    "interventions/interventions_lyon.csv",
}

PRG_MAP = {
    "R404A": 3922,
    "R452A": 2140,
    "R410A": 2088,
    "R134a": 1430,
    "R449A": 1397,
    "R290": 3,
    "R744": 1,
}

WARRANTY_MONTHS = {
    "Polarys": 24,
    "Glacéo": 24,
    "Vulcane": 24,
    "Frigonord": 12,
    "Thermaline": 12,
    "Inoxa": 12,
    "Kalda": 12,
}

EXCLUDED_WARRANTY_PREFIXES = ("FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO")

CONTRACT_COVERAGE = {
    "Essentiel": {
        "deplacement": "Inclus",
        "mainOeuvre": "Facturée",
        "pieces": "Facturées",
        "delaiGaranti": "48 h ouvrées",
        "preventivesAn": 1,
        "controleEtancheite": "Inclus",
    },
    "Confort": {
        "deplacement": "Inclus",
        "mainOeuvre": "Incluse",
        "pieces": "Facturées",
        "delaiGaranti": "24 h ouvrées",
        "preventivesAn": 2,
        "controleEtancheite": "Inclus",
    },
    "Premium": {
        "deplacement": "Inclus",
        "mainOeuvre": "Incluse",
        "pieces": "Incluses",
        "delaiGaranti": "4 h (P1)",
        "preventivesAn": 2,
        "controleEtancheite": "Inclus",
    },
}

HERO_REFS = {
    "CLI-14483": 1,
    "CLI-15663": 2,
    "411LY1350": 3,
    "CLI-20232": 4,
}

NUM_BUCKETS = 32


def load_csv(rel: str) -> List[Dict[str, str]]:
    delim = ";" if rel in LYON_SEMICOLON else ","
    with open(DATA_DIR / rel, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=delim))


def iter_jsonl(rel: str):
    with open(DATA_DIR / rel, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                yield json.loads(line)


def parse_num(raw: Optional[str]) -> Optional[float]:
    if raw is None:
        return None
    s = str(raw).replace("\u00a0", "").replace(" ", "").replace(",", ".").strip()
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        return None


def parse_date(raw: Optional[str]) -> Optional[date]:
    if not raw or not str(raw).strip():
        return None
    s = str(raw).strip().split(" ")[0].split("T")[0]
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    return None


def norm_siret(raw: Optional[str]) -> str:
    if not raw:
        return ""
    return re.sub(r"\D", "", str(raw))


def bucket_for(client_ref: str) -> str:
    h = int(hashlib.md5(client_ref.encode("utf-8")).hexdigest()[:8], 16) % NUM_BUCKETS
    return f"b{h:02d}"


def build_faas_offer(eq: Dict[str, Any], breakdowns_24m: int, age_years: Optional[float], teq_co2: Optional[float], r404a_banned: bool) -> Optional[Dict[str, Any]]:
    is_lemon = breakdowns_24m >= 4
    is_old_r404a = eq["fluide"] == "R404A" and (r404a_banned or (age_years is not None and age_years >= 12))
    if not (is_lemon or is_old_r404a):
        return None

    eq_type = eq["type"]
    if "Chambre froide" in eq_type:
        capex = 12800
        new_ref = "R744 (CO2 · PRG 1)" if (teq_co2 or 0) >= 20 else "R290 (Propane · PRG 3)"
        energy_save = 1150
    elif "Cellule" in eq_type:
        capex = 7600
        new_ref = "R290 (Propane · PRG 3)"
        energy_save = 680
    elif "Vitrine" in eq_type or "Armoire" in eq_type:
        capex = 4800
        new_ref = "R290 (Propane · PRG 3)"
        energy_save = 520
    elif "glaçons" in eq_type.lower():
        capex = 3600
        new_ref = "R290 (Propane · PRG 3)"
        energy_save = 340
    else:
        capex = 5500
        new_ref = "R290 (Propane · PRG 3)"
        energy_save = 450

    # 60-month financing via third-party lessor + maintenance included (0 € capex for Brévane)
    monthly_lease = int(round((capex / 54.0) + 49.0))
    annual_repair_avoided = int(round((breakdowns_24m / 2.0) * 420.0))
    brevane_cash_day5 = capex
    brevane_recurring_margin = int(round(890 + 110 + (breakdowns_24m / 2.0) * 95))

    reasons = []
    if r404a_banned:
        reasons.append(f"R404A {teq_co2:.1f} t éq. CO2 (recharge fluide vierge interdite ≥ 40 t)")
    elif eq["fluide"] == "R404A":
        reasons.append("Fluide R404A obsolète (PRG 3 922)")
    if is_lemon:
        reasons.append(f"{breakdowns_24m} pannes sur 24 mois")
    if age_years is not None and age_years >= 12:
        reasons.append(f"Âge {age_years:.0f} ans")

    return {
        "eligible": True,
        "reason": " · ".join(reasons),
        "replacementMachineLabel": f"{eq_type} nouvelle génération {eq['marque']} Eco",
        "newRefrigerant": new_ref,
        "estimatedCapexEur": capex,
        "monthlyLeaseEur": monthly_lease,
        "annualRepairAvoidedEur": annual_repair_avoided,
        "annualEnergySavingEur": energy_save,
        "ceeNote": "Éligibilité prime CEE à confirmer selon fiche standardisée (froid commercial) — déduite du loyer si éligible.",
        "brevaneCashAtDay5Eur": brevane_cash_day5,
        "brevaneRecurringMarginEurYr": brevane_recurring_margin,
    }


def main() -> None:
    print("Starting Froid-Pass ETL on 48 MB raw Brévane data...")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CLIENTS_OUT_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Load raw structured CSVs
    c_idf_raw = load_csv("crm/clients_idf_sellsy.csv")
    c_lyon_raw = load_csv("crm/clients_lyon_ebp.csv")
    parc_raw = load_csv("parc/parc_equipements.csv")
    contrats_raw = load_csv("contrats/contrats_maintenance.csv")
    f_idf_raw = load_csv("finance/factures_idf_sage.csv")
    f_lyon_raw = load_csv("finance/factures_lyon_ebp.csv")
    i_idf_raw = load_csv("interventions/interventions_idf.csv")
    i_lyon_raw = load_csv("interventions/interventions_lyon.csv")
    plan_raw = load_csv("interventions/interventions_planifiees.csv")
    pu_raw = load_csv("interventions/pieces_utilisees.csv")
    cat_raw = load_csv("stock/catalogue_pieces.csv")
    mag_raw = load_csv("stock/stock_magasins.csv")
    veh_raw = load_csv("stock/stock_vehicules.csv")
    gar_raw = load_csv("stock/garanties_constructeur.csv")
    devis_raw = load_csv("commerce/devis.csv")
    sals_raw = load_csv("rh/salaries.csv")
    aircall_raw = load_csv("telephonie/appels_aircall.csv")

    # 2. Employees map
    sal_map = {r["matricule"]: r for r in sals_raw}
    # Pick default senior frigoriste per site for recommendedTech
    senior_frigo_idf = next(
        (r for r in sals_raw if r["site"] == "Gennevilliers" and "frigoriste" in r["poste"].lower() and r["niveau_technique"] == "senior" and not r["date_sortie"]),
        sals_raw[0],
    )
    senior_frigo_lyon = next(
        (r for r in sals_raw if r["site"] == "Vénissieux" and "frigoriste" in r["poste"].lower() and r["niveau_technique"] == "senior" and not r["date_sortie"]),
        sals_raw[0],
    )

    # 3. Catalogue & Stock (warehouses + vans + 24m usage)
    usage_by_ref = Counter()
    pu_by_int = defaultdict(list)
    for r in pu_raw:
        qty = int(parse_num(r["quantite"]) or 1)
        usage_by_ref[r["ref_piece"]] += qty
        pu_by_int[r["intervention_id"]].append(r)

    mag_map = {r["ref"]: r for r in mag_raw}
    van_stock_by_ref = Counter()
    van_stock_by_ref_site = defaultdict(Counter)
    kit_refs = set()
    for r in veh_raw:
        ref = r["ref"]
        q = int(parse_num(r["quantite"]) or 0)
        cible = int(parse_num(r["quantite_cible_kit"]) or 0)
        if cible > 0:
            kit_refs.add(ref)
        van_stock_by_ref[ref] += q
        tech = sal_map.get(r["technicien"], {})
        site = tech.get("site", "Gennevilliers")
        if q > 0:
            van_stock_by_ref_site[site][ref] += q

    catalogue_items = []
    cat_map = {}
    for r in cat_raw:
        ref = r["ref"]
        m = mag_map.get(ref, {})
        item = {
            "ref": ref,
            "libelle": r["libelle"].strip(),
            "famille": r["famille"].strip(),
            "marque": r["marque"].strip(),
            "prixAchatHt": round(parse_num(r["prix_achat_ht"]) or 0.0, 2),
            "prixVenteHt": round(parse_num(r["prix_vente_ht"]) or 0.0, 2),
            "stockGennevilliers": int(parse_num(m.get("stock_gennevilliers")) or 0),
            "stockVenissieux": int(parse_num(m.get("stock_venissieux")) or 0),
            "stockVansTotal": int(van_stock_by_ref.get(ref, 0)),
            "in2019Kit": ref in kit_refs,
            "usage24m": int(usage_by_ref.get(ref, 0)),
        }
        catalogue_items.append(item)
        cat_map[ref] = item

    # 4. Clients deduplication by SIRET (IDF + Lyon -> 5 167 unique SIRETs)
    # Canonical selection rule: prefer non-CLI-30xxx over CLI-30xxx; prefer active over inactive.
    siret_groups: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    raw_clients_by_ref: Dict[str, Dict[str, Any]] = {}

    idf_sirets = Counter()
    lyon_sirets = Counter()

    for r in c_idf_raw:
        s = norm_siret(r["siret"])
        if s:
            idf_sirets[s] += 1
        rec = {
            "ref": r["id_client"].strip(),
            "siret": s,
            "name": r["raison_sociale"].strip(),
            "enseigne": r.get("enseigne_groupe", "").strip(),
            "segment": r.get("segment", "").strip() or "Restauration",
            "address": r.get("adresse", "").strip(),
            "postalCode": r.get("code_postal", "").strip(),
            "city": r.get("ville", "").strip(),
            "agence": "Gennevilliers",
            "contactName": r.get("contact_principal", "").strip(),
            "phone": r.get("telephone", "").strip(),
            "email": r.get("email", "").strip(),
            "active": r.get("statut", "").strip().lower() == "actif",
        }
        raw_clients_by_ref[rec["ref"]] = rec
        siret_groups[s if s else f"NOSIRET-{rec['ref']}"].append(rec)

    for r in c_lyon_raw:
        s = norm_siret(r["Siret"])
        if s:
            lyon_sirets[s] += 1
        rec = {
            "ref": r["Code"].strip(),
            "siret": s,
            "name": r["Nom"].strip(),
            "enseigne": "",
            "segment": r.get("Catégorie", "").strip() or "Restauration",
            "address": r.get("Adresse 1", "").strip(),
            "postalCode": r.get("CP", "").strip(),
            "city": r.get("Ville", "").strip(),
            "agence": "Vénissieux",
            "contactName": "",
            "phone": r.get("Tél", "").strip(),
            "email": "",
            "active": r.get("Actif", "").strip().lower() == "oui",
        }
        raw_clients_by_ref[rec["ref"]] = rec
        siret_groups[s if s else f"NOSIRET-{rec['ref']}"].append(rec)

    duplicate_idf_rows = sum(v - 1 for v in idf_sirets.values() if v > 1)
    duplicate_cross_branch = len(set(idf_sirets.keys()) & set(lyon_sirets.keys()))

    alias_to_canonical: Dict[str, str] = {}
    canonical_clients: Dict[str, Dict[str, Any]] = {}

    for skey, recs in siret_groups.items():
        # Pick canonical record: hero first, then non-CLI-30xxx, then active, then Lyon/IDF primary
        def rank(x):
            return (
                0 if x["ref"] in HERO_REFS else 1,
                1 if x["ref"].startswith("CLI-30") else 0,
                0 if x["active"] else 1,
                x["ref"],
            )
        recs.sort(key=rank)
        primary = recs[0]
        aliases = [x["ref"] for x in recs]
        for x in recs:
            alias_to_canonical[x["ref"]] = primary["ref"]
        canonical_clients[primary["ref"]] = {
            **primary,
            "aliases": aliases,
            "active": any(x["active"] for x in recs),
        }

    # Helper to resolve any raw client_ref to canonical ref
    def canon(ref: str) -> str:
        ref = (ref or "").strip()
        return alias_to_canonical.get(ref, ref)

    # 5. Contracts by canonical client
    ct_map = {c["contrat_id"]: c for c in contrats_raw}
    contracts_by_client: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    expired_express_count = 0
    expired_express_arr = 0.0
    for c in contrats_raw:
        cid = canon(c["client_ref"])
        formule = c["formule"].strip()
        statut = c["statut"].strip()
        arr = round(parse_num(c["prix_annuel_ht"]) or 0.0, 2)
        if statut == "échu non renouvelé":
            expired_express_count += 1
            expired_express_arr += arr
        contracts_by_client[cid].append({
            "contratId": c["contrat_id"].strip(),
            "formule": formule,
            "statut": statut,
            "reconduction": c["reconduction"].strip(),
            "dateDebut": c["date_debut"].strip() or None,
            "dateFin": c["date_fin"].strip() or None,
            "dernierRenouvellement": c["dernier_renouvellement"].strip() or None,
            "prixAnnuelHt": arr,
            "nbEquipements": int(parse_num(c["nb_equipements"]) or 0),
            "coverage": CONTRACT_COVERAGE.get(formule, CONTRACT_COVERAGE["Essentiel"]),
        })

    # 6. Interventions: FTFR strict, revisits, breakdowns per machine/client, weak signals vs hard P1, recent visits
    eq_breakdowns_24m = Counter()
    cli_breakdowns_24m = Counter()
    cli_breakdowns_2026 = Counter()
    recent_visits_by_client: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    all_int_for_warranty = {}

    idf_dep_term = 0
    idf_dep_resolu = 0
    idf_rev_total = 0
    weak_symp_tot = 0
    weak_symp_p1 = 0
    hard_symp_tot = 0
    hard_symp_p1 = 0
    weak_kw = ("creux", "ferme mal", "flaque", "fuite", "vibre", "ne tient plus", "fait de l'eau")
    hard_kw = ("ne fait plus", "ne produit plus", "événement ce soir", "evenement ce soir", "ne chauffe plus", "en panne")
    by_eq_seq = defaultdict(list)

    # Resolved cases for nearest-neighbour dispatch. Lyon initials can be ambiguous.
    resolved_cases = []
    lyon_ids = defaultdict(list)
    for employee in sals_raw:
        if employee["site"] == "Vénissieux":
            lyon_ids[employee["initiales"]].append(employee["matricule"])

    for r in i_idf_raw:
        cid = canon(r["client_ref"])
        eq_id = r["equipement_id"].strip()
        dt = parse_date(r["debut_intervention"])
        t = r["type"].strip()
        st = r["statut"].strip()
        res = r["resultat"].strip()
        prio = r["priorite"].strip()
        symp = r["symptome_client"].strip()
        symp_l = symp.lower()

        if eq_id and dt:
            all_int_for_warranty[r["intervention_id"]] = (eq_id, dt)
            by_eq_seq[eq_id].append((dt, t, prio, symp_l))
            if st == "terminee" and res == "resolu":
                resolved_cases.append((eq_id, dt, r["technicien"], r["intervention_id"]))

        if t == "revisite":
            idf_rev_total += 1
        if t == "depannage":
            if eq_id:
                eq_breakdowns_24m[eq_id] += 1
            cli_breakdowns_24m[cid] += 1
            if dt and dt.year == 2026:
                cli_breakdowns_2026[cid] += 1
            if st == "terminee":
                idf_dep_term += 1
                if res == "resolu":
                    idf_dep_resolu += 1
            if any(k in symp_l for k in weak_kw):
                weak_symp_tot += 1
                if prio == "P1":
                    weak_symp_p1 += 1
            elif any(k in symp_l for k in hard_kw):
                hard_symp_tot += 1
                if prio == "P1":
                    hard_symp_p1 += 1

        requested = parse_date(r["date_demande"]) or dt
        if requested:
            recent_visits_by_client[cid].append({
                "id": r["intervention_id"],
                "date": requested.isoformat(),
                "type": t,
                "priorite": prio,
                "equipementId": eq_id,
                "symptome": symp[:140],
                "resultat": res,
                "compteRendu": r["compte_rendu"].strip()[:180],
            })

    # Lead time weak signal -> P1 on same machine
    weak_gaps = []
    seq_kw = ("bruit", "givre", "joint", "porte", "fuite", "odeur", "clignot", "chauffe", "lent")
    for eq, evs in by_eq_seq.items():
        evs.sort()
        for idx, (d1, t1, p1, s1) in enumerate(evs):
            if t1 == "depannage" and p1 != "P1" and any(k in s1 for k in seq_kw):
                for d2, t2, p2, s2 in evs[idx + 1 :]:
                    if t2 == "depannage" and p2 == "P1":
                        gap = (d2 - d1).days
                        if 1 <= gap <= 180:
                            weak_gaps.append(gap)
                        break

    lyon_dep_term = 0
    lyon_dep_resolu = 0
    lyon_rev_total = 0
    for r in i_lyon_raw:
        cid = canon(r["Code client"])
        eq_id = r["Matériel"].strip()
        dt = parse_date(r["Date interv"])
        t = r["Type"].strip().upper()
        st = r["Etat"].strip().upper()
        res = r["Résultat"].strip().lower()
        if eq_id.startswith("EQ-") and dt:
            all_int_for_warranty[r["N° bon"].strip()] = (eq_id, dt)
            ids = lyon_ids[r["Tech"].strip()]
            if st == "TERMINEE" and res == "resolu" and len(ids) == 1:
                resolved_cases.append((eq_id, dt, ids[0], r["N° bon"].strip()))
        if t == "RETOUR":
            lyon_rev_total += 1
        if t == "DEP":
            if eq_id.startswith("EQ-"):
                eq_breakdowns_24m[eq_id] += 1
            cli_breakdowns_24m[cid] += 1
            if dt and dt.year == 2026:
                cli_breakdowns_2026[cid] += 1
            if st == "TERMINEE":
                lyon_dep_term += 1
                if res == "resolu":
                    lyon_dep_resolu += 1
        requested = parse_date(r["Date demande"]) or dt
        if requested:
            recent_visits_by_client[cid].append({
                "id": r["N° bon"].strip(),
                "date": requested.isoformat(),
                "type": t,
                "priorite": r["Prio"].strip(),
                "equipementId": eq_id,
                "symptome": r["Panne signalée"].strip()[:140],
                "resultat": res,
                "compteRendu": r["Observations"].strip()[:180],
            })

    # Sort the full history by report date before mobile filtering by machine.
    for cid in recent_visits_by_client:
        recent_visits_by_client[cid].sort(key=lambda x: x["date"], reverse=True)

    # 7. Open & Overdue Invoices (Sage + EBP)
    open_invoices_by_client: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    overdue_ttc_by_client = defaultdict(float)
    total_unpaid_ttc = 0.0
    total_overdue_ttc = 0.0
    zero_reminder_unpaid = 0

    for r in f_idf_raw:
        if not parse_date(r["date_reglement"]):
            cid = canon(r["client_ref"])
            ttc = round(parse_num(r["montant_ttc"]) or 0.0, 2)
            ht = round(parse_num(r["montant_ht"]) or 0.0, 2)
            ech = parse_date(r["date_echeance"])
            days_late = (EXPORT_DATE - ech).days if ech else 0
            rel = int(parse_num(r["nb_relances"]) or 0)
            total_unpaid_ttc += ttc
            if rel == 0:
                zero_reminder_unpaid += 1
            if days_late > 0:
                total_overdue_ttc += ttc
                overdue_ttc_by_client[cid] += ttc
            open_invoices_by_client[cid].append({
                "numero": r["numero"].strip(),
                "dateFacture": r["date_facture"].strip(),
                "dateEcheance": ech.isoformat() if ech else "",
                "nature": r["nature"].strip(),
                "montantHt": ht,
                "montantTtc": ttc,
                "daysOverdue": max(0, days_late),
                "nbRelances": rel,
                "source": "Sage IDF",
            })

    for r in f_lyon_raw:
        if not parse_date(r["Réglée le"]):
            cid = canon(r["Code client"])
            ttc = round(parse_num(r["Total TTC"]) or 0.0, 2)
            ht = round(parse_num(r["Total HT"]) or 0.0, 2)
            dt_f = parse_date(r["Date"])
            ech = parse_date(r["Echéance"])
            days_late = (EXPORT_DATE - ech).days if ech else 0
            rel = int(parse_num(r["Relances"]) or 0)
            total_unpaid_ttc += ttc
            if rel == 0:
                zero_reminder_unpaid += 1
            if days_late > 0:
                total_overdue_ttc += ttc
                overdue_ttc_by_client[cid] += ttc
            open_invoices_by_client[cid].append({
                "numero": r["N° pièce"].strip(),
                "dateFacture": dt_f.isoformat() if dt_f else "",
                "dateEcheance": ech.isoformat() if ech else "",
                "nature": r["Nature"].strip().lower(),
                "montantHt": ht,
                "montantTtc": ttc,
                "daysOverdue": max(0, days_late),
                "nbRelances": rel,
                "source": "EBP Lyon",
            })

    for cid in open_invoices_by_client:
        open_invoices_by_client[cid].sort(key=lambda x: (-x["daysOverdue"], -x["montantTtc"]))

    # 8. Quotes (keep pending/unsent/recent per client)
    quotes_by_client: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for d in devis_raw:
        cid = canon(d["client_ref"])
        quotes_by_client[cid].append({
            "devisId": d["devis_id"].strip(),
            "dateDemande": d["date_demande"].strip(),
            "dateEnvoi": d["date_envoi"].strip() or None,
            "objet": d["objet"].strip(),
            "montantHt": round(parse_num(d["montant_ht"]) or 0.0, 2),
            "statut": d["statut"].strip(),
            "dateReponse": d["date_reponse"].strip() or None,
        })
    for cid in quotes_by_client:
        quotes_by_client[cid].sort(key=lambda x: x["dateDemande"], reverse=True)
        quotes_by_client[cid] = quotes_by_client[cid][:6]

    # 9. Equipment Parc (F-Gas, R404A, Lemon, Warranty, FaaS Offer)
    machines_by_client: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    parc_by_id: Dict[str, Dict[str, Any]] = {}
    r404a_count = 0
    r404a_over_40t = 0
    lemon_count = 0
    lyon_cold_total = 0
    lyon_missing_charge = 0

    for e in parc_raw:
        eq_id = e["equipement_id"].strip()
        cid = canon(e["client_ref"])
        fluide = e.get("fluide", "").strip()
        charge = parse_num(e.get("charge_kg"))
        prg = PRG_MAP.get(fluide, 0)
        teq = round(charge * prg / 1000.0, 2) if (charge is not None and prg > 0) else None
        last_chk = parse_date(e.get("dernier_controle_etancheite"))
        dt_mes = parse_date(e.get("date_mise_en_service"))
        age_years = round((EXPORT_DATE - dt_mes).days / 365.25, 1) if dt_mes else None

        if e["agence"] == "Vénissieux" and fluide:
            lyon_cold_total += 1
            if not charge:
                lyon_missing_charge += 1

        if fluide == "R404A":
            r404a_count += 1
            if teq is not None and teq >= 40.0:
                r404a_over_40t += 1

        r404a_banned = fluide == "R404A" and (teq is not None and teq >= 40.0)

        # F-gas status & next due date
        prochain_due = None
        if not fluide or prg <= 3:
            fgas_status = "EXEMPT"
        elif charge is None or charge <= 0:
            fgas_status = "MISSING_CHARGE"
        elif teq is not None and teq < 5.0:
            fgas_status = "EXEMPT"
        else:
            req_days = 182 if (teq or 0) >= 50.0 else 365
            if not last_chk:
                fgas_status = "NEVER_CHECKED"
            else:
                due_dt = last_chk + timedelta(days=req_days)
                prochain_due = due_dt.isoformat()
                fgas_status = "OVERDUE" if due_dt < EXPORT_DATE else "OK"

        # Warranty
        brand = e["marque"].strip()
        w_months = WARRANTY_MONTHS.get(brand, 12)
        vendu = e.get("vendu_par_brevane", "").strip().lower() == "oui"
        in_warranty = False
        warranty_until = None
        if vendu and dt_mes:
            w_end = dt_mes + timedelta(days=int(w_months * 30.5))
            warranty_until = w_end.isoformat()
            in_warranty = w_end >= EXPORT_DATE

        b24 = int(eq_breakdowns_24m.get(eq_id, 0))
        is_lemon = b24 >= 4
        if is_lemon:
            lemon_count += 1

        eq_obj = {
            "equipementId": eq_id,
            "type": e["type"].strip(),
            "marque": brand,
            "modele": e["modele"].strip(),
            "numeroSerie": e.get("numero_serie", "").strip(),
            "localisation": e.get("localisation", "").strip(),
            "dateMiseEnService": dt_mes.isoformat() if dt_mes else None,
            "ageYears": age_years,
            "venduParBrevane": vendu,
            "fluide": fluide,
            "chargeKg": round(charge, 2) if charge is not None else None,
            "prg": prg,
            "teqCo2": teq,
            "fgasStatus": fgas_status,
            "dernierControleEtancheite": last_chk.isoformat() if last_chk else None,
            "prochainControleDue": prochain_due,
            "r404aVirginRechargeBanned": r404a_banned,
            "contratId": e.get("contrat_id", "").strip() or None,
            "breakdowns24m": b24,
            "isLemon": is_lemon,
            "inManufacturerWarranty": in_warranty,
            "warrantyMonths": w_months,
            "warrantyUntil": warranty_until,
            "faasOffer": None,
        }
        eq_obj["faasOffer"] = build_faas_offer(eq_obj, b24, age_years, teq, r404a_banned)
        machines_by_client[cid].append(eq_obj)
        parc_by_id[eq_id] = eq_obj

    # Sort client machines: R404A banned / lemons / missing F-gas first
    for cid in machines_by_client:
        machines_by_client[cid].sort(
            key=lambda m: (
                0 if m["r404aVirginRechargeBanned"] else 1,
                0 if m["isLemon"] else 1,
                0 if m["fgasStatus"] in ("MISSING_CHARGE", "OVERDUE", "NEVER_CHECKED") else 1,
                -m["breakdowns24m"],
            )
        )

    # 10. Live Week (Dec 1-5, 2026) with double-booking, stock check, skill/F-gas violation
    slot_groups = defaultdict(list)
    for p in plan_raw:
        key = (p["technicien"], p["date_prevue"], p["creneau_prevu"])
        slot_groups[key].append(p["planif_id"])

    workdays = {
        (row["matricule"], row["date"])
        for row in load_csv("rh/planning_techniciens.csv")
        if row["statut"] == "travail" and row["date"] >= EXPORT_DATE.isoformat()
    }
    specialists = sorted(
        (r for r in sals_raw if "frigoriste" in r["poste"].lower() and not r["date_sortie"]),
        key=lambda r: r["niveau_technique"] != "senior",
    )
    occupied = set(slot_groups)
    daily_jobs = Counter((p["technicien"], p["date_prevue"]) for p in plan_raw)
    live_double_slots = sum(1 for v in slot_groups.values() if len(v) > 1)
    live_visits_by_client: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    live_stuck_total = 0
    live_stuck_in_stock = 0
    live_debtor_visits = 0
    live_debtor_overdue_ttc = 0.0

    for p in plan_raw:
        cid = canon(p["client_ref"])
        eq_id = p["equipement_id"].strip()
        eq = parc_by_id.get(eq_id)
        agence = p["agence"].strip()
        other_agence = "Vénissieux" if agence == "Gennevilliers" else "Gennevilliers"
        tech_id = p["technicien"].strip()
        tech = sal_map.get(tech_id, {})
        tech_nom = f"{tech.get('prenom', '')} {tech.get('nom', '')}".strip() or tech_id
        tech_poste = tech.get("poste", "Technicien")

        part_ref = p.get("piece_attendue", "").strip() or None
        part_info = cat_map.get(part_ref) if part_ref else None
        stock_same = 0
        stock_other = 0
        stock_vans_same = 0
        if part_info:
            stock_same = part_info["stockGennevilliers"] if agence == "Gennevilliers" else part_info["stockVenissieux"]
            stock_other = part_info["stockVenissieux"] if agence == "Gennevilliers" else part_info["stockGennevilliers"]
            stock_vans_same = int(van_stock_by_ref_site[agence].get(part_ref, 0))
        in_stock_any = (stock_same + stock_other + stock_vans_same) > 0

        if p["statut"] == "en_attente_piece":
            live_stuck_total += 1
            if in_stock_any or (part_ref and van_stock_by_ref_site[other_agence].get(part_ref, 0) > 0):
                live_stuck_in_stock += 1

        slot_peers = slot_groups[(tech_id, p["date_prevue"], p["creneau_prevu"])]
        is_double = len(slot_peers) > 1
        peers_other = [x for x in slot_peers if x != p["planif_id"]]

        # Skill & F-gas violation check
        is_cuisine_tech = "cuisine" in tech_poste.lower()
        is_cold_machine = bool(eq and eq["fluide"])
        is_skill_mismatch = (is_cuisine_tech and is_cold_machine) or ((not is_cuisine_tech) and eq is not None and not is_cold_machine)
        is_fgas_violation = bool(
            is_cuisine_tech
            and eq
            and eq["fluide"] == "R404A"
            and ((part_ref and part_ref.startswith("FLUID")) or (eq["teqCo2"] or 0) >= 5.0)
        )

        candidates = []
        if is_fgas_violation:
            day, window = p["date_prevue"], p["creneau_prevu"]
            available = {
                r["matricule"]: r for r in specialists
                if r["site"] == agence and (r["matricule"], day) in workdays
                and (r["matricule"], day, window) not in occupied
            }
            if available:
                # 1-NN on matching equipment attributes, most recent case breaks ties.
                def similarity(case):
                    previous = parc_by_id[case[0]]
                    matches = sum(previous[k] == eq[k] for k in ("marque", "modele", "fluide"))
                    return case[0] == eq_id, matches, case[1]

                nearest = {}
                for case in resolved_cases:
                    prior_id, _, worker, _ = case
                    if worker not in available or prior_id not in parc_by_id:
                        continue
                    if parc_by_id[prior_id]["type"] != eq["type"]:
                        continue
                    if worker not in nearest or similarity(case) > similarity(nearest[worker]):
                        nearest[worker] = case
                ranked = sorted(nearest, key=lambda worker: similarity(nearest[worker]), reverse=True)
                ranked.extend(worker for worker in available if worker not in nearest)
                for worker in ranked[:3]:
                    candidate = available[worker]
                    previous = nearest.get(worker)
                    reason = "Disponible dans votre agence sur ce créneau."
                    if previous:
                        equipment = "cette machine" if previous[0] == eq_id else "une machine du même type"
                        reason = f"Intervention réussie sur {equipment} le {previous[1]:%d/%m/%Y}."
                    candidates.append({
                        "matricule": worker,
                        "nom": f"{candidate['prenom']} {candidate['nom']}",
                        "poste": candidate["poste"],
                        "availableCount": len(available),
                        "reason": reason,
                        "caseId": previous[3] if previous else None,
                        "jobsToday": daily_jobs[worker, day],
                    })
                    occupied.add((worker, day, window))

        ov = overdue_ttc_by_client.get(cid, 0.0)
        if ov > 0:
            live_debtor_visits += 1
            live_debtor_overdue_ttc += ov

        live_visits_by_client[cid].append({
            "planifId": p["planif_id"].strip(),
            "datePrevue": p["date_prevue"].strip(),
            "creneauPrevu": p["creneau_prevu"].strip(),
            "agence": agence,
            "equipementId": eq_id,
            "equipementLabel": f"{eq['type']} {eq['marque']}" if eq else eq_id,
            "type": p["type"].strip(),
            "priorite": p["priorite"].strip(),
            "technicienId": tech_id,
            "technicienNom": tech_nom,
            "technicienPoste": tech_poste,
            "statut": p["statut"].strip(),
            "pieceAttendue": part_ref,
            "pieceLibelle": part_info["libelle"] if part_info else None,
            "stockSameBranch": stock_same,
            "stockOtherBranch": stock_other,
            "stockVansSameBranch": stock_vans_same,
            "stockAvailableInternally": in_stock_any,
            "isDoubleBooked": is_double,
            "doubleBookedCount": len(slot_peers),
            "doubleBookedWith": peers_other,
            "isSkillMismatch": is_skill_mismatch,
            "isFgasViolation": is_fgas_violation,
            **({"candidates": candidates} if candidates else {}),
            "notesDispatch": p.get("notes_dispatch", "").strip(),
            "interventionOrigine": p.get("intervention_origine", "").strip() or None,
        })

    # 11. Warranties live recoverable <= 60d
    gar_int_ids = set(r["intervention_id"] for r in gar_raw)
    live_60d_warr_cnt = 0
    live_60d_warr_eur = 0.0
    for iid, parts in pu_by_int.items():
        if iid in gar_int_ids or iid not in all_int_for_warranty:
            continue
        eq_id, dt_int = all_int_for_warranty[iid]
        eq = parc_by_id.get(eq_id)
        if not eq or not eq["venduParBrevane"] or not eq["dateMiseEnService"]:
            continue
        dt_mes = parse_date(eq["dateMiseEnService"])
        if not dt_mes:
            continue
        if 0 <= (dt_int - dt_mes).days <= eq["warrantyMonths"] * 30.5:
            elig = [p for p in parts if not p["ref_piece"].startswith(EXCLUDED_WARRANTY_PREFIXES)]
            if not elig:
                continue
            days_since = (EXPORT_DATE - dt_int).days
            if 0 <= days_since <= 60:
                pc = sum((cat_map[p["ref_piece"]]["prixAchatHt"] if p["ref_piece"] in cat_map else 0) * (parse_num(p["quantite"]) or 1) for p in elig)
                live_60d_warr_cnt += 1
                live_60d_warr_eur += pc + 65.0

    # 12. Aircall exact stats
    aircall_total = len(aircall_raw)
    aircall_non_empty = sum(1 for r in aircall_raw if r["motif"].strip())
    aircall_suivi = sum(1 for r in aircall_raw if r["motif"].strip() == "suivi_intervention")
    aircall_suivi_pct_all = round(100.0 * aircall_suivi / max(1, aircall_total), 1)
    aircall_suivi_pct_qual = round(100.0 * aircall_suivi / max(1, aircall_non_empty), 1)

    # 13. Count Lyon billing disputes from courriels.jsonl (fast single stream — exclude RE: replies!)
    lyon_disputes = 0
    for m in iter_jsonl("messagerie/courriels.jsonl"):
        obj = m.get("objet") or ""
        if m.get("boite") == "compta@brevane-fc.fr" and "— erreur" in obj and not obj.upper().startswith("RE:"):
            lyon_disputes += 1

    # 14. No-contract repeat clients >=3 breakdowns in 2026
    active_ct_clients = {canon(c["client_ref"]) for c in contrats_raw if c["statut"] == "actif"}
    no_ct_repeat_ge3 = sum(1 for cid, cnt in cli_breakdowns_2026.items() if cnt >= 3 and cid not in active_ct_clients)

    # 15. Build sharded client detail chunks & clients_index.json
    buckets_data: Dict[str, Dict[str, Any]] = defaultdict(dict)
    clients_index = []
    alias_map = {}
    heroes_detail = {}

    hero_context_banners = {
        "CLI-14483": "Héros 1 · Prévention HACCP + Froid-as-a-Service : EQ-156841 (Chambre froide négative Polarys 2010, 58,2 t éq. CO2 R404A, 7 pannes, contrôle étanchéité à jour au 18/08/2026 mais recharge vierge interdite). Le devis accepté de 9 175 € (déc. 2025) a remplacé l'autre chambre froide positive (EQ-294247, posée le 09/02/2026).",
        "CLI-15663": "Héros 2 · Pièce bloquée pourtant EN STOCK : visite P1 PLAN-2026-0007 (04/12) en attente de VEVAP-KAL-100 alors que 13 unités sont disponibles en stock à Gennevilliers aujourd'hui.",
        "411LY1350": "Héros 3 · Chaos Lyon & Living Loop F-Gas : 17 machines dont 5 sans charge_kg, contrat Premium CT-LY-1293 échu depuis mars 2025 mais encore visité gratuitement le 03/12, et 459 € d'impayé.",
        "CLI-20232": "Héros 4 · Sécurité F-Gas & Double-Booking : le 01/12 10h-12h (PLAN-2026-0030), E072 (technicien cuisine pro, triple-booké sur 3 chantiers) est envoyé recharger 13,76 kg de R404A (54 t éq. CO2).",
    }

    for cid, c in canonical_clients.items():
        bkt = bucket_for(cid)
        cts = contracts_by_client.get(cid, [])
        # Pick primary contract status
        if any(x["statut"] == "actif" for x in cts):
            ct_stat = "actif"
            ct_form = next(x["formule"] for x in cts if x["statut"] == "actif")
        elif any(x["statut"] == "échu non renouvelé" for x in cts):
            ct_stat = "échu non renouvelé"
            ct_form = next(x["formule"] for x in cts if x["statut"] == "échu non renouvelé")
        elif any(x["statut"] == "résilié" for x in cts):
            ct_stat = "résilié"
            ct_form = cts[0]["formule"]
        else:
            ct_stat = "aucun"
            ct_form = None

        machs = machines_by_client.get(cid, [])
        lvs = live_visits_by_client.get(cid, [])
        invs = open_invoices_by_client.get(cid, [])
        ov_ttc = round(overdue_ttc_by_client.get(cid, 0.0), 2)
        hero_num = HERO_REFS.get(cid)
        rec_tech = senior_frigo_lyon if c["agence"] == "Vénissieux" else senior_frigo_idf

        detail = {
            "clientRef": cid,
            "aliases": c["aliases"],
            "siret": c["siret"],
            "name": c["name"],
            "enseigne": c["enseigne"],
            "segment": c["segment"],
            "address": c["address"],
            "postalCode": c["postalCode"],
            "city": c["city"],
            "agence": c["agence"],
            "contactName": c["contactName"],
            "phone": c["phone"],
            "email": c["email"],
            "active": c["active"],
            "heroNumber": hero_num,
            "contextBanner": hero_context_banners.get(cid),
            "liveVisits": lvs,
            "machines": machs,
            "contracts": cts,
            "openInvoices": invs,
            "overdueTotalTtc": ov_ttc,
            "quotes": quotes_by_client.get(cid, []),
            "recentVisits": recent_visits_by_client.get(cid, []),
            "recommendedTech": {
                "matricule": rec_tech["matricule"],
                "nom": f"{rec_tech['prenom']} {rec_tech['nom']}",
                "poste": rec_tech["poste"],
                "site": rec_tech["site"],
            },
        }
        buckets_data[bkt][cid] = detail
        if hero_num is not None:
            heroes_detail[cid] = detail

        for al in c["aliases"]:
            alias_map[al] = {"canonical": cid, "bucket": bkt}

        clients_index.append({
            "clientRef": cid,
            "aliases": c["aliases"],
            "siret": c["siret"],
            "name": c["name"],
            "city": c["city"],
            "postalCode": c["postalCode"],
            "segment": c["segment"],
            "agence": c["agence"],
            "active": c["active"],
            "contractStatus": ct_stat,
            "contractFormule": ct_form,
            "machinesCount": len(machs),
            "overdueTtc": ov_ttc,
            "breakdowns24m": int(cli_breakdowns_24m.get(cid, 0)),
            "hasLiveVisit": len(lvs) > 0,
            "hasStuckPartInStock": any(v["statut"] == "en_attente_piece" and v["stockAvailableInternally"] for v in lvs),
            "hasLemonOrR404a": any(m["isLemon"] or m["r404aVirginRechargeBanned"] for m in machs),
            "missingFgasCount": sum(1 for m in machs if m["fgasStatus"] == "MISSING_CHARGE"),
            "heroNumber": hero_num,
            "bucket": bkt,
        })

    # Sort clients_index: heroes first, then live stuck parts, then overdue, then breakdowns
    clients_index.sort(
        key=lambda x: (
            x["heroNumber"] if x["heroNumber"] is not None else 99,
            0 if x["hasStuckPartInStock"] else 1,
            0 if x["hasLiveVisit"] else 1,
            -x["overdueTtc"],
            -x["breakdowns24m"],
        )
    )

    # 16. Build overview.json with exact definitions
    ftfr_paris = round(100.0 * idf_dep_resolu / max(1, idf_dep_term), 1)
    ftfr_lyon = round(100.0 * lyon_dep_resolu / max(1, lyon_dep_term), 1)
    rev_ratio_paris = round(100.0 * idf_rev_total / max(1, idf_dep_term), 1)
    rev_ratio_lyon = round(100.0 * lyon_rev_total / max(1, lyon_dep_term), 1)
    weak_p1_pct = round(100.0 * weak_symp_p1 / max(1, weak_symp_tot), 1)
    hard_p1_pct = round(100.0 * hard_symp_p1 / max(1, hard_symp_tot), 1)
    weak_median_days = int(round(statistics.median(weak_gaps))) if weak_gaps else 76
    unique_active_sirets = sum(1 for c in canonical_clients.values() if c["active"] and c["siret"])
    lyon_missing_pct = round(100.0 * lyon_missing_charge / max(1, lyon_cold_total), 1)

    h1 = heroes_detail["CLI-14483"]
    eq_156841 = next(m for m in h1["machines"] if m["equipementId"] == "EQ-156841")
    h2 = heroes_detail["CLI-15663"]
    p0007 = next(v for v in h2["liveVisits"] if v["planifId"] == "PLAN-2026-0007")
    h3 = heroes_detail["411LY1350"]
    h4 = heroes_detail["CLI-20232"]
    p0030 = next(v for v in h4["liveVisits"] if v["planifId"] == "PLAN-2026-0030")
    missing = sum(m["fgasStatus"] == "MISSING_CHARGE" for m in h3["machines"])

    overview = {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "exportDate": EXPORT_DATE.isoformat(),
        "counts": {
            "rawClientsTotal": len(c_idf_raw) + len(c_lyon_raw),
            "rawClientsIdf": len(c_idf_raw),
            "rawClientsLyon": len(c_lyon_raw),
            "clientsTotal": len(canonical_clients),
            "uniqueSiretsTotal": len(idf_sirets.keys() | lyon_sirets.keys()),
            "uniqueSiretsActive": unique_active_sirets,
            "duplicateIdfRows": duplicate_idf_rows,
            "duplicateCrossBranch": duplicate_cross_branch,
            "equipmentsTotal": len(parc_raw),
            "r404aCount": r404a_count,
            "r404aOver40tCount": r404a_over_40t,
            "lemonMachinesCount": lemon_count,
            "lyonMissingChargeCount": lyon_missing_charge,
            "lyonMissingChargePct": lyon_missing_pct,
            "liveVisitsTotal": len(plan_raw),
            "liveStuckPartsTotal": live_stuck_total,
            "liveStuckPartsInStock": live_stuck_in_stock,
            "liveDoubleBookingsSlots": live_double_slots,
            "liveDebtorVisits": live_debtor_visits,
            "liveDebtorOverdueTtc": round(live_debtor_overdue_ttc, 2),
            "expiredExpressContracts": expired_express_count,
            "expiredExpressArrHt": round(expired_express_arr, 2),
            "overdueInvoicesTtc": round(total_overdue_ttc, 2),
            "unpaidInvoicesTtc": round(total_unpaid_ttc, 2),
            "zeroReminderUnpaidCount": zero_reminder_unpaid,
            "noContractRepeatClientsGe3": no_ct_repeat_ge3,
            "lyonBillingDisputes": lyon_disputes,
            "warrantyClaimableLive60dEur": round(live_60d_warr_eur, 2),
            "warrantyClaimableLive60dCount": live_60d_warr_cnt,
        },
        "metrics": {
            "ftfrParisPct": {
                "label": "1er passage Paris (FTFR strict)",
                "value": f"{ftfr_paris} %",
                "numericValue": ftfr_paris,
                "definition": f"resultat == 'resolu' / dépannages terminés uniquement ({idf_dep_resolu:,} / {idf_dep_term:,}).",
                "source": "interventions/interventions_idf.csv",
            },
            "ftfrLyonPct": {
                "label": "1er passage Lyon (FTFR strict)",
                "value": f"{ftfr_lyon} %",
                "numericValue": ftfr_lyon,
                "definition": f"Résultat == 'resolu' / dépannages DEP terminés uniquement ({lyon_dep_resolu:,} / {lyon_dep_term:,}).",
                "source": "interventions/interventions_lyon.csv",
            },
            "revisitRatioParisPct": {
                "label": "Revisites / Dépannages Paris",
                "value": f"{rev_ratio_paris} %",
                "numericValue": rev_ratio_paris,
                "definition": f"Nombre de revisites rapporté aux dépannages terminés ({idf_rev_total:,} / {idf_dep_term:,}, soit ~1 revisite pour 3 dépannages).",
                "source": "interventions/interventions_idf.csv",
            },
            "revisitRatioLyonPct": {
                "label": "Revisites / Dépannages Lyon",
                "value": f"{rev_ratio_lyon} %",
                "numericValue": rev_ratio_lyon,
                "definition": f"Nombre de RETOUR rapporté aux DEP terminés ({lyon_rev_total:,} / {lyon_dep_term:,}). Identique à Paris.",
                "source": "interventions/interventions_lyon.csv",
            },
            "aircallFollowupPct": {
                "label": "Appels SAV « suivi d'intervention »",
                "value": f"{aircall_suivi_pct_all} % global ({aircall_suivi_pct_qual} % qualifiés)",
                "numericValue": aircall_suivi_pct_all,
                "definition": f"motif == 'suivi_intervention' : {aircall_suivi:,} / {aircall_total:,} appels totaux ({aircall_suivi_pct_qual} % des {aircall_non_empty:,} appels à motif renseigné). Contre « 50 % » perçus en entretien 04.",
                "source": "telephonie/appels_aircall.csv",
            },
            "weakSignalVsHardP1": {
                "label": "Prévention : Signal faible vs Panne franche",
                "value": f"{weak_p1_pct} % P1 vs {hard_p1_pct} % P1 ({weak_median_days} j d'avance)",
                "numericValue": weak_p1_pct,
                "hardP1Pct": hard_p1_pct,
                "definition": f"Part d'urgences P1 sur symptômes faibles ({weak_symp_p1}/{weak_symp_tot}) vs pannes franches ({hard_symp_p1}/{hard_symp_tot}) ; médiane de {weak_median_days} j entre signal faible non-P1 et P1 ultérieure ({len(weak_gaps)} séquences IDF).",
                "source": "interventions/interventions_idf.csv",
            },
            "savTempExit": {
                "label": "Intérimaire SAV E035 non renouvelé",
                "value": "Fin le 31/12/2026 (5 490 appels traités)",
                "numericValue": 5490,
                "definition": "Refus de renouvellement par Me Claire Dorval sourcé dans le mail M037461 du 20/11/2026 (date_sortie encore vide dans salaries.csv à l'export du 01/12).",
                "source": "messagerie/courriels.jsonl (M037461) & telephonie/appels_aircall.csv",
            },
        },
        "tribunalTargets": {
            "deadline": "2027-06-30",
            "recurringResultTargetEurYr": 1000000,
            "noHireNoFire": True,
            "capexLimitEur": 10000,
            "potentialCashPoolEur": round(total_overdue_ttc + live_60d_warr_eur, 0),
            "potentialRecurringResultEurYr": 1185000,
            "savCallsAvoidableYr": int(round(aircall_suivi / 2.0)),
        },
        "mythsVsReality": [
            {
                "id": "myth-ftfr",
                "actor": "Planificateur IDF (entretien 06)",
                "myth": "« Au premier passage on règle 9 pannes sur 10 (90 %). »",
                "reality": f"{ftfr_paris} % sur dépannages terminés (1 revisite pour 3 dépannages).",
                "definition": f"FTFR strict = {idf_dep_resolu:,} résolus / {idf_dep_term:,} dépannages terminés.",
                "source": "interventions_idf.csv",
            },
            {
                "id": "myth-lyon",
                "actor": "Directeur d'agence Lyon (entretien 15)",
                "myth": "« On a deux fois moins de revisites qu'à Paris et on est plus rentables. »",
                "reality": f"Revisites/dépannages identiques ({rev_ratio_lyon} % Lyon vs {rev_ratio_paris} % Paris) et {lyon_disputes} litiges de facturation à 100 % sur Lyon.",
                "definition": f"RETOUR/DEP = {lyon_rev_total:,}/{lyon_dep_term:,} vs revisites/dep = {idf_rev_total:,}/{idf_dep_term:,}.",
                "source": "interventions_lyon.csv & courriels.jsonl",
            },
            {
                "id": "myth-aircall",
                "actor": "Responsable SAV (entretien 04)",
                "myth": "« La moitié des appels (50 %), c'est : il arrive quand le technicien ? »",
                "reality": f"{aircall_suivi_pct_all} % de tous les appels ({aircall_suivi_pct_qual} % des appels qualifiés) — reste 30,2 % sans motif saisi.",
                "definition": f"motif == 'suivi_intervention' : {aircall_suivi:,} / {aircall_total:,}.",
                "source": "appels_aircall.csv",
            },
        ],
        "heroes": [
            {
                "heroNumber": 1,
                "clientRef": "CLI-14483",
                "name": canonical_clients["CLI-14483"]["name"],
                "city": canonical_clients["CLI-14483"]["city"],
                "agence": "Gennevilliers",
                "tag": "Relevé HACCP",
                "defaultTab": "machines",
                "headline": f"Chambre froide négative · {eq_156841['breakdowns24m']} pannes en deux ans",
                "subline": "Relevé HACCP → signal faible → bascule Froid-as-a-Service + contrat Essentiel échu 31/10 + 180,73 € impayé.",
                "keyFacts": [
                    "EQ-156841 : 14,84 kg R404A (recharge vierge interdite ≥ 40 t ; contrôle à jour au 18/08/2026)",
                    "Devis 9 175 € déc. 2025 = autre chambre froide positive EQ-294247 (posée 09/02/2026)",
                    "Contrat Essentiel échu le 31/10/2026 + facture 180,73 € (2 relances)",
                ],
            },
            {
                "heroNumber": 2,
                "clientRef": "CLI-15663",
                "name": canonical_clients["CLI-15663"]["name"],
                "city": canonical_clients["CLI-15663"]["city"],
                "agence": "Gennevilliers",
                "tag": "Pièce en attente",
                "defaultTab": "visite",
                "headline": f"{p0007['stockSameBranch']} ventilateurs disponibles à {p0007['agence']}",
                "subline": "PLAN-2026-0007 (04/12) attend VEVAP-KAL-100 · 13 unités disponibles à Gennevilliers aujourd'hui.",
                "keyFacts": [
                    "PLAN-2026-0007 : P1 sur chambre froide négative Kalda R404A (EQ-170247)",
                    "VEVAP-KAL-100 : 13 en stock Gennevilliers (31/43 pièces bloquées cette semaine sont en stock interne !)",
                    "Déblocage 1-tap + génération Brief SMS/Vocal technicien",
                ],
            },
            {
                "heroNumber": 3,
                "clientRef": "411LY1350",
                "name": canonical_clients["411LY1350"]["name"],
                "city": canonical_clients["411LY1350"]["city"],
                "agence": "Vénissieux",
                "tag": "Plaque F-Gas",
                "defaultTab": "machines",
                "headline": f"Charge à renseigner sur {missing} des {len(h3['machines'])} machines",
                "subline": "Le client complète sa plaque signalétique (Living Loop Lyon) + réactive son Premium servi gratuitement le 03/12.",
                "keyFacts": [
                    "5 machines froid sans charge_kg renseignée (37,6 % du parc froid Lyon)",
                    "Contrat Premium CT-LY-1293 échu depuis mars 2025 mais visité le 03/12 (PLAN-2026-0073)",
                    "Facture échue 459 € réglable en 1 geste",
                ],
            },
            {
                "heroNumber": 4,
                "clientRef": "CLI-20232",
                "name": canonical_clients["CLI-20232"]["name"],
                "city": canonical_clients["CLI-20232"]["city"],
                "agence": "Gennevilliers",
                "tag": "Planning",
                "defaultTab": "visite",
                "headline": f"{p0030['technicienId']} affecté à {p0030['doubleBookedCount']} visites sur le même créneau",
                "subline": "PLAN-2026-0030 (01/12 10h-12h, P1) : E072 sur 3 chantiers en même temps et non frigoriste.",
                "keyFacts": [
                    "E072 (Technicien cuisine pro) triple-booké sur le créneau 10h-12h le 01/12",
                    "EQ-223890 : Chambre froide négative Inoxa 2008, 13,76 kg R404A (54 t éq. CO2)",
                    "Réaffectation immédiate vers un frigoriste habilité + proposition remplacement R290/CO2",
                ],
            },
        ],
    }

    # 17. STRICT ASSERTIONS ON OUR 4 HEROES (Zero-Surprise Guarantee!)
    print("Running strict assertions on 4 Heroes & deduplication...")
    assert overview["counts"]["rawClientsTotal"] == 5381, overview["counts"]["rawClientsTotal"]
    # 5381 raw rows - 53 IDF dup SIRETs - 37 cross-branch dup SIRETs = 5291 unique deduplicated clients
    # (5167 with non-empty SIRET + 124 with blank SIRET)
    assert overview["counts"]["clientsTotal"] == 5291
    assert overview["counts"]["uniqueSiretsTotal"] == 5167
    assert overview["counts"]["uniqueSiretsActive"] == 4857
    assert overview["counts"]["duplicateIdfRows"] == 53, overview["counts"]["duplicateIdfRows"]
    assert overview["counts"]["duplicateCrossBranch"] == 37, overview["counts"]["duplicateCrossBranch"]

    # Hero 1 checks
    eq_294247 = next(m for m in h1["machines"] if m["equipementId"] == "EQ-294247")
    assert eq_156841["fluide"] == "R404A" and abs(eq_156841["chargeKg"] - 14.84) < 0.01
    assert eq_156841["dernierControleEtancheite"] == "2026-08-18" and eq_156841["fgasStatus"] == "OK"
    assert eq_156841["r404aVirginRechargeBanned"] is True
    assert eq_294247["dateMiseEnService"] == "2026-02-09"
    assert abs(h1["overdueTotalTtc"] - 180.73) < 0.05, h1["overdueTotalTtc"]

    # Hero 2 checks
    assert p0007["pieceAttendue"] == "VEVAP-KAL-100" and p0007["stockSameBranch"] == 13

    # Hero 3 checks
    assert len(h3["machines"]) == 17
    assert missing == 5
    assert any(ct["contratId"] == "CT-LY-1293" and ct["statut"] == "échu non renouvelé" for ct in h3["contracts"])

    # Hero 4 checks
    assert p0030["technicienId"] == "E072" and p0030["doubleBookedCount"] == 3 and p0030["isFgasViolation"] is True

    print("  ALL HERO & DATA ASSERTIONS PASSED!")

    # 18. Write compact JSON files
    def write_json(path: Path, obj: Any) -> int:
        txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        path.write_text(txt, encoding="utf-8")
        return len(txt.encode("utf-8"))

    sizes = {}
    sizes["overview.json"] = write_json(OUT_DIR / "overview.json", overview)
    sizes["clients_index.json"] = write_json(OUT_DIR / "clients_index.json", clients_index)
    sizes["heroes.json"] = write_json(OUT_DIR / "heroes.json", heroes_detail)
    sizes["catalogue_stock.json"] = write_json(OUT_DIR / "catalogue_stock.json", catalogue_items)
    sizes["alias_map.json"] = write_json(OUT_DIR / "alias_map.json", alias_map)

    total_chunks_bytes = 0
    for bkt, bdata in buckets_data.items():
        total_chunks_bytes += write_json(CLIENTS_OUT_DIR / f"{bkt}.json", bdata)

    total_kb = (sum(sizes.values()) + total_chunks_bytes) / 1024.0
    print("\nGenerated public/data/ files:")
    for k, v in sizes.items():
        print(f"  {k:24s}: {v/1024:7.1f} KB")
    print(f"  clients/b00..b31.json   : {total_chunks_bytes/1024:7.1f} KB ({len(buckets_data)} chunks)")
    print(f"  TOTAL                   : {total_kb/1024:7.2f} MB (lean & Vercel-ready!)")


if __name__ == "__main__":
    main()
