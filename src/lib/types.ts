import type { Rhythm } from "./routine";
/**
 * Contrat TypeScript partagé (Binôme A <-> Binôme B) — FROID-PASS (Brévane 2.0)
 * Toute donnée est issue de scripts/etl_build_data.py sur les 48 Mo bruts de data/.
 */

export type Agence = "Gennevilliers" | "Vénissieux";

export type FgasStatus =
  | "OK"
  | "OVERDUE"
  | "NEVER_CHECKED"
  | "MISSING_CHARGE"
  | "EXEMPT";

export interface MetricWithDefinition {
  label: string;
  value: string;
  numericValue?: number;
  definition: string;
  source: string;
}

export interface MythVsRealityItem {
  id: string;
  actor: string;
  myth: string;
  reality: string;
  definition: string;
  source: string;
}

export interface HeroHighlight {
  heroNumber: 1 | 2 | 3 | 4;
  clientRef: string;
  name: string;
  city: string;
  agence: Agence;
  tag: string;
  defaultTab: "visite" | "machines" | "compte";
  headline: string;
  subline: string;
  keyFacts: string[];
}

export interface OverviewData {
  generatedAt: string;
  exportDate: string; // "2026-12-01"
  counts: {
    rawClientsTotal: number; // 5381
    rawClientsIdf: number; // 4152
    rawClientsLyon: number; // 1229
    clientsTotal: number; // 5291, dont 124 sans SIRET
    uniqueSiretsTotal: number; // 5167
    uniqueSiretsActive: number; // 4857
    duplicateIdfRows: number; // 53
    duplicateCrossBranch: number; // 37
    equipmentsTotal: number; // 28580
    r404aCount: number; // 8781
    r404aOver40tCount: number; // 1117
    lemonMachinesCount: number; // 1051
    lyonMissingChargeCount: number; // 1854
    lyonMissingChargePct: number; // 37.6
    liveVisitsTotal: number; // 190
    liveStuckPartsTotal: number; // 43
    liveStuckPartsInStock: number; // 31
    liveDoubleBookingsSlots: number; // 20
    liveDebtorVisits: number; // 35
    liveDebtorOverdueTtc: number; // 55103
    expiredExpressContracts: number; // 223
    expiredExpressArrHt: number; // 306260
    overdueInvoicesTtc: number; // ~1.94M
    unpaidInvoicesTtc: number; // ~3.44M
    zeroReminderUnpaidCount: number; // 2411
    noContractRepeatClientsGe3: number; // 1862
    lyonBillingDisputes: number; // 421
    warrantyClaimableLive60dEur: number; // 4722
    warrantyClaimableLive60dCount: number; // 18
  };
  metrics: {
    ftfrParisPct: MetricWithDefinition;
    ftfrLyonPct: MetricWithDefinition;
    revisitRatioParisPct: MetricWithDefinition;
    revisitRatioLyonPct: MetricWithDefinition;
    aircallFollowupPct: MetricWithDefinition;
    weakSignalVsHardP1: MetricWithDefinition & { numericValue: number; hardP1Pct: number };
    savTempExit: MetricWithDefinition;
  };
  tribunalTargets: {
    deadline: string; // "2027-06-30"
    recurringResultTargetEurYr: number; // 1000000
    noHireNoFire: boolean;
    capexLimitEur: number; // 10000
    potentialCashPoolEur: number; // Impayés échus + garanties
    savCallsAvoidableYr: number; // Appels suivi_intervention annuels
  };
  mythsVsReality: MythVsRealityItem[];
  heroes: HeroHighlight[];
}

