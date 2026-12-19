# 01 · Cadrage Produit & Stratégie Démo — **FROID-PASS (Brévane 2.0)**

> **Pitch en 1 phrase :** *« Le client devient le capteur : 10 secondes par semaine pour remplacer sa feuille HACCP, et Brévane voit les pannes arriver, envoie le bon technicien avec la bonne pièce, encaisse plus vite et bascule les machines R404A en Froid-as-a-Service — sans embaucher. »*

---

## 1. Pourquoi cet axe gagne sur la grille jury (`100 pts`)

| Critère officiel | Poids | Pourquoi **Froid-Pass** vise 5/5 |
|---|---:|---|
| **1. Demo, Clarity & Live Proof** | **35 pts** | URL Vercel 1-clic (0 login), **mobile-first + PWA légère** scannable en direct par le jury sur scène (**4 QR Codes Héros répartis** pour éviter toute collision) + 100 % données Brévane réelles (`5 167` SIRET uniques interrogeables). |
| **2. Real Business Value** | **30 pts** | Résout le vrai frein d'adoption (**entretien 05** : *« les clients Premium ont un portail, ils appellent quand même »*) grâce à la corvée légale **HACCP** ; absorbe la perte actée de l'intérimaire SAV `E035` au `31/12/2026` (`M037461`) ; respecte **0 embauche, 0 licenciement, capex < 10 k€** ; sépare rigoureusement **Cash**, **Résultat récurrent (+1 M€/an)** et **Charge SAV/Terrain**. |
| **3. Creativity & "Beyond the Obvious"** | **25 pts** | **Caméra retournée à 180°** (capteur humain à **0 € de hardware IoT**) + **Double nouveau business model** : (1) carnet HACCP gratuit comme cheval de Troie sur les `1 862` clients hors contrat (`>= 3` pannes/an), (2) bascule **Froid-as-a-Service** financée par leaseur tiers sur les machines citrons/R404A. |
| **4. AI Workflow & Architecture** | **10 pts** | ETL Python reproductible (`scripts/etl_build_data.py`), définitions mathématiques exactes documentées, IA utile (relevé/symptôme/photo → vraie ref `catalogue_pieces.csv` + stock réel + brief SMS/vocal français pour le technicien), zéro mock. |

---

## 2. Périmètre Strict : **3 Onglets Mobiles + 3 Compteurs Séparés**

### A. Cœur Mobile (`Froid-Pass` — `/pass/[clientRef]`, 80 % de l'effort UX)
Navigation basse fixe à **3 onglets stricts** (+ badge météo discret Paris/Lyon) :

1. **Onglet 1 · « Ma visite »** *(Héros 2 — choc immédiat)*
   - Statut temps réel de la visite de la semaine live (`1er–5 déc. 2026`) : date, créneau, technicien, statut.
   - **Pièce en stock interne (`31/43` visites `en_attente_piece` !)** : bouton actionnable **« Pièce disponible en stock (ex. 13 à Gennevilliers) → Débloquer la livraison »** + créneau confirmé.
   - **Alerte sécurité / double-booking** (ex. `PLAN-2026-0030`) : bloque l'affectation illégale R404A d'un tech cuisine et réaffecte un frigoriste habilité.

2. **Onglet 2 · « Mes machines »** *(Cœur Prévention HACCP + Brief Technicien + Nouveau Business Model)*
   - Liste des vraies machines du client (`parc_equipements.csv`) avec statut F-Gas exact (`t éq. CO2`, date dernier contrôle, interdiction recharge vierge R404A `>= 40 t éq. CO2`).
   - **Relevé HACCP 10 secondes** (remplace la feuille papier obligatoire) : température + **✅ RAS / ⚠️ Signal faible** + photo (`capture="environment"` sur mobile) ou symptôme rapide.
     - **✅ RAS** → enregistre dans le **Registre HACCP numérique** + export attestation.
     - **⚠️ Signal faible** → l'IA croise machine + vrai **`catalogue_pieces.csv`** + **`stock_magasins`/`stock_vehicules`** → identifie la pièce probable + déclenche le **« Brief Technicien »** (SMS + note vocale `fr-FR` avec la pièce à charger, son stock, l'historique machine et l'alerte garantie constructeur).
   - **Auto-enrichissement Lyon (Living Loop)** : si `charge_kg` est vide (`37,6 %` à Lyon), saisie rapide / photo plaque signalétique → complète la base F-Gas + bouton **Attestation DREAL imprimable**.
   - **Déclencheur Nouveau Business Model — « Froid-as-a-Service »** : affiché directement sous le relevé pour toute machine citron (`>= 4` pannes) ou R404A `>= 40 t` → comparatif clair *Réparer en urgence vs Remplacement financé par leaseur tiers (0 € apport, 0 € capex Brévane, paiement comptant de la vente par le leaseur, contrat inclus, éligibilité prime CEE à confirmer selon fiche standardisée)* → **Demande en 1 tap**.

