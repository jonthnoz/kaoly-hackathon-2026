# Froid-Pass · Brévane 2.0

> Un restaurateur photographie un afficheur. Si la température ou un symptôme l’inquiète, le SAV reçoit le signalement, prépare la pièce et choisit qui envoyer.

| | |
|---|---|
| **Team Name** | Ratz |
| **Membres** | [jonthnoz](https://github.com/jonthnoz) (données, API, déploiement) · [aymane28](https://github.com/aymane28) (application mobile, vue équipe, scène) |
| **Application en ligne** | **https://kaoly-hackathon-2026.vercel.app/** · [équipe](https://kaoly-hackathon-2026.vercel.app/equipe) · [suivi techniciens](https://kaoly-hackathon-2026.vercel.app/equipe/techniciens) · [espace client](https://kaoly-hackathon-2026.vercel.app/client) · [espace technicien](https://kaoly-hackathon-2026.vercel.app/technicien) · [mode scène](https://kaoly-hackathon-2026.vercel.app/stage) |
| **Demo Link** | [Démo interactive sans installation](https://kaoly-hackathon-2026.vercel.app/stage) · [Essai direct sur la chambre froide](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483?tab=machines&machine=EQ-156841) |
| **AI Agent Orchestration Chart** | [PNG](docs/ai-workflow-chart.png) · [section ci-dessous](#comment-nous-avons-construit-froid-pass) · [docs/ai-workflow-chart.svg](docs/ai-workflow-chart.svg) |

> **No login required.** Chaque client a sa fiche, par exemple [/pass/CLI-14483](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483). Elle fonctionne pour les 5 291 clients du jeu de données.

## Le problème

Brévane (150 salariés, Paris et Lyon) est en sauvegarde judiciaire depuis le 14/10/2026. Elle doit dégager **+1 M€ de résultat récurrent par an avant le 30/06/2027**, sans embauche, sans licenciement et avec autorisation requise au-delà de 10 k€ d’investissement. L’intérimaire SAV E035 qui a traité 5 490 appels part le 31/12/2026 (mail M037461).

Ce que disent les équipes, et ce que montrent les données (définitions affichées dans l'application, recalculées depuis les exports bruts) :

| Ce qu'on dit chez Brévane | Ce que montrent les données |
|---|---|
| « Au premier passage on règle 9 pannes sur 10 » (planificateur IDF, entretien 06) | **68,9 %** à Paris, **68,0 %** à Lyon : une revisite pour trois dépannages |
| « Lyon a deux fois moins de revisites que Paris » (directeur Lyon, entretien 15) | **35,7 %** contre **35,1 %** : identique, et 421 litiges de facturation, tous à Lyon |
| « La moitié des appels, c'est : il arrive quand, le technicien ? » (responsable SAV, entretien 04) | **18,8 %** des appels (17 527 sur 93 113) |
| — | Dans les 472 séquences franciliennes avec un signal faible puis une urgence, le délai médian est de **76 jours**. Cette sélection ne prédit pas la prochaine panne. |
| — | **31 des 43** visites bloquées « en attente de pièce » ont la pièce en stock dans le réseau |
| — | **1 854** machines lyonnaises (37,6 %) sans charge de gaz renseignée : dossiers à vérifier avant de proposer un contrôle |
| — | **223** contrats express échus non renouvelés : **306 k€ par an** |

Sources du cas synthétique · [Décisions du comité de direction](data/documents/cr_codir_2026-11-19.md) · [Guide des exports](docs/03-data-room-guide.md) · [Calcul des indicateurs](scripts/etl_build_data.py).

## Essayer en une minute

1. **Client.** Sur la [scène](https://kaoly-hackathon-2026.vercel.app/stage), scannez le cas 1 puis affichez le thermomètre test sur le grand écran. Cadrez les chiffres. Vérifiez le signe, corrigez si nécessaire et confirmez. Une photo blanche laisse le champ vide. La saisie manuelle est toujours disponible.
2. **Prévention.** Sur EQ-156841, ouvrez l’historique du 5 janvier 2026 à +12 °C. Pour signaler du givre aujourd’hui, saisissez −18 °C, ajoutez le symptôme puis envoyez. Le registre est partagé et le SAV reçoit une fiche de départ.
3. **Planificateur SAV.** Sur un autre dossier, l’[épicerie](https://kaoly-hackathon-2026.vercel.app/equipe) attend une pièce disponible à 13 exemplaires. Cliquez sur **Préparer le retrait**. Le client voit la demande et le technicien dispose de la référence. Une demande déjà enregistrée reste visible.
4. **Technicien.** Ouvrez [la mission de Maxime](https://kaoly-hackathon-2026.vercel.app/tech/CLI-15663/PLAN-2026-0007). Acceptez puis confirmez la récupération de la pièce. Suivez les étapes sur [le téléphone client](https://kaoly-hackathon-2026.vercel.app/pass/CLI-15663?tab=visite). La géolocalisation est facultative et l’heure d’arrivée est estimée.

## Business Value & Vision Kaoly

**Offre Ratz proposée.** Audit initial gratuit puis pilote de 30 jours sur 20 sites, 490 € HT par mois pour une agence, accès client inclus. L’abonnement couvre registre, alertes, planning et suivi. Le tarif est une hypothèse commerciale. Les exports de Paris et Lyon alimentent un référentiel commun de 5 291 dossiers et 28 580 machines. À terme, un connecteur ERP pourrait transformer une demande de retrait en réservation effective.

**Résultat annuel.** Les 223 contrats échus représentent 306 260 € HT par an. Récupérer 20 % de ce chiffre à 65 % de marge donnerait 39 814 € par an avant abonnement. Le simulateur en bas de l’accueil permet de modifier cette hypothèse. Même à 100 %, ce seul levier reste sous l’objectif de 1 M€. Mesurer les revisites et appels par site avant toute extrapolation.

**Lecture des compteurs.** Le paiement simulé reprend le montant de la facture. Les économies ponctuelles de 95 € ou 180 € et les appels évités sont des hypothèses. Un signalement ne prouve aucune panne évitée. La saisie d’une charge ne vaut pas contrôle réalisé. Les [135 € à Lyon et 145 € en Île-de-France](data/documents/grille_tarifaire_2026.md) sont des tarifs hors contrat. Les SMS sont préparés, les retraits et affectations sont partagés dans la démo, sans écriture dans un ERP externe.

**Froid-as-a-Service.** Pour EQ-156841, 286 €/mois entretien compris représentent 3 432 €/an. Après 2 620 € d’économies estimées, le surcoût annuel serait de 812 €. L’intérêt à discuter est la disponibilité de la machine. Financement tiers envisagé sans apport client ni investissement initial de Brévane, sous réserve de devis et d’accord. Un rappel ne produit aucune vente.

**Coût IA.** Sans clé, Tesseract lit les chiffres sur le téléphone, sans facturation API. Avec une clé Anthropic, Sonnet 5.5 lit uniquement la température. Le client peut ajouter une observation pour le technicien. Au [tarif standard](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) de 2 $/million de jetons entrants et 10 $/million sortants, 1 000 photos de 2 000 jetons entrants et 200 sortants coûteraient 6 $. Cent avis sur rapport à 3 000 entrants et 400 sortants ajouteraient 1 $. Budget illustratif hors hébergement, support et intégration. Le pilote doit mesurer les consommations réelles.

## Comment nous avons construit Froid-Pass

![Schéma du travail en binôme et du diagnostic en direct](docs/ai-workflow-chart.svg)

### Pourquoi proposer Yasmine pour la visite de 10 h ?

Dans le [cas de l’hôtel](https://kaoly-hackathon-2026.vercel.app/pass/CLI-20232?tab=visite), le technicien cuisine E072 est attendu sur trois sites le 1ᵉʳ décembre au même créneau. La chambre froide a déjà fait l’objet d’un signalement de micro-fuite. Dans le cas 4 du planning SAV, le planificateur consulte les comptes rendus.

1. **Disponibilité.** Le traitement Python croise les salariés, le planning RH et les visites. Il exclut les absences, les créneaux occupés et les autres métiers ou agences. Le métier sert de filtre. L’habilitation individuelle reste à vérifier.
2. **Historique.** Parmi les 21 profils disponibles, le traitement retient trois personnes en comparant leurs interventions résolues sur la même machine, puis sur des équipements similaires. Il départage les cas équivalents par la date de passage. La proposition locale est Yasmine Julien, qui a traité une micro-fuite sur ce raccord le 20 août 2026 (rapport INT-IDF-2026-12498).
3. **Lecture assistée, sur demande.** Avec `ANTHROPIC_API_KEY` côté serveur, Claude Sonnet 5.5 reçoit jusqu’à trois profils numérotés sans leurs noms, leur charge du jour et les trois derniers comptes rendus de la machine. Il compare les candidats et relève un indice à vérifier. Le serveur vérifie que le profil figure dans la liste et que la citation existe mot pour mot dans le rapport. Cette vérification ne garantit pas l’interprétation du modèle.
4. **Décision humaine.** Le planificateur valide la proposition. Le client confirme ensuite son rendez-vous. Redis partage le changement avec les autres appareils. Si personne n’est disponible, comme [à Lyon le 5 décembre](https://kaoly-hackathon-2026.vercel.app/pass/411LY1842?tab=visite), la fiche invite à replanifier.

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

## Crédits

Données synthétiques Kaoly. Next.js, React, TypeScript, Tailwind, Lucide, qrcode.react, Vercel, Upstash Redis, Tesseract.js, Web Speech, Open-Meteo, Leaflet, OpenStreetMap, IGN et OSRM. Claude Sonnet intervient sur option pour la vision et le planning. La reformulation Gemini est facultative. Codex, pstack et Claude Code ont accompagné le développement. GPT-6.2-Sol a testé les arguments de la [démo](plan/06-JURY-RATZ.md).
