# Script vidéo démo — Froid-Pass (≈ 2 min 15)

**Format :** enregistrement d'écran de la version EN LIGNE (https://kaoly-hackathon-2026.vercel.app), navigateur 1440 px, son micro. Deux téléphones à côté : un « client », un « technicien ».

**Avant d'enregistrer**
1. Sur `/equipe`, cliquer **Remettre la démo à zéro** (vide aussi les trajets).
2. Téléphone technicien : ouvrir `/technicien` → mission **Maxime Carre · Épicerie Express Bis 96 · PLAN-2026-0007** (ne rien cliquer encore). Autoriser la localisation quand le navigateur la demande.
3. Téléphone client : ouvrir `/pass/CLI-14483?tab=machines` (Chez du Marché Nord 86).
4. Avoir sous la main une vraie photo de frigo givré ou de joint abîmé (le congélateur du lieu).
5. Couper les notifications, zoom navigateur 100 %.

Texte en français ; version anglaise entre crochets si le jury est anglophone.

---

### Plan 1 — Le problème (0:00 → 0:15) · page `/`
> Brévane est en sauvegarde judiciaire : un million d'euros par an à trouver d'ici juin 2027, sans embaucher ni licencier. Dans ses données, une panne s'annonce en moyenne 76 jours avant l'urgence… mais personne ne capte le signal.
[Brévane is under court safeguard: one million euros a year to find by June 2027, no hiring, no firing. Its data shows a failure announces itself 76 days before the emergency — nobody captures the signal.]

### Plan 2 — L'idée et les 3 espaces (0:15 → 0:25) · page `/`
Survoler les 4 cartes (client, technicien, équipe, suivi).
> Le client devient le capteur. Chaque restaurant doit déjà relever ses températures : on remplace la feuille papier par un QR sur la machine. Trois espaces reliés : le client, le technicien, l'agence.

### Plan 3 — Le relevé avec photo IA (0:25 → 0:55) · téléphone client
Chambre froide négative → **Prendre la machine en photo** → (l'IA affiche « Je vois… », symptômes pré-cochés) → ajuster si besoin → **Signaler**.
> Le restaurateur prend sa machine en photo. L'IA repère le givre ou un joint abîmé et lit l'afficheur — il confirme, c'est tout. Ensuite, ce n'est plus l'IA qui décide : la pièce et le stock viennent du vrai catalogue et de l'historique de la machine.
Faire défiler jusqu'à la ligne rouge du **05/01/2026** :
> Regardez : en 2025, la même porte fermait mal… et ça a fini en urgence à 12 °C le 5 janvier. Là, on passe avant que ça casse.
*(Si la clé IA n'est pas active : cocher « Porte qui ferme mal » à la main, même suite.)*

### Plan 4 — L'agence voit tout (0:55 → 1:10) · page `/equipe`
Montrer le fil « En direct », la carte **Côté technicien** (fiche en 4 lignes) → **Écouter le message vocal** (3 secondes), les compteurs qui ont bougé. Cliquer **Cas 2 · Épicerie Express** → dans le téléphone intégré **Utiliser cette pièce**.
> Le signalement arrive à l'agence. Le technicien reçoit une fiche de 4 lignes et un message vocal. Ici, une réparation urgente bloquée « en attente de pièce »… alors que 13 pièces dorment au dépôt : c'est 31 visites bloquées sur 43 cette semaine. Un clic, la pièce est réservée.

### Plan 5 — Le technicien, façon livraison (1:10 → 1:40) · téléphone technicien + `/equipe/techniciens`
Sur le téléphone technicien : **J'accepte la mission** → **J'ai la pièce** → **Je pars** (voix : « C'est parti… »). Montrer le **mode conduite** (temps restant en grand).
> Le technicien conduit : un seul gros bouton, un message vocal, et sa position n'est partagée que pendant le trajet.
Basculer sur `/equipe/techniciens` : la carte avec Maxime et son temps restant.
> L'agence suit toutes les missions sur une carte.

### Plan 6 — Le client suit son technicien (1:40 → 1:55) · téléphone client sur `/pass/CLI-15663?tab=visite`
Montrer « Maxime arrive dans XX min » + la carte. Puis sur le téléphone technicien : **Je suis arrivé** → écrire « Ventilateur remplacé, −19 °C » → **C'est réparé**. Sur le client : le mot du technicien → **Oui, tout fonctionne**.
> Comme une livraison : le client voit son technicien arriver, puis confirme que tout marche. Plus d'appel « il arrive quand ? » — c'est 18,8 % des appels du service client.
*(L'arrivée est aussi détectée toute seule à moins de 150 m.)*

### Plan 7 — L'argent et la fin (1:55 → 2:15) · page `/equipe`
Remonter sur les 3 compteurs, puis le bloc « Ce qu'on dit / ce que montrent les données ».
> Trois compteurs séparés : le cash qui rentre une fois, le résultat récurrent vers le million, et le travail évité. Ça marche pour les 5 291 clients, sans embauche, pour moins de 10 000 euros. Froid-Pass : le client devient le capteur, Brévane voit les pannes arriver.

---

**Après l'enregistrement**
- Vidéo en ligne en **non répertorié** (YouTube ou Loom), vérifiée en navigation privée.
- Copie locale de secours.
- Remettre la démo à zéro, coller le lien vidéo dans le README (ligne « Vidéo de démo »).