3. **Onglet 3 · « Mon compte »** *(Cash + Résultat récurrent + Fin des 421 litiges Lyon)*
   - Contrat lisible en langage clair (`Essentiel` / `Confort` / `Premium` / `Échu` : ce qui est inclus vs facturé).
   - Si contrat `échu non renouvelé` → **Renouvellement Express en 1 geste** (alimente le compteur **Résultat annuel récurrent**).
   - Si facture échue → **Règlement en 1 geste** (alimente uniquement le compteur **Cash débloqué**).

### B. Vue Desktop / Jury (`/` — 20 % de l'UI) & Vue Scène (`/stage`)
- **Recherche libre** sur les `5 167` SIRET uniques + **4 boutons Héros 1-clic**.
- **3 Compteurs Tribunal STRICTEMENT SÉPARÉS** (jamais mélangés !) :
  1. **Cash débloqué S1 2027 (€)** *(impayés encaissés, ventes financées leaseur, garanties)*
  2. **Résultat annuel récurrent (€/an → cible `+1 M€/an` Tribunal)** *(contrats renouvelés, contrôles F-Gas, économie coûts directs revisites/P1 évitées, marge FaaS)*
  3. **Charge SAV & Terrain évitée** *(appels `suivi_intervention` évités dès janv. 2027 pour absorber le départ `E035`, P1 converties en préventif)*
- **Encart « Côté Technicien (10s) »** : aperçu temps réel du **SMS + bouton audio `fr-FR`** envoyé au technicien.
- **Badge Météo Live** (`Open-Meteo` Paris/Lyon) discret.
- **Vue Scène (`/stage`)** : affiche les **4 QR Codes Héros** en grand pour permettre à plusieurs juges de scanner en parallèle sans collision.

### C. OUT-OF-SCOPE STRICT (Interdictions formelles pour tenir 17h00)
- ❌ Pas de second produit *Shadow Mode / Replay* complet ni de monitoring continu/drift.
- ❌ Pas de login wall, pas de remplacement ERP (Sage/EBP/Sellsy), pas d'OCR lourd, pas de Service Worker offline risqué.

---

## 3. Les 4 Clients Héros (100 % Vérifiés & Sans Piège)

| Héros | Client Réel | Fait Exact Vérifié (Zéro Piège) | Onglet Star |
|---|---|---|---|
| **Héros 1** *(HACCP + FaaS)* | **`CLI-14483`** — **Chez du Marché Nord 86** (Gennevilliers) | **`EQ-156841`** (Chambre froide **négative** Polarys 2010, `14,84 kg` R404A = `58,2 t éq. CO2`, 7 pannes, recharge vierge interdite ; contrôle étanchéité **à jour** au `18/08/2026`, prochain `18/02/2027`). *(Précision vérifiée : le devis accepté de `9 175 €` déc. 2025 correspond à son autre chambre froide **positive** `EQ-294247`, posée le `09/02/2026`, hors contrat !)* + contrat Essentiel échu le `31/10/2026` + devis contrat `4 536 €` sans réponse + facture `180,73 €` (2 relances). | **Mes machines** + **Mon compte** |
| **Héros 2** *(Pièce en stock)* | **`CLI-15663`** — **Épicerie Express Bis 96** (`PLAN-2026-0007`) | P1 du `04/12` bloqué `en_attente_piece` sur **`VEVAP-KAL-100`** (`EQ-170247`, chambre froide négative Kalda R404A) — alors que **13 unités sont en stock à Gennevilliers aujourd'hui !** | **Ma visite** |
| **Héros 3** *(Lyon + Living Loop)* | **`411LY1350`** — **Cuisine centrale EHPAD Les Tilleuls II 41** (`PLAN-2026-0073`) | **17 machines** dont **5 sans `charge_kg`** + contrat **Premium échu depuis mars 2025** (`CT-LY-1293`, visité gratuitement le `03/12`) + `459 €` impayé. | **Mes machines** + **Mon compte** |
| **Héros 4** *(Sécurité F-Gas + Tech)* | **`CLI-20232`** — **Hôtel Le du Parc Nord 68** (`PLAN-2026-0030`) | **01/12 10h–12h (P1)** : **`E072` (tech cuisine pro, triple-booké sur 3 chantiers !)** envoyé recharger `13,76 kg` R404A (`54 t éq. CO2`) sur `EQ-223890` (2008). | **Ma visite** + **Brief Tech** |

