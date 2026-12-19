import type { LogoState } from "@/components/Logo";

/**
 * La visite guidée de la démo : une seule histoire, de bout en bout, sur les 3 écrans.
 * Chaque étape dit sur quel écran elle se joue ; « Suivant » y emmène si besoin.
 */
export const SCREENS = {
  agence: { href: "/equipe", label: "Tableau de bord" },
  releves: { href: "/pass/CLI-15663?tab=machines", label: "Client" },
  visite: { href: "/pass/CLI-15663?tab=visite", label: "Client" },
  tech: { href: "/tech/CLI-15663/PLAN-2026-0007", label: "Technicien" },
} as const;
export type Screen = keyof typeof SCREENS;

export const PHASES = [
  "Le problème",
  "Le client signale",
  "L'agence voit et agit",
  "Le technicien part",
  "Le client suit en direct",
  "Réparé et confirmé",
  "Les résultats",
] as const;

export type StoryStep = {
  screen: Screen;
  /** Numéro de phase (1 à 7). */
  phase: number;
  /** Élément(s) à montrer : le premier trouvé et visible est utilisé ; sinon la carte est centrée. */
  target?: string[];
  title: string;
  text: string;
  /** Humeur de Glaçon, la mascotte qui présente. */
  mood: LogoState;
  /** Le présentateur doit cliquer l'élément montré (il reste cliquable). */
  act?: boolean;
  /** Passe tout seul à l'étape suivante quand cet élément apparaît. */
  advanceWhen?: string;
};

const g = (...names: string[]) => names.map((n) => `[data-guide="${n}"]`);

export const STORY: StoryStep[] = [
  // 1 · Le problème
  {
    screen: "agence", phase: 1, mood: "alert",
    title: "Brévane doit trouver 1 M€",
    text: "Brévane, 150 salariés, est sous la protection du tribunal. Elle doit gagner 1 million d'euros de plus par an.",
  },
  {
    screen: "agence", phase: 1, mood: "idle", target: g("kpis"),
    title: "L'objectif, suivi en direct",
    text: "Ces compteurs montrent ce que l'outil rapporte. Suivons un dépannage pour les voir monter.",
  },
  // 2 · Le client signale
  {
    screen: "releves", phase: 2, mood: "idle", target: g("pass-header"),
    title: "Le téléphone du restaurateur",
    text: "Rien à installer : il scanne le QR code collé sur son frigo, et sa fiche s'ouvre.",
  },
  {
    screen: "releves", phase: 2, mood: "thinking", target: g("reading", "pass-main"), act: true,
    title: "Un relevé en 10 secondes",
    text: "Il tape la température ou photographie l'écran du frigo : l'IA lit le chiffre. Cliquez ici pour essayer.",
  },
  // 3 · L'agence voit et agit
  {
    screen: "agence", phase: 3, mood: "live", target: g("queue"),
    title: "Le signalement arrive ici",
    text: "Chaque alerte des restaurants arrive en direct dans cette file. La plus urgente est en haut.",
  },
  {
    screen: "agence", phase: 3, mood: "idle", target: ['tr[data-ref="CLI-15663"]', ...g("queue-row")], act: true, advanceWhen: '[data-guide="drawer"]',
    title: "Ouvrez le dossier",
    text: "Cliquez sur la ligne Épicerie Express : son dossier s'ouvre à droite.",
  },
  {
    screen: "agence", phase: 3, mood: "idle", target: g("action", "drawer"), act: true,
    title: "L'action recommandée",
    text: "Froid-Pass propose quoi faire : ici, réserver la pièce pour le technicien. Cliquez sur le bouton vert.",
  },
  // 4 · Le technicien part
  {
    screen: "tech", phase: 4, mood: "idle", target: g("tech-brief", "tech-drive"),
    title: "Sa fiche de départ",
    text: "Quand, où, quelle machine, quelle pièce : 4 lignes, à lire ou à écouter.",
  },
  {
    screen: "tech", phase: 4, mood: "idle", target: g("tech-action"), act: true, advanceWhen: '[data-guide="tech-drive"]',
    title: "Un seul gros bouton",
    text: "Cliquez « J'accepte la mission », puis « La pièce est dans le camion », puis « Je pars ».",
  },
  {
    screen: "tech", phase: 4, mood: "live", target: g("tech-drive", "tech-progress"),
    title: "Le mode conduite",
    text: "L'heure d'arrivée s'affiche et la position est partagée. L'arrivée se détecte toute seule à moins de 150 m.",
  },
  // 5 · Le client suit en direct
  {
    screen: "visite", phase: 5, mood: "live", target: g("trip"),
    title: "Il suit son technicien",
    text: "Comme une livraison : la carte, l'heure d'arrivée et chaque étape. Plus besoin d'appeler l'agence.",
  },
  // 6 · Réparé et confirmé
  {
    screen: "tech", phase: 6, mood: "idle", target: g("tech-action"), act: true,
    title: "Terminer l'intervention",
    text: "Cliquez « Je suis arrivé », puis « C'est réparé ».",
  },
  {
    screen: "visite", phase: 6, mood: "done", target: g("trip-confirm", "trip"), act: true,
    title: "« Tout fonctionne ? »",
    text: "Le restaurateur confirme d'un geste. C'est ajouté à l'historique de la machine.",
  },
  // 7 · Les résultats
  {
    screen: "agence", phase: 7, mood: "live", target: g("kpis"),
    title: "Les chiffres ont bougé",
    text: "Chaque action fait monter le gain par an et l'argent récupéré, en direct.",
  },
  {
    screen: "agence", phase: 7, mood: "idle", target: g("direction"), act: true,
    title: "Le volet Direction",
    text: "Cliquez ici : finances, coût de l'IA et simulateur pour atteindre 1 M€ par an.",
  },
  {
    screen: "agence", phase: 7, mood: "done",
    title: "Tout est relié",
    text: "Client, agence et technicien voient la même chose au même moment. Fin de la visite, merci !",
  },
];
