# 03 · Audit Data Vérifié & Définitions Exactes (Source de Vérité ETL)

*Export de référence : **`2026-12-01`** (`2024-12-01` → `2026-11-30` + semaine live `2026-12-01` → `2026-12-05`). Chaque chiffre ci-dessous a été vérifié par scripts Python sur les 48 Mo de `data/` et doit être recalculé dynamiquement dans `scripts/etl_build_data.py`.*

---

## 1. Contexte Existentiel & Contraintes Judiciaires
- **Sauvegarde judiciaire** ouverte le **14 octobre 2026** (`procedure_sauvegarde_2026-10.md`, `M037459`) suite à la coupure du découvert de **800 k€** (30 sept. 2026) et à l'emprunt rachat Lyon (**3,2 M€** en avril 2023, **2,1 M€** restant dû).
- **P&L (`comptes_simplifies_2024-2026.md`)** : CA `12,21 M€` (2024) → `13,08 M€` (2025) → `14,15 M€` (2026 prév.) | EBE `+120 k€` → `+50 k€` → **`−50 k€`** | Résultat net `−180 k€` → `−410 k€` → **`−660 k€`**. Trésorerie : `310 k€` au `30/11/2026` (gel des dettes pré-14/10).
- **Mandat Me Claire Dorval (`M037460`–`M037462`)** :
  - Plan de sauvegarde devant le tribunal avant le **30 juin 2027** prouvant **`+1 M€/an` de résultat** + **cash dès S1 2027** (sinon redressement judiciaire).
  - **0 embauche, 0 remplacement, 0 licenciement, 0 capex > 10 k€**.
  - **Départ acté de l'intérimaire SAV `E035` au `31/12/2026`** : refus de renouvellement par Me Dorval sourcé dans le mail **`M037461` du `20/11/2026`** (`5 490` appels traités ; `date_sortie` encore vide dans `salaries.csv` à la date d'export).

---

## 2. Définitions Exactes de Tous les Chiffres (À Citer Tels Quels)