export interface ClientSummary {
  clientRef: string;
  aliases: string[]; // ex. ["CLI-30071", "411LY0202"] si doublon SIRET
  siret: string;
  name: string;
  city: string;
  postalCode: string;
  segment: string;
  agence: Agence;
  active: boolean;
  contractStatus: "actif" | "échu non renouvelé" | "résilié" | "aucun";
  contractFormule: string | null;
  machinesCount: number;
  overdueTtc: number;
  breakdowns24m: number;
  hasLiveVisit: boolean;
  hasStuckPartInStock: boolean;
  hasLemonOrR404a: boolean;
  missingFgasCount: number;
  heroNumber: 1 | 2 | 3 | 4 | null;
  bucket: string; // chunk file key in public/data/clients/<bucket>.json
}

export interface DispatchCandidate {
  matricule: string;
  nom: string;
  poste: string;
  availableCount: number;
  reason: string;
  caseId: string | null;
  jobsToday: number;
}

export interface LiveVisitItem {
  planifId: string;
  pickupRequested?: boolean;
  confirmedAt?: string;
  datePrevue: string;
  creneauPrevu: string;
  agence: Agence;
  equipementId: string;
  equipementLabel: string;
  type: string;
  priorite: "P1" | "P2" | "P3";
  technicienId: string;
  technicienNom: string;
  technicienPoste: string;
  statut: "en_cours" | "planifiee" | "en_attente_piece";
  pieceAttendue: string | null;
  pieceLibelle: string | null;
  stockSameBranch: number;
  stockOtherBranch: number;
  stockVansSameBranch: number;
  stockAvailableInternally: boolean;
  isDoubleBooked: boolean;
  doubleBookedCount: number;
  doubleBookedWith: string[];
  isSkillMismatch: boolean;
  isFgasViolation: boolean;
  candidates?: DispatchCandidate[];
  replacement?: DispatchCandidate;
  canAnalyze?: boolean;
  evidence?: { id: string; text: string }[];
  notesDispatch: string;
  interventionOrigine: string | null;
}

export interface FaasOffer {
  eligible: boolean;
  reason: string;
  replacementMachineLabel: string;
  newRefrigerant: "R290 (Propane · PRG 3)" | "R744 (CO2 · PRG 1)";
  estimatedCapexEur: number;
  monthlyLeaseEur: number; // Porté par leaseur tiers (0 € capex Brévane)
  annualRepairAvoidedEur: number;
  annualEnergySavingEur: number;
  ceeNote: string; // "Éligibilité prime CEE à confirmer selon fiche standardisée"
  brevaneCashAtDay5Eur: number; // Vente payée comptant par le leaseur
  brevaneRecurringMarginEurYr: number; // Marge maintenance 5 ans + économie pannes
}

export interface MachineItem {
  equipementId: string;
  type: string;
  marque: string;
  modele: string;
  numeroSerie: string;
  localisation: string;
  dateMiseEnService: string | null;
  ageYears: number | null;
  venduParBrevane: boolean;
  fluide: string;
  chargeKg: number | null;
  prg: number;
  teqCo2: number | null;
  fgasStatus: FgasStatus;
  dernierControleEtancheite: string | null;
  prochainControleDue: string | null;
  r404aVirginRechargeBanned: boolean; // R404A & >= 40 t éq. CO2
  contratId: string | null;
  breakdowns24m: number;
  isLemon: boolean; // >= 4 pannes en 24 mois
  inManufacturerWarranty: boolean;
  warrantyMonths: number;
  warrantyUntil: string | null;
  faasOffer: FaasOffer | null;
}

export interface ContractItem {
  contratId: string;
  formule: "Essentiel" | "Confort" | "Premium";
  statut: "actif" | "échu non renouvelé" | "résilié";
  reconduction: "tacite" | "expresse";
  dateDebut: string | null;
  dateFin: string | null;
  dernierRenouvellement: string | null;
  prixAnnuelHt: number;
  nbEquipements: number;
  coverage: {
    deplacement: "Inclus" | "Facturé";
    mainOeuvre: "Incluse" | "Facturée";
    pieces: "Incluses" | "Facturées";
    delaiGaranti: string;
    preventivesAn: number;
    controleEtancheite: "Inclus";
  };
}

