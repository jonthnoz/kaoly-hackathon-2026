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
    title: "Gagner sa vie quand le froid fonctionne",
    text: "Brévane vise 1 M€ de résultat annuel supplémentaire. Suivez un dépannage, puis découvrez comment le carnet gratuit ouvre la voie aux contrats d’entretien.",
  },
  {
    screen: "releves", phase: 2, mood: "idle", target: g("reading", "pass-main"), act: true, advanceWhen: '[data-guide="photo"]',
    title: "Le relevé du client",
    text: "Après le scan du QR, le restaurateur ouvre son relevé du jour. Cliquez sur « Faire mon relevé du jour ».",
  },
  {
    screen: "releves", phase: 2, mood: "idle", target: g("photo"), act: true, advanceWhen: '[data-guide="photo-analyzing"], [data-guide="photo-done"]',
    title: "Une photo suffit",
    text: "Il photographie l’afficheur du frigo. Cliquez et choisissez une photo : c’est moi, Glaçon, qui lis le chiffre !",
  },
  {
    screen: "releves", phase: 2, mood: "thinking", target: g("photo-card"), advanceWhen: '[data-guide="photo-done"]',
    title: "Je lis l’afficheur…",
    text: "Je regarde la photo et je trouve la température. Quelques secondes, rien à taper.",
  },
  {
    screen: "releves", phase: 2, mood: "done", target: g("save-reading", "photo-card"), act: true,
    title: "Vérifier et enregistrer",
    text: "Voilà le chiffre que j’ai lu : le restaurateur vérifie puis enregistre. Pas de photo ? Saisissez −5 °C pour signaler l’écart.",
  },
  {
    screen: "agence", phase: 3, mood: "idle", target: ['tr[data-ref="CLI-15663"]'], act: true, advanceWhen: '[data-guide="drawer"]',
    title: "Une visite est déjà prévue",
    text: "Ouvrez le dossier Épicerie Express. L’agence voit les écarts confirmés et peut préparer la visite.",
  },
  {
    screen: "agence", phase: 3, mood: "idle", target: g("action", "drawer"), act: true,
    title: "L'action recommandée",
    text: "Le dépôt a 13 ventilateurs. Réservez la pièce pour Maxime. Si elle est déjà réservée, poursuivez.",
  },
  // 4 · Le technicien part
  {
    screen: "tech", phase: 4, mood: "idle", target: g("tech-brief", "tech-drive"), act: true,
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
    text: "Avec le GPS, le client voit le trajet. Sans GPS, il reçoit les étapes de la visite.",
  },
  // 5 · Le client suit en direct
  {
    screen: "visite", phase: 5, mood: "live", target: g("trip"),
    title: "Il suit son technicien",
    text: "L’épicerie suit la mission sans appeler le SAV.",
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
    text: "Le client confirme la remise en service. L’agence voit sa réponse.",
  },
  // 7 · Les résultats
  {
    screen: "agence", phase: 7, mood: "live", target: g("kpis"),
    title: "Une revisite en moins ?",
    text: "Réserver la pièce représente 95 € d’économie ponctuelle estimée. Les paiements et les renouvellements ont leurs propres compteurs.",
  },
  {
    screen: "agence", phase: 7, mood: "idle", target: g("direction"), act: true,
    title: "Le volet Direction",
    text: "Ouvrez Direction. Faites varier l’adoption et les revisites évitées pour estimer le résultat annuel.",
  },
  {
    screen: "agence", phase: 7, mood: "done",
    title: "Et si on évitait la prochaine panne ?",
    text: "À Rungis, neuf pannes en deux ans. Comparez les réparations à la location avec entretien, ou explorez un autre cas.",
  },
];
