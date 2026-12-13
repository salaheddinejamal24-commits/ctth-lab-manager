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

// Échantillon (table public.samples)
export type LabSample = {
  id: string;
  referenceCode: string; // Saisie manuelle (ex: RA-0001/26), unique
  limsCode: string;      // Généré automatiquement de façon continue (ex: 00001/26)
  clientName: string;
  designation: string;
  // Propriétés de compatibilité pour les écrans existants
  client?: string;
  description?: string;
  sampleType: SampleType;
  matrix: string;
  requestCategory: string;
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