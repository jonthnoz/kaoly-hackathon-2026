# Froid-Pass · Brévane 2.0

> **Le client devient le capteur.** Un relevé de température de 10 secondes, via un QR code collé sur chaque frigo, remplace la feuille HACCP papier que le restaurateur doit déjà remplir — et donne à Brévane les signaux faibles pour réparer avant la panne, sans embaucher.

| | |
|---|---|
| **Équipe** | Froid-Pass |
| **Membres** | [jonthnoz](https://github.com/jonthnoz) (données, API, déploiement) · [aymane28](https://github.com/aymane28) (application mobile, vue équipe, scène) |
| **Application en ligne** | **https://kaoly-hackathon-2026.vercel.app/** · [équipe](https://kaoly-hackathon-2026.vercel.app/equipe) · [suivi techniciens](https://kaoly-hackathon-2026.vercel.app/equipe/techniciens) · [espace client](https://kaoly-hackathon-2026.vercel.app/client) · [espace technicien](https://kaoly-hackathon-2026.vercel.app/technicien) · [mode scène](https://kaoly-hackathon-2026.vercel.app/stage) |
| **Vidéo de démo** | **TODO — lien vidéo** |
| **Schéma IA** | [section ci-dessous](#comment-nous-avons-construit-froid-pass) · [docs/ai-workflow-chart.svg](docs/ai-workflow-chart.svg) |

> **Accès jury : aucun compte, aucune installation.** Chaque client a sa fiche, par exemple [/pass/CLI-14483](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483). Elle fonctionne pour les 5 291 clients du jeu de données.

## Le problème

Brévane (150 salariés, Paris et Lyon) est en sauvegarde judiciaire depuis le 14/10/2026. Elle doit dégager **+1 M€ de résultat récurrent par an avant le 30/06/2027**, sans embauche, sans licenciement et avec moins de 10 k€ d'investissement. L'intérimaire SAV qui a traité 5 490 appels part le 31/12/2026 (mail M037461).

Ce que disent les équipes, et ce que montrent les données (définitions affichées dans l'application, recalculées depuis les exports bruts) :

| Ce qu'on dit chez Brévane | Ce que montrent les données |
|---|---|
| « Au premier passage on règle 9 pannes sur 10 » (planificateur IDF, entretien 06) | **68,9 %** à Paris, **68,0 %** à Lyon : une revisite pour trois dépannages |
| « Lyon a deux fois moins de revisites que Paris » (directeur Lyon, entretien 15) | **35,7 %** contre **35,1 %** : identique, et 421 litiges de facturation, tous à Lyon |
| « La moitié des appels, c'est : il arrive quand, le technicien ? » (responsable SAV, entretien 04) | **18,8 %** des appels (17 527 sur 93 113) |
| — | Un symptôme faible (porte qui ferme mal, givre) précède l'urgence P1 de **76 jours** en médiane (472 séquences en Île-de-France). Le signal arrive, personne ne le capte. |
| — | **31 des 43** visites bloquées « en attente de pièce » ont la pièce en stock dans le réseau |
| — | **1 854** machines lyonnaises (37,6 %) sans charge de gaz renseignée : les contrôles F-Gas ne peuvent être ni planifiés ni facturés |
| — | **223** contrats express échus non renouvelés : **306 k€ par an** |

L'information qui annonce la panne est dans la cuisine, pas dans l'ERP. Personne n'installera une application, mais chaque restaurant doit déjà relever ses températures chaque jour. Froid-Pass s'appuie sur cette obligation.

## Ce que fait Froid-Pass

- **Mes machines** : relevé en 10 secondes (température, photo, symptôme). « Tout va bien » tient le registre HACCP ; « Signaler » lance un diagnostic sur l'historique réel de la machine et le catalogue de pièces, puis prépare le message du technicien, lu à voix haute en français.
- **Ma visite** : avancement de la réparation, pièce débloquée quand elle est déjà en stock, confirmation du rendez-vous sans appeler.
- **Mon compte** : ce que couvre le contrat, renouvellement, machines sans contrat, factures à régler, et pour les vieilles machines au R404A qui tombent en panne, une offre de remplacement payée au mois (montants indiqués comme estimations).
- **Photo analysée par l'IA** : le client photographie sa machine, Claude repère le givre, l'eau, un joint abîmé et lit l'afficheur ; les symptômes sont pré-cochés, le client confirme. L'IA ne décide ni la pièce ni le technicien.
- **Espace technicien** : fiche de départ en 4 lignes, message vocal, mode conduite (arrivée détectée toute seule à moins de 150 m), position GPS partagée uniquement pendant le trajet.
- **Suivi en direct côté client**, façon livraison : « Maxime arrive dans 21 min », carte, étapes, puis « Tout fonctionne ? ».
- **Vue équipe** : recherche parmi tous les clients, affectation du bon frigoriste validée par l'agence, suivi de tous les techniciens sur une carte, et trois compteurs séparés en direct : cash débloqué, résultat récurrent vers l'objectif de 1 M€, charge évitée.

## Essayer en une minute

1. Sur la vue équipe, ouvrir le cas de l’[Épicerie Express](https://kaoly-hackathon-2026.vercel.app/pass/CLI-15663). La visite du 4 décembre attend un ventilateur. Le dépôt de Gennevilliers en a 13.
2. Choisir **Utiliser cette pièce**. Dans la vue équipe, cliquer sur **Écouter** pour entendre le message de départ.
3. Ouvrir [la chambre froide du Marché Nord](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483?tab=machines). Son historique reprend les mots du client le 5 janvier 2026, « LA CF NEG EST À 12° DEPUIS CE MATIN !! ». Signaler du givre pour voir la pièce proposée et le stock disponible.

Le jeu de données est synthétique. Les compteurs simulent l’impact des actions. Les messages sont lus par le navigateur et les paiements sont simulés.

## Comment nous avons construit Froid-Pass

![Schéma du travail en binôme et du diagnostic en direct](docs/ai-workflow-chart.svg)

### Pourquoi proposer Yasmine pour la visite de 10 h ?

Dans le [cas de l’hôtel](https://kaoly-hackathon-2026.vercel.app/pass/CLI-20232?tab=visite), le technicien cuisine E072 est attendu sur trois sites le 1ᵉʳ décembre au même créneau. La chambre froide a déjà fait l’objet d’un signalement de micro-fuite. Le client peut consulter les comptes rendus avant de confirmer la réaffectation.

1. **Disponibilité.** Le traitement Python croise les salariés, le planning RH et les visites. Il exclut les absences, les créneaux occupés et les autres métiers ou agences. Le métier sert de filtre. L’habilitation individuelle reste à vérifier.
2. **Historique.** Parmi les 21 profils disponibles, le traitement retient trois personnes en comparant leurs interventions résolues sur la même machine, puis sur des équipements similaires. Il départage les cas équivalents par la date de passage. La proposition locale est Yasmine Julien, qui a traité une micro-fuite sur ce raccord le 20 août 2026 (rapport INT-IDF-2026-12498).
3. **Lecture assistée, sur demande.** Avec `ANTHROPIC_API_KEY` côté serveur, Claude Sonnet 5.5 reçoit jusqu’à trois profils numérotés sans leurs noms, leur charge du jour et les trois derniers comptes rendus de la machine. Il compare les candidats et relève un indice à vérifier. Le serveur vérifie que le profil figure dans la liste et que la citation existe mot pour mot dans le rapport. Cette vérification ne garantit pas l’interprétation du modèle.
4. **Décision humaine.** Le client valide la proposition. Redis partage le changement avec les autres appareils. Si personne n’est disponible, comme [à Lyon le 5 décembre](https://kaoly-hackathon-2026.vercel.app/pass/411LY1842?tab=visite), la fiche invite à replanifier.

Nous avons comparé Haiku et Sonnet avec Claude Code sur un cas fictif indépendant. Sonnet a respecté la priorité donnée à une intervention récente et retrouvé la citation exacte. Ce test ponctuel a guidé le choix du modèle. Les tests du dépôt simulent la réponse de l’API et vérifient le fonctionnement sans clé.

<details>
<summary>Du CSV au message vocal · flux technique</summary>

```mermaid
flowchart LR
  A[Exports Paris et Lyon] --> B[ETL Python par SIRET]
  B --> C[Historique, catalogue et stocks]
  D[Relevé HACCP] --> E[API de diagnostic Next.js]
  C --> E
  E --> F[Règles de priorité et choix de pièce]
  F --> G[Brief technicien]
  F -. Cause probable .-> H[Gemini facultatif]
  H -. Reformulation .-> I[Fiche client]
  F --> I
  G --> J[Upstash Redis]
  J --> K[Vue équipe et lecture vocale française]
  L[Présences et visites] --> M[Frigoristes disponibles]
  C --> N[Cas similaires]
  M --> N
  N --> O[Proposition locale]
  N -. Sur demande .-> P[Sonnet et citation du rapport]
  P --> Q[Contrôle du profil et de la citation]
  Q --> R[Confirmation humaine]
  O --> R
  R --> J
```

Codex a servi à confronter le scénario aux exports, puis à corriger le traitement des données. Le [test de la panne à 12 °C](scripts/api.test.mjs) a révélé deux filtres qui masquaient le signalement. Le traitement conserve désormais tout l’historique, trié par date de demande.

</details>

---

# Kaoly Hackathon — Paris 2026

> **⭐ Star this repo & clone it right now to get started:**
> ```bash
> git clone https://github.com/abhinxx/kaoly-hackathon-2026.git
> cd kaoly-hackathon-2026
> ```
> **Please star this repository** so it stays pinned at the top of your GitHub, then **clone or fork it** as your team's workspace. All instructions, AI agent skills, English memos/interviews, and the full Brévane dataset (`data/`) are included right inside.

> **Don't patch Brévane. Build Brévane 2.0.**
>
> One messy 150-person French refrigeration company. Two years of operational chaos + a live upcoming schedule (Dec 1–5). Teams of 2 build from **`10:00` to `17:30 GMT+1`** to rebuild how a traditional European SMB runs, service for service.

> **The Human North Star:** *"Picture a French technician who does not speak English and barely uses a computer, driving a van to fix commercial fridges. How do you build Version 2 of this company specifically for them?"*

---

## Step-by-Step Reading Order (Start Here)

New to Kaoly and Brévane? Follow this exact order from top to bottom (takes under 5 minutes):

| Step | Open This File | What You Will Learn |
|---:|---|---|
| **1** | [`docs/01-context-and-mission.md`](./docs/01-context-and-mission.md) | Who Kaoly is, Brévane's Paris vs. Lyon split, and the court safeguard rule (**no hiring, no firing**). |
| **2** | [`docs/02-what-you-can-build.md`](./docs/02-what-you-can-build.md) | **No tracks, no boxes.** Build anything for Brévane 2.0 or Kaoly; live external APIs are unlocked. |
| **3** | [`data/context-en/documents/procedure_sauvegarde_2026-10.md`](./data/context-en/documents/procedure_sauvegarde_2026-10.md) | Read the English company memos & 15 staff interviews in [`data/context-en/`](./data/context-en/) first (zero French barrier). |
| **4** | [`docs/03-data-room-guide.md`](./docs/03-data-room-guide.md) & [`data/SCHEMA.json`](./data/SCHEMA.json) | Exact map of all 20 raw French CSV/JSONL files, delimiters, French-to-English columns, and join keys. |
| **5** | [`docs/04-rules-and-submission.md`](./docs/04-rules-and-submission.md) | Hard **online deployment rule (no localhost!)**, 5 BuilderBase submission items, and AI Orchestration Chart rules. |
| **6** | [`docs/05-judging-and-scoring.md`](./docs/05-judging-and-scoring.md) & [`docs/06-resources-and-logistics.md`](./docs/06-resources-and-logistics.md) | How the AI verifier + human judges grade (`35 / 30 / 25 / 10`), schedule, prizes, and cloud hosting tips. |

---

## What Each Folder Contains

| Path | What Is Inside |
|---|---|
| [`docs/`](./docs/01-context-and-mission.md) | 6 short English onboarding guides (`01` to `06`). |
| [`data/`](./data/README.md) | **Hybrid Data Room:** 20 raw French CSV & JSONL company exports (incl. active Dec 1–5 schedule) + machine-readable [`data/SCHEMA.json`](./data/SCHEMA.json) + full English copies of all 13 memos & 15 interviews in `data/context-en/`. |
| [`.agents/skills/`](./.agents/skills/brevane-domain-primer/SKILL.md) | 4 plug-and-play `SKILL.md` packs for AI coding agents (`brevane-domain-primer`, `brevane-data-explorer`, `cloud-deploy-fast`, `hackathon-demo-craft`). |
| [`examples/load_data.py`](./examples/load_data.py) | Working zero-spoiler Python loader that handles Paris `,` CSVs, Lyon `;` + UTF-8 BOM CSVs, French comma decimals, and JSONL streams cleanly. |
| [`scripts/check_submission.py`](./scripts/check_submission.py) | Pre-17:30 self-check verifying your hosted URL is live (not localhost) and your `README.md` has every required link & diagram. |
| [`templates/`](./templates/CASE-STUDY-TEMPLATE.md) | Copy-and-fill submission `README.md` template + AI Agent Orchestration Chart examples. |

---

## Fast AI Coding Agent Guide (Claude Code · Cursor · Codex · Antigravity)

This repository is built so your coding agent catches on in **under 30 seconds** right after `git clone`:

1. **Auto-loaded instructions:** [`AGENTS.md`](./AGENTS.md) and [`CLAUDE.md`](./CLAUDE.md) sit right in the repo root, and all 4 skills live in `.agents/skills/`.
2. **Optional 1-command mirror** (if your harness looks inside `.claude/skills/` or `.gemini/skills/`):
   ```bash
   mkdir -p .claude/skills .gemini/skills && cp -R .agents/skills/* .claude/skills/ && cp -R .agents/skills/* .gemini/skills/
   ```
3. **First command to give your agent:**
   > *"Read `AGENTS.md` and `data/SCHEMA.json`, run `python3 examples/load_data.py` to verify data loading, skim `data/context-en/`, and help us pick one high-leverage Brévane 2.0 product we can deploy live to the cloud within Hour 2."*

---

## Event Snapshot & 5 Submission Items (Submission Closes at `17:30 GMT+1`)

- **When & Where:** Saturday, **19 December 2026** · `09:00–21:00 GMT+1` (Build: `10:00–17:30`) · **Albert School**, 18 Rue de Paradis, 75010 Paris ([Luma](https://luma.com/2iwa7ioo))
- **Format & Prizes:** Teams of 2 · 1 Open Arena · **1st:** Flights to San Francisco (team) · **2nd:** Mac mini each · **3rd:** €300 cash each
- **Hard Rule #1 (Online Only):** Judges never clone repos to run `npm run dev` or local Python servers. **Localhost-only apps are disqualified.**
- **Submit 5 items on [BuilderBase](https://builderbase.com/event/kaoly-hackathon) before `17:30 GMT+1`:**
  1. **Team Name**
  2. **Public GitHub Repo URL** (your fork/repo with live URL, demo link, and chart in `README.md`)
  3. **Live Frontend / Hosted App URL** (1-click testable online, no login wall)
  4. **Demo Link** (any format: screen video, AI video, screenshots, slides, or interactive walkthrough)
  5. **AI Agent Orchestration Chart** (visual Mermaid/SVG/PNG showing how you researched, built, and orchestrated AI — uploaded on BuilderBase + embedded in GitHub)

---

*100% synthetic data: Brévane Froid & Cuisine and every person, company, SIRET, phone number, and email inside `data/` are fictional. Never contact anyone listed in the data.*
