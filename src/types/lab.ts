// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Types métier centralisés (ISO/IEC 17025:2017) - FR / EN
// ============================================================================

export type Language = "fr" | "en";

// Groupes de navigation de la barre latérale (6 groupes validés)
export type NavGroupKey =
  | "GENERAL"
  | "OPERATIONS"
  | "QUALITE"
  | "METROLOGIE"
  | "STOCKAGE"
  | "SUIVI_PILOTAGE";

// Identifiants des pages et sections (incluant placeholders Métrologie & Stockage)
export type NavPageKey =
  | "dashboard"
  | "reception"
  | "tests"
  | "planning"
  | "reports"
  | "methods"
  | "validation"
  | "metrology_overview"
  | "metrology_equipment"
  | "metrology_calibration"
  | "storage_overview"
  | "storage_reagents"
  | "storage_archives"
  | "analytics"
  | "audit"
  | "users";

// Statuts possibles d'un échantillon
export type SampleStatus =
  | "new"
  | "waiting"
  | "authorized"
  | "completed"
  | "cancelled";

// Types d'échantillons (périmètre actuel + évolutif)
export type SampleType =
  | "Article chaussant"
  | "Article habillement"
  | "Tissu";

// Catégories issues de FL.52.FE (incluant Général pour saisie libre des essais)
export type SampleCategory =
  | "Article habillement"
  | "Article chaussant"
  | "Couche bébé"
  | "Tissu - Tapis"
  | "Détergent"
  | "Cuir et similaire de cuir"
  | "Jouet"
  | "Céramique"
  | "Eaux"
  | "Général";

export type DemandType = "Obligatoire" | "Volontaire" | "Interne";

export type SampleTurnaround = "2 jours ouvrés";

export const SAMPLE_CATEGORIES: SampleCategory[] = [
  "Article habillement",
  "Article chaussant",
  "Couche bébé",
  "Tissu - Tapis",
  "Détergent",
  "Cuir et similaire de cuir",
  "Jouet",
  "Céramique",
  "Eaux",
  "Général",
];

export const CATEGORY_ESSAYS: Record<SampleCategory, string[]> = {
  "Article habillement": [
    "Etiquetage",
    "Composition fibreuse",
    "pH",
    "Colorants azoiques",
    "Formaldéhyde",
    "PCP",
    "Métaux lourds",
    "Phtalates",
    "Colorants allérgènes",
    "Alkylesphénoles",
    "Libération du Nickel",
    "Diméthylfumarate",
    "Chrome VI",
  ],
  "Article chaussant": [
    "Etiquetage",
    "pH",
    "Formaldéhyde",
    "Colorants azoiques",
    "PCP",
    "Métaux lourds",
    "Chrome VI",
    "Libération du Nickel",
    "Liaison tige-semelle",
    "Diméthylfumarate",
    "Fixation talon",
  ],
  "Couche bébé": [
    "Etiquetage",
    "Composition fibreuse",
    "pH",
    "Formaldéhyde",
    "Colorants azoiques",
    "PCP",
    "Métaux lourds",
    "Etain",
    "Phtalates",
    "Substances allergisantes",
    "Composés organochlorés",
    "Propriétés mécaniques",
  ],
  "Tissu - Tapis": [
    "Etiquetage",
    "Composition fibreuse",
    "pH",
    "Colorants azoiques",
    "Formaldéhyde",
    "PCP",
    "Métaux lourds",
    "Phtalates",
    "Colorants allérgènes",
    "Alkylesphénoles",
    "Retardateurs de flamme",
  ],
  "Détergent": [
    "Etiquetage",
    "Surface anionique",
    "Surface cationique",
    "Surface non ionique",
    "Agent surface amphotère",
    "Allérgènes",
    "Formaldéhyde",
    "Matière insoluble",
    "Dosage hypochlorite de sodium",
    "Dosage acide acétique",
  ],
  "Cuir et similaire de cuir": [
    "Etiquetage",
    "Composition fibreuse",
    "pH",
    "Formaldéhyde",
    "Colorants azoiques",
    "PCP",
    "Chrome VI",
    "Libération du Nickel",
  ],
  "Jouet": [
    "Etiquetage",
    "Métaux lourds",
    "Essais mécaniques et physiques",
    "Inflammabilité",
    "Essai électrique",
  ],
  "Céramique": [
    "Emission de Cadmium",
    "Emission de Plomb",
  ],
  "Eaux": [
    "Température",
    "pH de l'eau",
    "Conductivité électrique",
    "Matière en suspension MES",
    "Demande chimique en oxygène DCO",
    "Demande biochimique en oxygène DBOn",
    "Turbidité",
    "Dureté totale TH",
    "Alcalinité",
    "Azote Kjeldahl NTK",
    "Phosphore totale PT",
    "Chlorures",
    "Métaux lourds",
    "Chlore libre Cl2",
  ],
  "Général": [],
};

