# Froid-Pass · Brévane 2.0

> **Vendre du froid qui fonctionne.** Le carnet HACCP gratuit transforme un geste quotidien en signal pour Brévane, sans capteur à installer. L’agence peut proposer un contrat d’entretien ou une machine entretenue au mois.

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

1. **À l’ouverture de la [boulangerie](https://kaoly-hackathon-2026.vercel.app/pass/CLI-16444)**, lancez le relevé du jour. Photographiez l’afficheur ou saisissez la valeur. Si la photo est illisible, la saisie reste disponible. Seul le client ajoute une observation.
2. **Côté [agence](https://kaoly-hackathon-2026.vercel.app/equipe/parc)**, retrouvez un écart confirmé sur la chambre négative, par exemple −5 °C. Le SAV décide de la suite. Les rappels commerciaux passent après les écarts.
3. **Sur la [vitrine de Rungis](https://kaoly-hackathon-2026.vercel.app/pass/CLI-12939?tab=compte)**, ouvrez le calcul, demandez un rappel et retrouvez EQ-138778 dans le suivi du parc. L’agence voit aussi les échéances à vérifier avant financement.

Pour la démonstration collective, la [scène](https://kaoly-hackathon-2026.vercel.app/stage) propose un afficheur test. Le [conducteur de trois minutes](plan/07-PLAN-DEMO-ET-MODELE-ECONOMIQUE.md) enchaîne le restaurant, le SAV et la vitrine.

## Business Value & Vision Kaoly

**Du dépannage au revenu récurrent.** Le cadrage initial de Ratz estime à environ 3,9 M€ le potentiel commercial brut des contrats, renouvellements et contrôles gaz, avant recoupement des dossiers. La priorité est de servir les 1 866 clients sans contrat actif ayant déjà connu au moins trois dépannages en 2026. Avec le départ d’E035, Brévane doit absorber les demandes courantes. Le client peut déjà consulter son passage et [régler sa facture](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483?tab=compte). Les dépannages répétés permettent ensuite à l’agence de cibler une [offre d’entretien](https://kaoly-hackathon-2026.vercel.app/pass/CLI-10016?tab=compte).

**Froid-as-a-Service.** Neuf pannes en deux ans sur la vitrine EQ-138778. À 138 € HT/mois entretien compris, le client pourrait économiser **253 €/an** si la location évite ses 1 389 € de réparations annuelles et 520 € d’énergie estimés. Un partenaire financerait la machine avec 0 € d’apport et 0 € d’investissement initial pour Brévane, sous réserve d’accord. Sur la chambre froide EQ-156841, l’entretien reste préférable.

**Un premier déploiement.** Sur le sous-ensemble retenu, le scénario de départ à 20 % de conversion et 10 % de revisites évitées représente environ 150 k€/an après abonnement, principalement grâce aux nouveaux contrats. La [vue Direction](https://kaoly-hackathon-2026.vercel.app/) permet de varier ces hypothèses. Le rattrapage de facturation et les kits de pièces en camion sont deux pistes complémentaires à tester pour avancer vers le million. Kaoly pourrait reprendre le carnet, le suivi du parc et les offres récurrentes dans d’autres réseaux européens de maintenance. [Portefeuille](scripts/build_portfolio.py) · [Calcul](src/lib/scenario.ts).

**Offre Ratz proposée.** 490 € HT par mois pour une agence, accès client inclus. En janvier, tester le carnet, le suivi et le planning sur 20 sites pendant 30 jours. Comparer les relevés terminés, les appels, les revisites et les contrats signés à des sites similaires avant d’étendre le service.

Les montants des factures viennent du cas synthétique. Le règlement est simulé. La scène distingue trésorerie, contribution annuelle estimée et économies ponctuelles. Une demande de rappel ouvre un dossier à traiter.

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
