# Ratz · Prochaines étapes produit et modèle économique

**Plan de travail du binôme · 19 décembre 2026.** Ce fichier fait référence pour les tâches et leur ordre. Le [plan 07](07-PLAN-DEMO-ET-MODELE-ECONOMIQUE.md) sert à répéter la présentation. Le [cadrage initial](01-CADRAGE-PRODUIT-ET-DEMO.md) explique le pari commercial.

**But.** Donner au restaurateur un cahier de températures gratuit, utile chaque jour. Permettre à Brévane de mieux intervenir et de proposer une maintenance récurrente ou un remplacement financé quand le client y gagne.

**À démarrer ensemble dès maintenant.** A compare le coût des pannes et celui du remplacement sur deux machines. B met le rappel de facture à portée d’un geste et reprend la carte de remplacement existante. Les deux conviennent du contenu minimal de la demande commerciale avant de la relier à l’agence.

## Ce qui est acquis et ce qui change avec la branche UX

| Acquis à conserver | Conséquence pour la suite |
|---|---|
| Le QR du cas 1 ouvre la bonne machine. Claude lit uniquement les chiffres. La saisie manuelle et l’observation facultative restent disponibles. | Ne pas relancer un chantier de diagnostic photo. Le technicien interprète les symptômes saisis. |
| La branche `binome-b/ux-clair` ajoute des pictogrammes, remonte les machines à surveiller et simplifie les mots. L’accueil montre le parcours en quatre étapes. Les compteurs, le fil d’activité et les étapes de suivi mettent en évidence chaque changement. | B réutilise la liste, la fiche et le bouton de rappel. Vérifier la lisibilité sur téléphone. Éviter un nouvel écran d’accueil ou un second catalogue. |
| Le planning détecte les pièces en stock et les conflits. Le client voit le retrait demandé. La fiche de départ et le suivi existent. | A vérifie un vrai arbitrage assisté par Claude. B vérifie le passage entre les trois appareils. Garder les tâches commerciales hors du planning du technicien. |
| Paiement simulé, renouvellement, demande de rappel et état partagé existent. La direction peut déjà simuler les renouvellements. | Relier la notification à la facture, traiter les demandes de rappel et étendre le calcul existant aux cinq leviers. |
| Schéma IA, README, questions du jury et démo interactive disponibles. | Les actualiser une fois les parcours stabilisés. La nouvelle vidéo reste en pause jusque-là. |

## P0 · Valider et rendre utilisable le nouveau modèle

### 1. Choisir les clients auxquels l’offre profite · A

- [ ] Rapprocher les [interventions](../data/interventions), [contrats](../data/contrats), [factures](../data/finance) et [devis](../data/commerce) par client et équipement. Distinguer une réparation facturée de plusieurs passages sur la même panne. Si une facture est impossible à attribuer, garder une estimation explicitement signalée.
- [ ] Comparer la vitrine Inoxa EQ-138778 et la chambre froide EQ-156841. Sur la vitrine, le modèle actuel donne 2 410 € évitables contre 1 656 € de loyer annuel. Sur la chambre froide, le remplacement coûte 812 € de plus par an. Vérifier notamment ce que couvre déjà le contrat et ce que le client paie réellement.
- [ ] Reprendre les hypothèses du [calcul des offres](../scripts/etl_build_data.py). Vérifier durée, loyer, installation, part du financeur, coût du service et marge revenant à Brévane. Écarter une prime non confirmée. Ne retenir aucune marge de financement sans expliquer son origine.
- [ ] Recalculer le nombre de cas pertinents. Le filtre actuel propose 5 589 machines sur 28 580. Seules 87 couvrent le loyer dans cette première estimation. Exclure les équipements hors périmètre froid et compter aussi les clients distincts.

**Livrable pour B.** Deux dossiers vérifiés, avec identifiant, coût annuel évitable, loyer entretien inclus, écart annuel signé et motif du conseil. Un exemple justifie le remplacement et l’autre incite à entretenir. Si la vitrine ne tient pas après rapprochement, vérifier la machine à glaçons EQ-242112 avant de changer d’exemple.

### 2. Transformer un besoin en action commerciale · B puis A + B