// Abréviations officielles des 11 essais de référence Labochimie
export type MethodShortCode =
  | "pH"
  | "FM"
  | "CAZ"
  | "PHT"
  | "PCP"
  | "ML"
  | "APO"
  | "DMI"
  | "CAC"
  | "RFB"
  | "RFP";

// Méthode / essai issu du référentiel centralisé (table public.test_methods)
export type LabMethod = {
  id: string;
  shortCode: string;
  name: string;
  standardReference: string;
  version: string | null;
  category: string;
  status: "active" | "inactive";
  createdAt?: string;
};

// Entité / composant principal d'un échantillon (ex: Ensemble T-shirt, Bracelet)
export type SampleEntity = {
  id: string;
  sampleId: string;
  name: string;
  createdAt?: string;
};

// Partie numérotée de façon séquentielle et fixe (ex: Tire 1, Tire 2...)
export type SamplePart = {
  id: string;
  sampleId: string;
  entityId: string;
  tireIndex: number;           // 1, 2, 3... (ne repart jamais de zéro et ne change pas)
  tireLabel: string;           // Ex: "Tire 1"
  description: string;         // Description libre (ex: Bleu, Blanc, Rouge...)
  note?: string | null;        // Observation optionnelle
  sampleCount?: number | null; // Nombre d'échantillons reçus (optionnel)
  unitMassG?: number | null;   // Masse d'une unité en grammes
  totalMassG?: number | null;  // Masse totale (calculée ou saisie)
  infiniteMass?: boolean;      // true si masse illimitée / non applicable (∞ / —)
};

// Groupe d'analyse pour un essai donné (ex: Analyse 1 = Tire 1 + Tire 2)
export type EssayAnalysisGroup = {
  id: string;
  groupIndex: number; // 1, 2, 3...
  partIds: string[];
};

// Affectation d'un essai aux parties et groupes d'analyse
export type EssayPartAssignment = {
  essayName: string;
  groups: EssayAnalysisGroup[];
};

// Échantillon (table public.samples)
export type LabSample = {
  id: string;
  referenceCode: string; // Saisie libre (sans tiret obligatoire ni limite de 4 chiffres)
  limsCode: string;      // Généré automatiquement de façon continue (ex: 00001/26)
  clientName: string;
  designation: string;
  // Propriétés de compatibilité pour les écrans existants
  client?: string;
  description?: string;
  sampleType: SampleType;
  category?: SampleCategory;
  demandType?: DemandType;
  turnaround?: SampleTurnaround;
  matrix: string;
  requestCategory: string;
  requestedEssays?: string[];
  customGeneralEssays?: string[];
  entities?: SampleEntity[];
  parts?: SamplePart[];
  essayAssignments?: EssayPartAssignment[];
  status: SampleStatus;
  receivedAt: string;
  receivedBy?: string | null;
  dueAt: string | null;
  completedAt: string | null;
  observations?: string | null;
  cancelledReason?: string | null;
  cancelledAt?: string | null;
};

// Statut d'un essai rattaché à un échantillon
export type SampleTestStatus = "planned" | "in_progress" | "completed";
export type TestStatus = SampleTestStatus;

// Essai rattaché à un échantillon avec nombre de parties flexible (table public.sample_tests)
export type LabSampleTest = {
  id: string;
  sampleId: string;
  methodId: string | null;
  methodShortCode: string;
  methodName: string;
  // Alias optionnel pour compatibilité avec d'anciens écrans
  name?: string;
  methodStandard: string | null;
  methodVersion: string | null;
  partsCount: number; // Flexible : 0, 1, 2, 5...
  assignedTo: string | null;
  status: SampleTestStatus;
  startedAt: string | null;
  completedAt: string | null;
  observations?: string | null;
};

// Alias conservé pour compatibilité avec Analytics, Planning, Reports, Validation
export type LabTest = LabSampleTest;

// Résultat d'une partie et d'un essai/réplicat (table public.test_part_results)
export type LabTestPartResult = {
  id: string;
  sampleTestId: string;
  partNumber: number;      // Numéro de partie (1, 2, ...)
  replicateNumber: number; // Numéro d'essai / réplicat au sein de la partie (1, 2, ...)
  resultValue: string;
  unit: string | null;
  observations?: string | null;
  enteredBy?: string | null;
  enteredAt: string;
};

// Notification croisée Réception <-> Laboratoire (table public.notifications)
export type LabNotification = {
  id: string;
  targetArea: "lab" | "reception" | "quality" | "admin";
  targetUserId?: string | null;
  sampleId: string | null;
  eventType: string;
  titleFr: string;
  titleEn: string;
  messageFr: string;
  messageEn: string;
  isRead: boolean;
  createdAt: string;
};