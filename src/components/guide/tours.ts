import { DEMO_CLIENT, DEMO_TECH } from "@/components/nav/DemoTabs";

/** Une étape du guide : un élément à montrer (sélecteur CSS, facultatif), un titre et une ou deux phrases. */
export type GuideStep = { target?: string; title: string; text: string };

export type Tour = {
  /** Élément attendu avant de lancer le guide automatiquement (la page a fini de charger). */
  readyOn: string;
  steps: GuideStep[];
  /** Dernière étape : bouton pour passer à l'écran suivant de la démo. */
  next?: { href: string; label: string };
};

const g = (name: string) => `[data-guide="${name}"]`;

export const TOURS = {
  dashboard: {
    readyOn: g("queue"),
    steps: [
      {
        title: "Bienvenue sur Froid-Pass",
        text: "Voici le poste de l'agence Brévane. Tout ce qui se passe chez les restaurants et sur la route arrive ici, en direct.",
      },
      {
        target: g("queue"),
        title: "La file des signalements",
        text: "Chaque signalement des restaurants arrive ici dès qu'il est envoyé. Le plus urgent est toujours en haut.",
      },
      {
        target: g("queue-row"),
        title: "Ouvrez un dossier",
        text: "Cliquez une ligne : le dossier s'ouvre avec l'action à faire, par exemple « Réserver la pièce pour le technicien ».",
      },
      {
        target: g("techs"),
        title: "Les techniciens",
        text: "Qui est en route, son heure d'arrivée et sa position sur la carte. Plus bas, les interventions prévues.",
      },
      {
        target: g("kpis"),
        title: "Les résultats",
        text: "Ces chiffres bougent à chaque action : urgences, techniciens en route, argent gagné et récupéré.",
      },
      {
        target: g("tabs"),
        title: "La suite : le restaurateur",
        text: "Passez à l'onglet Client pour voir le téléphone du restaurant. Tout est relié : une action ici s'affiche là-bas en quelques secondes.",
      },
    ],
    next: { href: DEMO_CLIENT, label: "Voir l'écran Client" },
  },
  client: {
    readyOn: g("pass-header"),
    steps: [
      {
        target: g("pass-header"),
        title: "Le téléphone du restaurateur",
        text: "Rien à installer : il scanne le QR code collé sur sa machine et sa fiche s'ouvre.",
      },
      {
        target: g("trip"),
        title: "Le technicien, comme une livraison",
        text: "Mission acceptée, pièce chargée, en route avec la carte et l'heure d'arrivée, puis réparé. Tout se met à jour tout seul.",
      },
      {
        target: g("tab-machines"),
        title: "Un relevé en 10 secondes",
        text: "Il prend en photo l'écran de température de son frigo. L'IA lit le chiffre et prévient l'agence si ça chauffe.",
      },
      {
        target: g("tab-compte"),
        title: "Mon compte",
        text: "Ses factures, son contrat et l'historique de ses machines, au même endroit.",
      },
      {
        target: g("tabs"),
        title: "La suite : le technicien",
        text: "Passez à l'onglet Technicien et appuyez sur « J'accepte la mission » : vous verrez ce suivi avancer ici.",
      },
    ],
    next: { href: DEMO_TECH, label: "Voir l'écran Technicien" },
  },
  tech: {
    readyOn: g("tech-header"),
    steps: [
      {
        target: g("tech-header"),
        title: "Le téléphone du technicien",
        text: "Une seule mission à l'écran, rien d'autre à chercher.",
      },
      {
        target: g("tech-progress"),
        title: "Où en est la mission",
        text: "Les étapes, de l'acceptation à la réparation. Chacune s'affiche aussitôt chez le client et à l'agence.",
      },
      {
        target: g("tech-brief"),
        title: "La fiche de départ",
        text: "Quand, où, quelle machine, quelle pièce prendre : 4 lignes, à lire ou à écouter. Sur la route, elle devient un mode conduite.",
      },
      {
        target: g("tech-action"),
        title: "Un seul gros bouton",
        text: "J'accepte, la pièce est dans le camion, je pars, je suis arrivé, c'est réparé. L'arrivée se détecte toute seule à moins de 150 m.",
      },
      {
        target: g("tabs"),
        title: "Retour à l'agence",
        text: "Revenez au Tableau de bord : la file et les chiffres ont bougé. « Recommencer la mission » remet cette démo à zéro.",
      },
    ],
    next: { href: "/equipe", label: "Voir le Tableau de bord" },
  },
} satisfies Record<string, Tour>;

export type TourName = keyof typeof TOURS;