- [ ] **B · Acquisition.** Pour un client sans contrat qui appelle souvent, proposer une étude de maintenance depuis sa fiche. Réutiliser la demande de rappel. Pour un contrat échu, conserver le renouvellement existant.
- [ ] **B · Remplacement.** Dans « Étudier un remplacement », montrer le prix mensuel, le service inclus et le gain ou surcoût annuel. Si la réparation reste préférable, le dire. Garder un seul bouton pertinent.
- [ ] **A · Agence.** Distinguer demande de maintenance et demande de remplacement. Faire remonter le client, la machine, le motif et la prochaine action dans la vue existante. Le chargé de clientèle peut retrouver les rappels à traiter puis les marquer traités.
- [ ] **A + B · Essai.** Envoyer une demande depuis un téléphone et la retrouver côté agence après rechargement. Aucun revenu au clic. Réserver la signature au simulateur tant qu’il n’y a pas de vente réelle.

### 3. Supprimer une relance inutile · B, en parallèle de l’analyse A

- [ ] Ajouter une notification dans la fiche qui ouvre directement la facture échue. Utiliser le bouton de paiement existant. Après règlement simulé, faire disparaître le rappel sur les autres appareils et empêcher un second encaissement de la même facture.
- [ ] Tester sur la facture de 180,73 €. Le montant va en trésorerie uniquement. Une relance potentiellement évitée suffit comme estimation. Appliquer le même principe au rendez-vous si le temps le permet.

## P1 · Chiffrer le redressement et prouver le fonctionnement interne

### 4. Étendre le simulateur Direction · A

- [ ] Calculer un scénario central à partir des exports et de quelques hypothèses visibles. Conserver un réglage simple. Préparer les variantes prudente et ambitieuse pour les questions.

| Levier validé | Calcul à effectuer | Double compte à éviter |
|---|---|---|
| Nouveaux contrats | Partir des 1 866 clients sans contrat actif ayant au moins trois pannes en 2026. Appliquer conversion et marge annuelle de service après coûts. | Retirer les renouvellements et équipements dont l’entretien est inclus dans la location. |
| Froid-as-a-Service | Machines pertinentes × adoption × marge annuelle nette de maintenance. Chiffrer à part la vente initiale financée par le partenaire. | Distinguer loyer versé au financeur, encaissement de la vente et profit Brévane. |
| Renouvellements | 223 contrats, 306 260 € HT/an. À 20 % du montant reconquis et 65 % de marge, environ 39 814 €/an avant abonnement. | Conserver ces deux taux comme hypothèses modifiables. |
| Productivité | Estimer appels, heures et trajets évitables. Comparer les revisites sur une période représentative. | Valoriser seulement les coûts réellement évitables. Le temps libéré reste une capacité de travail. |
| Contrôles gaz | Sur 1 854 dossiers incomplets à Lyon, identifier les contrôles dus, réalisables et facturables hors contrat. Déduire leur coût. | Une plaque complétée ne prouve ni contrôle effectué ni revenu annuel. |

- [ ] Afficher contribution annuelle nette, écart au million et trésorerie du premier semestre séparément. Isoler les gains ponctuels. Comparer le volume de missions requis à la capacité disponible sans recrutement. Présenter l’écart si la cible reste hors d’atteinte.
- [ ] **Décision de direction.** Identifier le premier levier à lancer en janvier et le volume de conversions nécessaire. Respecter les [contraintes du comité de direction](../data/documents/cr_codir_2026-11-19.md), dont l’accord requis au-delà de 10 k€ d’investissement et le plan à remettre avant le 30 juin 2027.

### 5. Vérifier les décisions et la continuité terrain · A + B

- [ ] **A · Hôtel.** Tester Claude sur le conflit de 10 h. Montrer les disponibilités calculées, le rapport cité, l’avis facultatif et la validation du planificateur. Vérifier que la recommandation locale reste exploitable si Claude ne répond pas.
- [ ] **B · Épicerie.** Vérifier que le retrait préparé côté agence arrive sur la bonne mission, puis que le client voit la progression. Tester le suivi sur téléphone avec et sans GPS.
- [ ] **A + B · Essai 4G.** Deux téléphones, photo lisible puis blanche, saisie manuelle, retrait et paiement simultanés. Vérifier l’état partagé. Depuis le fond de la salle, relier chaque action au bon compteur, même une fois l’animation terminée. Corriger d’abord ce qui bloque ou induit en erreur.

### 6. Établir le prix du service et son coût · A

