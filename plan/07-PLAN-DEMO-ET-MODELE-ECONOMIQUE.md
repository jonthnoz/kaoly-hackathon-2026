# Ratz · Plan de démo et modèle économique de Brévane

**Décision du 19 décembre 2026.** Ce plan fixe les priorités de la prochaine démo. Le [cadrage initial](01-CADRAGE-PRODUIT-ET-DEMO.md) porte la vision et le [brief jury](06-JURY-RATZ.md) sert aux questions. Le déroulé ci-dessous remplace les chronos précédents.

**Promesse.** Le restaurateur relève sa température gratuitement. Brévane intervient mieux, puis propose un contrat ou une machine entretenue au mois quand le client y gagne. Brévane peut ainsi gagner sa vie en maintenant le froid disponible.

**Règle de priorité.** Garder ce qui simplifie un geste, rend une décision visible ou explique un gain. Un rappel de facture avec un bouton de règlement suffit à montrer le bénéfice. Réserver les calculs détaillés et l’architecture aux questions.

## Ce que le jury doit retenir

| [Barème officiel](../docs/05-judging-and-scoring.md) | Notre choix de démonstration |
|---|---|
| 35 · Clarté et preuve en direct | Un juré scanne, agit et voit le résultat sur un autre écran. La démo fonctionne aussi seul par lien direct. |
| 30 · Valeur métier | Montrer qui gagne du temps, qui paie, combien et pourquoi. Le pilote doit fonctionner avec l’équipe actuelle. |
| 25 · Créativité et vision | Le carnet gratuit ouvre la relation commerciale. La maintenance au mois change la façon dont Brévane gagne de l’argent. |
| 10 · IA et architecture | Expliquer en une phrase le rôle de Claude, des règles et du technicien. Les deux membres savent retrouver la donnée source et expliquer le schéma. |

**Notre pari sur le jury.** Il retiendra davantage une machine qui coûte trop cher et une offre mensuelle compréhensible qu’une succession de tableaux. Sur les trois minutes, protéger les 45 secondes consacrées à cette décision. Si le temps manque, couper le détour par le planning de l’hôtel.

## Démo cible · trois minutes

