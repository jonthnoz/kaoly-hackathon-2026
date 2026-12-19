# 02 · Architecture Vercel/PWA, Découpe Binôme Parallèle & Checklist Soumission

> **Objectif :** **Next.js (App Router) sur Vercel lié à GitHub** (sans backend complexe, PWA mobile-first légère sans Service Worker), avancée **100 % en parallèle sans conflit Git**, **1er deploy live à 13h35**, **freeze à 17h00**, **soumission BuilderBase avant 17h20**.

---

## 1. Architecture Technique (Vercel + ETL Reproductible)

```mermaid
flowchart LR
    RAW["data/ (48 Mo bruts)<br/>20 CSV/JSONL"] --> ETL["scripts/etl_build_data.py<br/>Nettoyage Paris/Lyon · Dédup SIRET<br/>Définitions exactes · Assertions 4 Héros"]
    ETL --> IDX["public/data/<br/>overview.json · clients_index.json<br/>heroes.json · catalogue_stock.json<br/>clients/*.json (5 167 SIRET)"]
    IDX --> NEXT["Next.js App Router (Vercel)<br/>API Routes + Pages"]
    EXT1["Open-Meteo API<br/>(Badge météo Paris/Lyon)"] --> NEXT
    EXT2["LLM API (+ fallback déterministe<br/>sur catalogue_stock.json)"] --> NEXT
    NEXT --> DESK["Desktop / Jury (/)<br/>Recherche + 4 Héros + 3 Compteurs séparés<br/>+ Brief Tech + Mobile Preview + QR"]
    NEXT --> MOB["Mobile PWA (/pass/[clientRef])<br/>3 onglets : Ma visite · Mes machines (HACCP)<br/>Mon compte — tactile FR"]
    NEXT --> STAGE["Vue Scène (/stage)<br/>4 QR Codes Héros répartis"]
```

### Règles Mobile / PWA & Multi-Juges
- **PWA légère (5 min)** : `src/app/manifest.ts` (`display: "standalone"`, nom *Froid-Pass*, icône, `theme_color`), meta iOS (`apple-mobile-web-app-capable`), bottom bar tactile à 3 onglets, caméra native (`<input type="file" accept="image/*" capture="environment">`), synthèse vocale `speechSynthesis` (`fr-FR`) pour écouter le brief technicien.
- **PAS de Service Worker offline** → évite les bugs de cache sur les téléphones des juges après nos derniers pushs.
- **Actions rejouables / non bloquantes** : état isolé par navigateur (`localStorage`) afin que 20 juges puissent scanner et tester les QR codes en même temps sans jamais bloquer l'état des autres. *(Optionnel à 15h30 si avance : Upstash Redis/KV pour synchro salle → grand écran.)*
- **Zéro `localhost` dans le code** : utiliser uniquement des chemins relatifs (`/api/...`) pour passer `scripts/check_submission.py`.

---

## 2. Contrat Partagé (Étape 0 · 10 min · `12h55 – 13h05`)

Avant de coder chacun de son côté :
1. **Créer/forker le repo GitHub PUBLIC** de l'équipe (changer `origin` qui pointe actuellement sur `abhinxx/kaoly-hackathon-2026`).
2. **Fixer le Team Name**.
3. **Committer `src/lib/types.ts`** (les interfaces partagées : `OverviewData`, `ClientSummary`, `ClientPassDetail`, `MachineItem`, `LiveVisitItem`, `OpenInvoiceItem`, `DiagnosisRequest`, `DiagnosisResponse`, `TribunalCounters`).

---

## 3. Découpe Étanche Binôme A vs Binôme B (Zéro Conflit Git)