- [ ] Séparer les deux offres. Le restaurateur accède au carnet gratuitement et peut souscrire un service à Brévane. Ratz propose à Brévane un pilote de 30 jours pour une agence sur 20 sites, à 490 € HT par mois, prix à valider.
- [ ] Relever les consommations de quelques lectures et avis Claude. Comparer au budget indicatif de 6 $ pour 1 000 photos et 1 $ pour 100 avis. Ajouter hébergement, support et mise en service. Estimer combien de revisites évitées ou contrats gagnés couvrent l’abonnement.
- [ ] Prévoir un bilan du pilote sur les relevés terminés, appels et revisites par 100 interventions, devis acceptés et marge. Comparer à des sites similaires. Suivre la prévention sur une durée plus longue.

## P2 · Préparer la livraison une fois le produit stable

- [ ] Relancer GPT-6.2-Sol en jury sur les deux offres, l’adoption, les marges et les preuves. Corriger les affirmations fragiles. Répéter deux fois le [parcours de trois minutes](07-PLAN-DEMO-ET-MODELE-ECONOMIQUE.md) avec deux minutes de questions.
- [ ] Actualiser README, schéma et script. Après stabilisation, produire la vidéo à partir de captures réelles, avec transitions, voix Edge TTS, sous-titres et copie locale. Conserver la démo interactive si le délai est court.
- [ ] Synchroniser les branches, vérifier la production et le contrôle officiel. Figer la version présentée. Ratz garde l’envoi des cinq éléments sur BuilderBase, visé à 17 h 20 avant la clôture à 17 h 30.

**Si le temps se resserre.** Protéger le comparatif de remplacement, la demande visible en agence, le rappel de facture et la synthèse économique. Garder les variantes financières dans les notes. Reporter les notifications externes, les intégrations ERP et bancaires et toute nouvelle interface qui ne sert pas ces actions.

## Revue transversale · appliquer le même principe à tous les métiers

**Une situation, une action principale, un résultat visible.** Partir de la tâche qui revient le plus souvent. Placer l’exception et les preuves à un geste. Les exemples ci-dessous orientent l’exécution des lots précédents.

| Situation constatée | Décision produit | Preuve à montrer |
|---|---|---|
| Boulanger en ouverture, même avec une visite prévue | Le relevé du jour ou de la semaine arrive en premier. La fréquence vient du site, les contrats exportés ne la précisent pas. L’historique reste replié. | Enregistrer puis passer au frigo suivant sans créer de rendez-vous. |
| Restaurateur avec une échéance | Ouvrir la facture concernée avant le détail des couvertures. | Un paiement fait disparaître le rappel, même sur un autre appareil. |
| Client qui attend le technicien | Mettre en avant la prochaine étape et l’heure utile. Regrouper les interventions passées derrière « Historique ». | Une seule progression, actualisée par le terrain. |
| Planificateur et technicien | Montrer d’abord le blocage et la décision à prendre, puis la pièce et le point de retrait. Reléguer les preuves, le GPS et les explications au bon moment. | Le planificateur prépare, le technicien confirme, le client voit l’avancement. |
| Responsable du parc | Centraliser les écarts, demandes et remplacements économiquement pertinents. Séparer le traitement d’une anomalie du démarchage commercial. | Une machine à examiner peut être suivie sans afficher une vente après chaque relevé. |
| Direction et jury | Ouvrir sur un cas favorable puis sur la contribution nette des cinq leviers. Présenter les hypothèses au-dessous, avec un cas où conserver la machine reste préférable. | Même calcul dans le README, l’application et le pitch. Séparer gain client, marge Brévane et trésorerie. |
| Review et livraison | Vérifier les affirmations contre le dernier commit et la production. | Le commit a83ef1d était déjà intégré par la PR 15. Un commentaire antérieur au déploiement ne crée pas une tâche. |

**Correction de la base économique.** Pour EQ-138778, les factures rattachées représentent 2 923 € HT dont 145 € de contrôle. Les 2 778 € de dépannage et revisite sur les deux exercices donnent une base de 1 389 €/an. Avec 520 € d’énergie estimée et 1 656 € de loyer annuel, le gain indicatif devient **253 €/an** si ces réparations sont évitées. Cette comparaison remplace les 754 € du forfait initial. Aucun calendrier de gains mensuels n’est observé.
