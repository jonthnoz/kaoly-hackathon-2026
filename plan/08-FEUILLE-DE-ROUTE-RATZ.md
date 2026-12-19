# Ratz · Prochaines étapes produit et modèle économique

**Plan de travail du binôme · 19 décembre 2026.** Ce fichier fait référence pour les tâches et leur ordre. Le [plan 07](07-PLAN-DEMO-ET-MODELE-ECONOMIQUE.md) sert à répéter la présentation. Le [cadrage initial](01-CADRAGE-PRODUIT-ET-DEMO.md) explique le pari commercial.

**But.** Donner au restaurateur un cahier de températures gratuit, utile chaque jour. Permettre à Brévane de mieux intervenir et de proposer une maintenance récurrente ou un remplacement financé quand le client y gagne.

## Avancement de la branche track-a/routine

- [x] **Routine client.** Relevé quotidien ou hebdomadaire, photo ou saisie, historique replié. Un écart confirmé apparaît dans le suivi du parc. L’agence reste responsable de toute intervention.
- [x] **Compte et agence.** Paiement simulé, entretien, location et rappels reliés au suivi. Sur deux sessions mobiles locales, le rappel de Rungis est apparu en agence et la facture de 180,73 € a disparu du second écran.
- [x] **Direction.** Le [simulateur](../src/lib/scenario.ts) et ses hypothèses sont figés. Retenir environ 150 k€/an projetés. Le détail reste disponible dans l’application. Le [contre-interrogatoire](06-JURY-RATZ.md) couvre capacité, financement, adoption et part du million.
- [ ] **Fusion différée avec Aymane.** La simulation avec `binome-b/ux-clair` à `9f1067c` signale quatre conflits. Conserver les libellés et pictogrammes de B en préservant les actions partagées dans `api/state/route.ts`, les hypothèses dans `Home.tsx`, le rappel dans `PassApp.tsx` et le relevé prioritaire dans `TabMachines.tsx`.
- [ ] **Après rapprochement des UI.** Rejouer le conflit de l’hôtel avec et sans avis Claude, le retrait de l’épicerie et le suivi avec et sans GPS. Tester deux vrais téléphones en 4G, le thermomètre et la photo blanche. Vérifier la lisibilité des compteurs depuis le fond de salle.
- [ ] **Pilote.** Une agence, 20 sites, 30 jours. Mesurer les appels et revisites par 100 interventions, les contrats signés et la charge des tournées. Relever les consommations IA et le temps de support avant extension.

## P2 · Préparer la livraison une fois le produit stable

- [ ] Répéter deux fois le [parcours de trois minutes](07-PLAN-DEMO-ET-MODELE-ECONOMIQUE.md) avec deux minutes de questions.
- [ ] Après stabilisation, produire la vidéo à partir de captures réelles, avec transitions, voix Edge TTS, sous-titres et copie locale. Conserver la démo interactive si le délai est court.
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