| Dimension | **Binôme A — Data, Intelligence & Infra** | **Binôme B — Mobile PWA, Desktop & Démo** |
|---|---|---|
| **Dossiers exclusifs** | `scripts/`, `public/data/`, `src/app/api/`, `src/lib/data.ts`, `src/lib/diagnose.ts` | `src/components/`, `src/app/page.tsx`, `src/app/pass/`, `src/app/stage/`, `src/app/manifest.ts`, `src/app/globals.css` |
| **`13h05 – 13h35`** *(30 min)* | • Écrire & lancer `scripts/etl_build_data.py` sur `data/`<br>• Générer `overview.json`, `clients_index.json` (`5 167` SIRET), `catalogue_stock.json`, `heroes.json` (avec **assertions auto sur les 4 Héros**), chunks clients<br>• **Connecter GitHub → Vercel (1er deploy live !)** | • Initialiser layout **Mobile-First + PWA** (`manifest.ts`, bottom bar 3 onglets)<br>• Coder l'ossature des 3 onglets sur les fixtures typées `types.ts` (sans attendre l'ETL) |
| **`13h35 – 15h00`** *(1h25)* | • `GET /api/pass/[clientRef]` (charge n'importe lequel des 5 167 clients)<br>• `POST /api/diagnose` (LLM + **fallback déterministe `<200ms`** sur `catalogue_stock.json` + **Brief Technicien SMS/Vocal FR**)<br>• `GET /api/weather` (`Open-Meteo` Paris/Lyon)<br>• `GET /api/attestation/[id]/[eq]` (Attestation F-Gas HTML imprimable) | • Finaliser les **3 onglets mobiles** :<br>  1. `TabVisite` (suivi + déblocage stock `VEVAP-KAL-100` + alerte `E072`)<br>  2. `TabMachines` (**relevé HACCP 10s**, photo caméra, plaque F-Gas Lyon, **carte Froid-as-a-Service** sur citrons/R404A)<br>  3. `TabCompte` (contrat transparent, renouvellement & paiement 1-tap) |
| **`15h00 – 16h00`** *(1h00)* | • Tests sur 10 vrais clients IDF + Lyon tirés au hasard<br>• Audit anti-hardcode et définitions exactes dans `overview.json`<br>• Gestion d'erreurs & fallbacks<br>• *(Optionnel : Upstash Redis)* | • Vue **Desktop Split (`/`)** : recherche `5 167` SIRET, 4 Héros, **3 compteurs Tribunal séparés**, encart **Brief Tech + audio `fr-FR`**, badge météo, QR code<br>• Vue **Scène (`/stage`)** : 4 QR Codes Héros |
| **`16h00 – 16h15`** *(15 min)* | **SYNCHRO & BRIEF CROISÉ OBLIGATOIRE (5 min)** : A explique l'ETL/API à B, B explique les parcours/composants à A *(règle Genuine Team Comprehension en Q&A !)* + **Test croisé sur 2 smartphones en 4G**. | idem |
| **`16h15 – 17h00`** *(45 min)* | • Produire l'**AI Workflow Visual Flowchart** en **Mermaid (`README.md`) + fichier image PNG/SVG (`docs/ai-workflow-chart.svg`)** pour l'upload séparé BuilderBase<br>• Vérifier zéro `localhost` & lancer `scripts/check_submission.py --url <URL_VERCEL>` | • Enregistrer la **vidéo démo ~2 min** (lien public sans demande d'accès) + **copie locale de secours** (anti-panne Wi-Fi finale)<br>• Rédiger `README.md` (`templates/CASE-STUDY-TEMPLATE.md`) avec crédits (`Open-Meteo`, libs, modèles) et *How to test in 60s* |
| **`17h00 – 17h20`** *(20 min)* | **❄️ FREEZE PROD** *(ne plus redéployer après 17h20 / 18h00 !)* · Vérif finale navigation privée PC + mobile. | **Soumettre les 5 items sur BuilderBase avant 17h20** (10 min avant la clôture dure `17h30`). |

### Les 2 points de synchro courts (3 min)
- **`13h35`** : Binôme A a pushé `public/data/` + 1er deploy Vercel live → Binôme B `git pull` et branche les vraies données.
- **`16h00`** : Test croisé 2 smartphones 4G + brief mutuel Q&A (5 min).

---

## 4. Checklist Complète des Exigences de Soumission (BuilderBase + `check_submission.py`)

### Les 5 items obligatoires sur BuilderBase (avant `17h30 GMT+1`)
- [ ] **1. Team Name** (identique dans BuilderBase et en haut du `README.md`)
- [ ] **2. Public GitHub Repository URL** (votre propre repo **Public**, pas `abhinxx/kaoly-hackathon-2026`, commits du jour)
- [ ] **3. Live Frontend / Hosted App URL** (Vercel `https://...`, **1-clic testable, 0 login, 0 localhost**, vérifiée en navigation privée PC + 4G)
- [ ] **4. Demo Link** (Loom / YouTube non répertorié / vidéo ~2 min **lisible publiquement sans demande d'accès** + copie locale de secours)
- [ ] **5. AI Agent Orchestration Chart** (**double format obligatoire** : intégré dans `README.md` **ET** uploadé séparément en **PNG/SVG** sur BuilderBase — pas de dump de prompts)

### Vérifications techniques automatiques & jury
- [ ] `python3 scripts/check_submission.py --url <URL_VERCEL>` passe à 100 % (HTTP 200, diagramme dans `README.md`, 0 placeholder `example.com`, **0 `http://localhost` ou `127.0.0.1` en dur** dans les fichiers `.ts/.tsx/.js/.py`).
- [ ] Haut du `README.md` (`CASE-STUDY-TEMPLATE.md`) contient : Team Name, 2 membres, Live URL, Demo Link, *"No login required"*, guide *"Test in 60 seconds"* (avec IDs Héros), crédits APIs externes & open-source.
- [ ] **Compréhension mutuelle vérifiée** : les 2 membres savent expliquer l'ETL, les définitions des chiffres et le code en Q&A (2 min).
- [ ] **Aucune donnée synthétique contactée** (numéros/emails fictifs) et aucune promesse réglementaire non vérifiée (CEE indiqué *éligibilité à confirmer*).