export interface OpenInvoiceItem {
  numero: string;
  dateFacture: string;
  dateEcheance: string;
  nature: string;
  montantHt: number;
  montantTtc: number;
  daysOverdue: number; // >0 si échue au 2026-12-01
  nbRelances: number;
  source: "Sage IDF" | "EBP Lyon";
}

export interface QuoteItem {
  devisId: string;
  dateDemande: string;
  dateEnvoi: string | null;
  objet: string;
  montantHt: number;
  statut: string;
  dateReponse: string | null;
}

export interface RecentVisitItem {
  id: string;
  date: string;
  type: string;
  priorite: string;
  equipementId: string;
  symptome: string;
  resultat: string;
  compteRendu: string;
}

export interface Study {
  id: string;
  machine: string;
  failures: number;
  repairs: number;
  energy: number;
  rent: number;
  gain: number;
  study: boolean;
}

export interface ClientPassDetail {
  study?: Study;
  maintenanceFee?: number;
  callbackRequested?: boolean;
  rhythm?: Rhythm;
  canReadPhoto?: boolean;
  clientRef: string;
  aliases: string[];
  siret: string;
  name: string;
  enseigne: string;
  segment: string;
  address: string;
  postalCode: string;
  city: string;
  agence: Agence;
  contactName: string;
  phone: string;
  email: string;
  active: boolean;
  heroNumber: 1 | 2 | 3 | 4 | null;
  contextBanner: string | null;
  liveVisits: LiveVisitItem[];
  machines: MachineItem[];
  contracts: ContractItem[];
  openInvoices: OpenInvoiceItem[];
  overdueTotalTtc: number;
  quotes: QuoteItem[];
  recentVisits: RecentVisitItem[];
  haccpLog?: HaccpEntry[];
  recommendedTech: {
    matricule: string;
    nom: string;
    poste: string;
    site: Agence;
  };
}

export interface CataloguePartItem {
  ref: string;
  libelle: string;
  famille: string;
  marque: string;
  prixAchatHt: number;
  prixVenteHt: number;
  stockGennevilliers: number;
  stockVenissieux: number;
  stockVansTotal: number;
  in2019Kit: boolean;
  usage24m: number;
}

export interface DiagnosisRequest {
  clientRef: string;
  equipementId: string;
  symptomText: string;
  temperatureC?: number | null;
  hasPhoto?: boolean;
  photoName?: string;
}

export interface DiagnosisResponse {
  mode: "llm" | "deterministic-catalog";
  severity: "signal_faible" | "panne_franche";
  p1RiskPct: number; // ~2% signal faible vs ~63% panne franche (sourcé)
  suggestedPriority: "P2 (Préventif planifié)" | "P1 (Urgence jour même)";
  probableCause: string;
  recommendedPart: {
    ref: string;
    libelle: string;
    prixVenteHt: number;
    stockGennevilliers: number;
    stockVenissieux: number;
    stockVansTotal: number;
    stockStatusLabel: string;
    in2019Kit: boolean;
  } | null;
  warrantyAlert: string | null;
  techBrief: {
    technicienNom: string;
    smsText: string;
    voiceScriptFr: string;
    card?: TechBriefCard;
  };
  impactDelta: {
    recurringResultEurYr: number;
    savCallsAvoided: number;
    p1Prevented: number;
  };
}

export interface WeatherCity {
  city: "Paris" | "Lyon";
  temperatureC: number;
  maxTodayC: number;
  weatherLabel: string;
  heatwaveRisk: "Normal" | "Vigilance" | "Alerte Canicule";
  summerContext: string;
}

export interface WeatherResponse {
  source: "open-meteo-live" | "fallback-seasonal";
  fetchedAt: string;
  cities: WeatherCity[];
}