| Temps | Qui et écran | Geste et message |
|---|---|---|
| 0–15 s | A · [Scène](https://kaoly-hackathon-2026.vercel.app/stage) | « Brévane doit améliorer son résultat de 1 M€ par an, sans embaucher. Et si elle gagnait davantage quand le froid continue de fonctionner ? » Inviter à scanner le cas 1. |
| 15–50 s | B · [Marché Nord](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483?tab=machines&machine=EQ-156841) | Montrer le +12 °C du 5 janvier, puis photographier le thermomètre test à −18 °C. Vérifier la valeur et ajouter « Givre » à la main. Claude lit les chiffres. Le client observe. Le technicien interprète. Si la photo est illisible, saisir directement la valeur. |
| 50–85 s | A · [Planning SAV](https://kaoly-hackathon-2026.vercel.app/equipe) | Montrer le signalement, puis annoncer le changement de dossier. À l’épicerie, 13 ventilateurs sont disponibles. Préparer le retrait et montrer la mise à jour côté client. Sur 43 visites bloquées, 31 ont une pièce dans le réseau. |
| 85–105 s | B · [Mon compte](https://kaoly-hackathon-2026.vercel.app/pass/CLI-14483?tab=compte) | Revenir au restaurant. Montrer le rappel puis « Payer 180,73 € ». Le paiement simulé fait monter la trésorerie seule. Un appel de relance peut être évité. |
| 105–150 s | B · [Vitrine du client CLI-12939](https://kaoly-hackathon-2026.vercel.app/pass/CLI-12939?tab=machines&machine=EQ-138778) | « Sur cette autre machine, neuf pannes en deux ans. Que coûte la poursuite des réparations ? » Comparer la dépense évitable au loyer avec entretien. Demander une étude. A montre la demande côté agence. |
| 150–180 s | A · [Direction, en bas de l’accueil](https://kaoly-hackathon-2026.vercel.app/) | Faire varier une hypothèse de conversion. Montrer la contribution annuelle, le reste à atteindre et la trésorerie séparée. Conclure par le pilote proposé et la décision à prendre après 30 jours. |

Le rappel de facture, la qualification commerciale et la projection complète sont des objectifs de réalisation. Avant la répétition, retirer du discours tout geste indisponible. Garder l’hôtel, le suivi GPS, les plaques gaz et le détail des coûts pour les deux minutes de questions.

## Travail à réaliser, dans l’ordre

### P0 · Rendre le nouveau modèle convaincant

- [ ] **A — Chiffrer les cinq leviers.** Rapprocher contrats, factures, devis et interventions. Pour chaque ligne, conserver un volume, une hypothèse de conversion et une marge unitaire. Écarter les doublons par client et machine.
- [ ] **B — Montrer le choix du client.** Une seule carte compare le coût annuel évitable, le loyer entretien inclus et l’écart annuel. Un bouton « Demander une étude ». Conserver l’option de réparer si le remplacement ne se justifie pas.
- [ ] **A + B — Fermer la boucle.** La demande apparaît dans l’agence avec le dossier et la prochaine action. Aucun revenu au clic. Montrer l’effet d’une signature uniquement dans la simulation clairement identifiée.

**Cas à vérifier avant de le retenir.** La vitrine EQ-138778 affiche 138 €/mois, soit 1 656 €/an, contre 2 410 € de réparations et d’énergie potentiellement évitées. Gain client estimé de 754 €/an. Le [calcul actuel](../scripts/etl_build_data.py) utilise des forfaits. Comparer aux factures avant de présenter ces valeurs. Au premier calcul, seules 87 des 5 589 machines proposées couvrent le loyer par les économies estimées. Chez Marché Nord, le surcoût de 812 €/an justifie de garder cette machine pour la prévention.

### P1 · Relier chaque geste à son impact

| Levier validé | Ce qu’on montre ou estime |
|---|---|
| Nouveaux contrats | Carnet gratuit puis offre d’entretien adaptée. Parmi les 1 866 clients sans contrat actif ayant au moins trois pannes en 2026, exclure les renouvellements et les contrats déjà inclus dans un remplacement. |
| Froid-as-a-Service | Le partenaire envisagé achète la machine et la loue au client. Isoler la marge de vente ponctuelle, puis la part annuelle de service après coûts. Vérifier la part réellement reversée à Brévane. |
| Renouvellements | 223 contrats échus, 306 260 € HT/an. À 20 % du montant reconquis et 65 % de marge, environ 39 814 €/an avant abonnement. Hypothèses modifiables. |
| Productivité | Retraits préparés, notifications de visite et de facture. Estimer simplement les appels et trajets évitables. Le temps libéré reste en heures sauf économie de coût démontrable. |
| Contrôles réglementaires | 1 854 dossiers lyonnais à compléter. Ne compter que les contrôles dus, réalisables et facturables hors contrat, après coûts. |

- [ ] **B — Rappel et paiement.** Réutiliser le bouton existant. Une notification dans la fiche renvoie à la bonne facture et disparaît après règlement simulé. Aucun envoi réel. Une relance évitée par paiement autonome suffit comme hypothèse illustrative.
- [ ] **A — Vue direction.** Montrer un scénario central, un réglage simple et le solde jusqu’au million. Préparer les variantes prudente et ambitieuse pour les questions. Séparer marge annuelle, économies ponctuelles et encaissements du premier semestre. Ne pas annualiser mécaniquement la semaine de démo.
- [ ] **A — Coût de l’offre.** Distinguer le pilote Ratz proposé à Brévane (490 € HT par mois, une agence, 20 sites) du loyer payé par le restaurateur au partenaire. Garder en réserve le coût IA par millier de lectures, l’hébergement et le support. Les montants proposés restent à valider.

**Critère de sortie.** On peut expliquer d’où vient chaque euro affiché et combien il reste à trouver. Le [comité de direction](../data/documents/cr_codir_2026-11-19.md) demande un plan avant le 30 juin 2027, de la trésorerie dès le premier semestre, sans embauche et avec accord au-delà de 10 k€ d’investissement. L’objectif du million guide le scénario.

### P2 · Répéter puis livrer

- [ ] **A + B — Tester sur deux téléphones en 4G.** Une photo lisible, une photo blanche, un retrait et un paiement simultanés. Vérifier l’affichage partagé et l’absence de double crédit. Préparer les liens directs et une fiche déjà ouverte en secours.
- [ ] **A + B — Deux répétitions de 3 min et 2 min de questions.** Premier passage sans interruption, second avec photo ratée et objection sur la rentabilité. Chaque membre doit pouvoir expliquer la décision de l’autre. Relancer le jury simulé sur le scénario final.
- [ ] **B — Vidéo après stabilisation.** Captures réelles, transitions sobres, voix Edge TTS, sous-titres et copie locale. La démo interactive est déjà un format accepté. Si le temps manque, préserver le direct.
- [ ] **A — Finaliser.** Synchroniser les branches, vérifier la production et le README, actualiser le schéma, lancer le contrôle officiel et figer la version présentée.
- [ ] **Ratz — Soumettre avant 17 h 30, heure de Paris.** Nom, dépôt public, application sans connexion, démo et schéma IA séparé. Viser 17 h 20. [Règlement](../docs/04-rules-and-submission.md) · [BuilderBase](https://builderbase.com/event/kaoly-hackathon).

Répartition A/B proposée pour travailler en parallèle. Le périmètre s’arrête aux gestes utiles à la démonstration. Les intégrations bancaires, notifications externes, accords de financement et écritures ERP restent à présenter comme prochaines étapes.
