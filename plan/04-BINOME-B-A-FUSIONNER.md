> Note de passation historique. Branches intégrées. Le README et le plan 06 décrivent la version déployée. La photo sert uniquement à lire la température.

# Binôme B → Binôme A : ce qu'il y a dans `binome-b/final` et comment le fusionner

**À lire en 3 minutes.** La branche `binome-b/final` part de `main` (1766822) et contient tout le travail B depuis :
`binome-b/brief-tech` + `binome-b/suivi` + `binome-b/photo-ia` + pages séparées + script vidéo. Les 3 petites branches sont donc **inutiles** maintenant : ne fusionner que `binome-b/final`.

## 1. À faire de ton côté (≈ 10 min)

1. **Ajouter `ANTHROPIC_API_KEY` dans Vercel** (Production + Preview), puis redéployer.
   - Aujourd'hui en ligne, `/api/dispatch` répond **503** : ta lecture des comptes rendus par Claude ne tourne pas non plus sans cette clé.
   - Sans clé, la photo IA retombe proprement sur les boutons manuels (testé) : rien ne casse, mais on perd l'effet démo.
2. **Fusionner `binome-b/final` dans `main`** (PR ou merge direct). Conflits attendus : aucun si `main` n'a pas bougé depuis 1766822. Sinon, seuls `package.json` / `package-lock.json` risquent de conflit (dépendances ajoutées : `@anthropic-ai/sdk`, `leaflet`, `@types/leaflet`) → garder les deux côtés puis `npm install`.
3. Vérifier : `bun test scripts/api.test.mjs` → **18/18** chez moi ; `npx next build` → OK.

## 2. Ce qui change dans TES fichiers (uniquement des ajouts)

| Fichier | Ajout |
|---|---|
| `src/lib/types.ts` | `TechBriefCard` + `techBrief.card?` (fiche 4 lignes) ; `TripStep`, `TripState`, `TripResponse`, `FleetItem` (suivi technicien) |
| `src/lib/diagnose.ts` | construit `techBrief.card` ; message vocal en 3 phrases courtes (tes tests exigent la température, « urgence », « ventilateur » en minuscule : respectés) |
| `src/app/api/state/route.ts` | `card` pour `unlock_stock_part` et `fix_fgas_violation` |
| `src/lib/redis.ts` | hash Redis `froidpass:brevane2:trips:v1` (`readTrip`, `writeTrip`, `readAllTrips`, `resetTrips`) ; **`resetSharedState` vide aussi les trajets** |
| `src/app/api/vision/route.ts` | **nouveau** — photo → Claude (`claude-opus-5-5`, effort low, fallback serveur). L'IA ne peut cocher que les symptômes de la liste de la machine (enum JSON schema) et lire l'afficheur. Elle ne choisit ni pièce ni technicien. |
| `src/app/api/trip/route.ts` | **nouveau** — suivi : `GET ?clientRef&planifId` (état + destination + ETA), `GET ?all=1` (flotte), `POST` (étape / position GPS / mot / retour client), `DELETE` (reset d'un trajet). Géocodage Géoplateforme IGN contraint à la ville du client ; ETA via OSRM (repli vol d'oiseau ×1,3 à 25 km/h). |

## 3. Les pages (une interface = une page)

| URL | Pour qui | Contenu |
|---|---|---|
| `/` | jury | l'idée + accès aux 4 espaces + compteurs |
| `/equipe` | agence | ex-vue équipe : recherche, 4 cas, téléphone client en direct, ton `Dispatch`, QR client + **QR téléphone technicien**, fiche de départ 4 lignes, fil en direct, mythes/réalité, reset |
| `/equipe/techniciens` | agence | carte de toutes les missions + liste (statut, ETA, dernier GPS, retour client) |
| `/client` | client | choix d'un client → `/pass/[ref]` |
| `/pass/[ref]` | client | 3 onglets ; **photo IA** dans le relevé ; **suivi en direct** dans « Ma visite » |
| `/technicien` | technicien | missions réelles du planning (4 cas d'abord) → `/tech/[ref]/[planifId]` |
| `/tech/[ref]/[planifId]` | technicien | fiche 4 lignes + vocal ; J'accepte → La pièce est dans le camion → Je pars (GPS réel partagé toutes les 10 s, **mode conduite**) → Je suis arrivé (**auto à < 150 m**) → C'est réparé |
| `/stage` | scène | inchangé (lien retour vers `/equipe`) |

⚠️ La racine `/` n'est plus la vue équipe : ton README pointait « Ouvrir la vue équipe » vers `/` → déjà corrigé vers `/equipe`. Dans ta section « Pourquoi proposer Yasmine », la phrase « Le client valide la proposition » est à mettre à jour : depuis ta PR #9, c'est l'agence qui valide dans `/equipe`.

## 4. Données réelles, rien d'inventé
- Position technicien = GPS du navigateur (HTTPS + autorisation), partagée seulement entre « Je pars » et « Je suis arrivé ».
- Les adresses du jeu de données sont fictives : si la rue n'existe pas, on prend le centre de la bonne ville (ex. Rungis), jamais une autre ville.
- Pas de SMS ni de push réels (règle : ne contacter personne du jeu de données).
- Dates du planning = 1–5 décembre : pas d'alerte « retard » volontairement.

## 5. Démo / vidéo
Script à jour : `plan/05-SCRIPT-VIDEO.md` (≈ 2 min 15, 7 plans, avec le parcours technicien + suivi client).
Avant d'enregistrer : `/equipe` → **Remettre la démo à zéro**.