export interface TribunalCounters {
  oneTimeSavingsEur: number;
  cashUnlockedEur: number; // Compteur 1 : Cash S1 2027
  recurringResultEurYr: number; // Compteur 2 : Résultat annuel récurrent (vers +1 M€/an Tribunal)
  savCallsAvoided: number; // Compteur 3 : Appels SAV suivi évités (absorbe départ E035)
  p1Prevented: number; // Visites P1 évitées grâce aux relevés HACCP 10s
  fgasFixed: number; // Plaques F-Gas Lyon complétées / infractions bloquées
  actionsCount: number;
}

/** Fiche de départ du technicien : 4 lignes, rien de plus. */
export interface TechBriefCard {
  quand: string;
  ou: string;
  quoi: string;
  prendre: string;
}

export type LiveActionType =
  | "confirm_visit"
  | "set_rhythm"
  | "review_machine"
  | "request_maintenance"
  | "haccp_ok"
  | "haccp_signal_faible"
  | "unlock_stock_part"
  | "fix_fgas_violation"
  | "submit_fgas_charge"
  | "request_faas_switch"
  | "renew_contract"
  | "pay_invoice";

export interface LiveActionRecord {
  rhythm?: Rhythm;
  id: string;
  timestamp: string;
  type: LiveActionType;
  clientRef: string;
  clientName: string;
  label: string;
  equipementId?: string;
  planifId?: string;
  replacementId?: string;
  invoiceNumber?: string;
  chargeKg?: number;
  temperatureC?: number | null;
  symptomText?: string;
  oneTimeSavingsEur: number;
  cashUnlockedEur: number;
  recurringResultEurYr: number;
  savCallsAvoided: number;
  p1Prevented: number;
  fgasFixed: number;
  techBrief?: {
    technicienNom: string;
    smsText: string;
    voiceScriptFr: string;
    card?: TechBriefCard;
  };
}

export type HaccpEntry = Pick<
  LiveActionRecord,
  "id" | "timestamp" | "clientRef" | "type" | "equipementId" | "temperatureC" | "symptomText"
>;

export interface SharedStateResponse {
  rhythms: Record<string, Rhythm>;
  reviewed: Record<string, string>;
  callbacks: Record<string, { clientRef: string; timestamp: string; equipment?: string }>;
  processed: Record<string, boolean>;
  confirmedVisits: Record<string, string>;
  reassignedVisits: Record<string, string>;
  haccpLog: HaccpEntry[];
  storage: "upstash-redis" | "memory-fallback";
  counters: TribunalCounters;
  recentActions: LiveActionRecord[];
  latestTechBrief: LiveActionRecord["techBrief"] | null;
  // Patches appliqués en live (ex. charges F-Gas saisies par les clients Lyon)
  fgasChargePatches: Record<string, number>;
}

export interface ClientsSearchResponse {
  totalMatched: number;
  items: ClientSummary[];
}

/* ---------- Suivi du technicien (façon livraison) ---------- */

export type TripStep = "accepted" | "part_ready" | "en_route" | "on_site" | "done";

export interface TripPosition {
  lat: number;
  lng: number;
  accuracyM: number | null;
  at: string;
}

export interface TripState {
  planifId: string;
  clientRef: string;
  technicienNom: string;
  steps: Partial<Record<TripStep, string>>; // horodatage ISO de chaque étape franchie
  position?: TripPosition; // dernière position GPS partagée par le téléphone du technicien
  report?: string; // mot du technicien à la fin
  clientOk?: boolean; // réponse du client après réparation
  simulated?: boolean; // mission de démonstration (trajet simulé), jamais un vrai GPS
}

export interface TripResponse {
  trip: TripState | null;
  destination: { lat: number; lng: number; label: string } | null;
  eta: { minutes: number; distanceKm: number; source: "osrm" | "estimation" } | null;
}

export interface FleetItem {
  trip: TripState;
  clientName: string;
  city: string;
  machine: string;
  destination: TripResponse["destination"];
  eta: TripResponse["eta"];
}