| Indicateur | Chiffre exact | Définition mathématique exacte & source |
|---|---:|---|
| **Base clients dédoublonnée** | **`5 167` SIRET uniques** (`4 857` actifs) | `4 152` lignes `clients_idf_sellsy.csv` + `1 229` `clients_lyon_ebp.csv` = `5 381` lignes brutes (`5 061` actives), après dédoublonnage SIRET (`53` doublons internes IDF + `37` inter-agences Paris/Lyon, préfixe `CLI-30xxx`). |
| **FTFR strict (1er passage)** | **`68,9 %` Paris** · **`68,0 %` Lyon** | `resultat == resolu` / **dépannages terminés uniquement** (`16 674 / 24 191` IDF ; `5 161 / 7 586` Lyon). Contredit les « 90 % » du planificateur IDF (`06`). |
| **Ratio revisites / dépannages** | **`35,1 %` Paris** · **`35,7 %` Lyon** | `revisites / dépannages terminés` (`8 479 / 24 191` IDF ; `2 710 / 7 586` Lyon, soit ~1 revisite pour 3 dépannages). *(Sur toutes visites confondues : `20,5 %` vs `20,9 %`.)* Contredit « 2x moins de revisites à Lyon » (`15`). |
| **Preuve Prévention (Signaux faibles vs Panne franche)** | **`0–2,6 %` P1** vs **`56–67 %` P1** · **Médiane `76 j`** | Dans `interventions_idf.csv` : symptômes faibles (*glaçons creux, porte ferme mal, flaque d'eau, fuite, vibration*) = `0–2,6 %` P1 et jusqu'à `82,7 %` résolus au 1er passage ; pannes franches (*ne fait plus de glace, événement ce soir, ne chauffe plus*) = `56–67 %` P1 et `46,5–58 %` résolus. Médiane de `76 j` entre un signal faible non-P1 et une P1 ultérieure sur la même machine (`472` séquences IDF). |
| **Appels SAV de suivi** | **`18,8 %` global** (`27,0 %` qualifiés) | `motif == suivi_intervention` dans `appels_aircall.csv` : `17 527 / 93 113` total (`27,0 %` des `64 961` appels avec motif renseigné ; `35,1 %` des `31 681` appels avec note libre). Contre « 50 % » déclarés en entretien `04`. Total manqués : `14,8 %` (`19,3 %` en été, `+53 %` de volume été, `65,7 %` de rappels le jour même). |
| **Créances & Impayés** | **`3,44 M€ TTC`** dont **`1,94 M€ TTC` échus** | Somme `date_reglement` vide sur `factures_idf_sage.csv` + `factures_lyon_ebp.csv` (`2 411` factures impayées à `0` relance). DSO payé médian : `36 j` IDF / `37 j` Lyon (`69 j` chaînes vs `33 j` indépendants). **C'est du CASH, pas du résultat annuel.** |
| **Contrats express échus** | **`223` contrats (`306 260 € HT/an`)** | `statut == échu non renouvelé` dans `contrats_maintenance.csv` (`100 %` en `reconduction: expresse`, post-2023). `0` mail envoyé par `contrats@` en nov. 2026 (`10` échéances déc., `85` T1 2027). `992` visites gratuites sur contrats échus/résiliés en IDF (`~237 k€ HT`). |
| **Litiges facturation** | **`421` litiges : `100 %` Lyon, `0 %` Paris** | Emails `Facture <ID> — erreur` dans `compta@` (`LY-F...`), `51,8 %` sans réponse, délai médian `8,2 j`. Cause directe : opacité des contrats dans EBP. |
| **F-Gas & Parc R404A** | **`8 781` R404A** · **`1 117` >= 40 t** · **`37,6 %` Lyon vides** | `parc_equipements.csv` (`28 580` machines) : `5 424` >= `5 t éq. CO2` (`3 858` non conformes dont `302` sous contrat actif), `4 112` machines hors contrat soumises (`~589 k€ HT/an` potentiels), `1 854 / 4 937` (`37,6 %`) machines froid Lyon sans `charge_kg`. `1 051` machines « citrons » (`>= 4` pannes en 24m). |
| **Kit camion 2019 & Stock** | **`8 / 30`** top pièces · **`90,5 %`** revisites hors kit | Sur le Top 30 des pièces utilisées (`pieces_utilisees.csv`), seules `8` sont dans le kit 2019 (`REGUL-*`, `ELECV-*` absents). `131 k€` en camions vs `63 k€` Gennevilliers et `3 k€` Vénissieux. |
| **Garanties constructeurs** | **`133 / 191` non réclamées (`29 304 €`)** | Règles `12m/24m`, vendu par Brévane, hors consommables, `+65 €` MO, délai `60 j`. Identifiants Inoxa perdus (Martine, 2024). **`18` dossiers (`4 722 €`) encore récupérables `<= 60 j` au `01/12/2026`** (2 expirent le 01/12). |
| **Vivier hors contrat & Devis** | **`1 862` clients `>= 3` pannes** · **`24,6 M€` sans réponse** | `1 862` clients hors contrat ont subi `>= 3` pannes en 2026 (`863` `>= 5`). Conversion `devis.csv` chute de `42,2 %` (`0–2 j`) à `24,0 %` (`> 20 j`) ; `112` devis chauds (`1,22 M€ HT`). |
| **Paris vs Lyon (CA)** | **IDF `+9,0 %`** vs **Lyon `−19,9 %`** | CA HT 2025 → 2026 (11m) : IDF `9,76 M€ → 10,64 M€` (`222 k€/tech`) vs Lyon `3,37 M€ → 2,70 M€` (`135 k€/tech`). `68,7 %` des dépannages Lyon de nov. 2026 pas encore facturés (falaise comptable des **6 semaines**). |

---

## 3. Semaine Live (`2026-12-01` → `2026-12-05` — 190 Interventions Actives)
- **`31 / 43` (`72,1 %`) des `en_attente_piece` ont la pièce DISPONIBLE EN STOCK CHEZ BRÉVANE AUJOURD'HUI** (`15` dans le propre magasin de l'agence, `8` dans un camion de la même agence, `7` dans l'autre agence, `1` camion autre agence).
- **`20` double/triple-bookings (`42 / 190 = 22,1 %`)**, dont **`E072` triple-booké** le `01/12` `10h–12h` et envoyé sur une recharge R404A (`PLAN-2026-0030`) alors qu'il est technicien cuisine pro (`84 / 190 = 44,2 %` d'inadéquation spécialité).
- **`35 / 190` visites** programmées chez des clients ayant des factures échues (`55 103 € TTC`).
- **`12 / 190` visites** sur contrats échus/résiliés ; **`14 / 21`** astreintes samedi (`+50 %` MO) sur des revisites `en_attente_piece`.