---

## 4. Storyboards Démo & Défense Q&A

### A. Stage 1 — Effet « Aha! » en 60 secondes (Juge autonome sur l'URL Vercel)
1. **0–15s** : Ouvre l'URL (0 login), voit les **3 compteurs séparés** + les 4 Héros + la recherche sur `5 167` SIRET uniques.
2. **15–45s** : Teste **Héros 2 (`CLI-15663`)** (déblocage pièce en stock `VEVAP-KAL-100`) puis **Héros 1 (`CLI-14483`)** (relevé HACCP 10s ⚠️ → Brief Tech SMS/audio FR → offre Froid-as-a-Service sur `EQ-156841` → paiement `180,73 €` + renouvellement).
3. **45–60s** : Voit les **3 compteurs séparés** évoluer exactement selon leur nature (Cash vs Résultat récurrent vs Appels SAV).

### B. Finale sur Scène (`19h00` — 3 Minutes + 2 min Q&A)
- **0:00 – 0:30** : Urgence sauvegarde judiciaire (`+1 M€/an`, 0 embauche, perte `E035` le `31/12`, `M037461`) + pourquoi un portail classique échoue (*entretien 05*) → **le client devient le capteur via sa feuille HACCP de 10s**.
- **0:30 – 1:05** : Vue `/stage` (**4 QR Codes**). Démo live **Héros 2 (`CLI-15663`)** : déblocage `VEVAP-KAL-100` (13 en stock) + **Brief SMS/audio technicien** (10s).
- **1:05 – 2:10** : **Héros 1 (`CLI-14483`)** : relevé HACCP 10s (⚠️) → signal faible (`0–2,6 %` P1 vs `56–67 %` panne franche) → bascule **Froid-as-a-Service** sur la négative R404A 2010 (`EQ-156841`) → paiement `180,73 €` (Cash) + renouvellement (Résultat). Bref clin d'œil **Héros 3 (Lyon)** : complétion plaque F-Gas manquante.
- **2:10 – 3:00** : Lecture des **3 compteurs Tribunal séparés** + scalabilité Kaoly (toutes les PME européennes de maintenance, 0 migration ERP, 0 hardware). *(Vidéo de secours locale prête si le Wi-Fi de la salle lâche.)*

### C. Réponses Prêtes aux 6 Questions Pièges Q&A
1. *« Les clients Premium n'utilisent déjà pas le portail (entretien 05) ! »* → Justement : un portail ne sert que quand il y a une panne ; **le relevé HACCP est une obligation hebdomadaire légale** qu'on fait passer de papier à 10 secondes.
2. *« Héros 1 vient d'acheter du matériel à 9 175 € en déc. 2025 ! »* → On a vérifié : `DV25-01588` a remplacé sa chambre froide **positive** (`EQ-294247`, posée le `09/02/2026`). Sa chambre froide **négative** de 2010 (`EQ-156841`, `58,2 t éq. CO2` R404A, 7 pannes) tourne toujours et ne peut plus être rechargée en fluide vierge.
3. *« Où est le technicien de 45 ans ? »* → On ne lui impose aucun nouvel ERP : il reçoit un **SMS / brief audio en français** avec la bonne pièce pré-identifiée, le stock et l'historique machine.
4. *« Comment financer Froid-as-a-Service avec capex < 10 k€ ? »* → Un **leaseur tiers** achète la machine à Brévane comptant (zéro capex Brévane, cash immédiat sur ces ventes) et loue au restaurateur. Éligibilité CEE indiquée comme *à confirmer selon fiche standardisée*.
5. *« Vos 50 % d'appels SAV ? »* → On utilise les vraies données Aircall : `18,8 %` du total (`17 527 / 93 113`) et `27,0 %` des appels qualifiés (vs 50 % perçus en entretien 04).
6. *« Pourquoi 5 167 clients et pas 5 381 ? »* → `4 152` IDF + `1 229` Lyon = `5 381` fiches brutes, ramenées à **`5 167` SIRET uniques** (`4 857` actifs uniques) par dédoublonnage SIRET dans `etl_build_data.py`.
