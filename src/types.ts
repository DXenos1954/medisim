export enum DiseaseCategory {
  CARDIOLOGY = "Καρδιολογία",
  GASTROENTEROLOGY = "Γαστρεντερολογία",
  NEUROLOGY = "Νευρολογία",
  INFECTIOUS = "Λοιμωξιολογία / Λοιμώδη Νοσήματα",
  PULMONOLOGY = "Πνευμονολογία",
  DERMATOLOGY = "Δερματολογία & Αφροδισιολογία",
  ENDOCRINOLOGY = "Ενδοκρινολογία – Διαβήτη – Μεταβολισμού",
  HEMATOLOGY = "Αιματολογία",
  NEPHROLOGY = "Νεφρολογία",
  ORTHOPEDICS = "Ορθοπαιδική",
  PEDIATRICS = "Παιδιατρική",
  PSYCHIATRY = "Ψυχιατρική",
  RADIOLOGY = "Ακτινολογία",
  SURGERY = "Γενική Χειρουργική",
  OPHTHALMOLOGY = "Οφθαλμολογία",
  UROLOGY = "Ουρολογία",
  RHEUMATOLOGY = "Ρευματολογία",
  GYNECOLOGY = "Μαιευτική & Γυναικολογία",
  ONCOLOGY = "Ογκολογία",
  ANESTHESIOLOGY = "Αναισθησιολογία",
  INTERNAL_MEDICINE = "Εσωτερική Παθολογία",
  VASCULAR_SURGERY = "Αγγειοχειρουργική",
  RADIATION_ONCOLOGY = "Ακτινοθεραπευτική Ογκολογία",
  ALLERGOLOGY = "Αλλεργιολογία",
  GENERAL_PRACTICE = "Γενική/Οικογενειακή Ιατρική",
  GERIATRICS = "Γηριατρική Ιατρική",
  INTENSIVE_CARE = "Εντατική Θεραπεία",
  EMERGENCY_MEDICINE = "Επείγουσα Ιατρική",
  BIOPATHOLOGY = "Ιατρική Βιοπαθολογία / Μικροβιολογία",
  OCCUPATIONAL_MEDICINE = "Ιατρική της Εργασίας",
  MEDICAL_GENETICS = "Ιατρική Γενετική",
  FORENSIC_MEDICINE = "Ιατροδικαστική",
  CARDIAC_SURGERY = "Καρδιοχειρουργική",
  NEUROSURGERY = "Νευροχειρουργική",
  HISTOPATHOLOGY = "Παθολογική Ανατομική",
  PLASTIC_SURGERY = "Πλαστική, Επανορθωτική & Αισθητική Χειρουργική",
  NUCLEAR_MEDICINE = "Πυρηνική Ιατρική",
  PEDIATRIC_SURGERY = "Χειρουργική Παίδων",
  ENT = "Ωτορινολαρυγγολογία",
  THORACIC_SURGERY = "Θωρακοχειρουργική",
  REHABILITATION = "Φυσική Ιατρική & Αποκατάσταση",
  PEDIATRIC_CARDIOLOGY = "Παιδοκαρδιολογία",
  PEDIATRIC_NEUROLOGY = "Παιδονευρολογία",
  IMMUNOLOGY = "Ανοσολογία",
  SLEEP_MEDICINE = "Ιατρική Ύπνου",
  NEONATOLOGY = "Νεογνολογία",
}

export enum GreekRegion {
  ATTICA = "Αττική",
  PIRAEUS = "Πειραιάς & Νήσοι",
  THESSALONIKI = "Θεσσαλονίκη",
  ACHAEA = "Αχαΐα",
  LARISSA = "Λάρισα",
  HERAKLION = "Ηράκλειο",
  AETOLIA_ACARNANIA = "Αιτωλοακαρνανία",
  EUBOEA = "Εύβοια",
  MAGNESIA = "Μαγνησία",
  SERRES = "Σέρρες",
  IOANNINA = "Ιωάννινα",
  FTHIOTIS = "Φθιώτιδα",
  MESSENIA = "Μεσσηνία",
  KOZANI = "Κοζάνη",
  CORINTHIA = "Κορινθία",
  CHANIA = "Χανιά",
  LASITHI = "Λασίθι",
  EVROS = "Έβρος",
  PELLA = "Πέλλα",
  KAVALA = "Καβάλα",
  IMATHIA = "Ημαθία",
  TRIKALA = "Τρίκαλα",
  BOEOTIA = "Βοιωτία",
  PIERIA = "Πιερία",
  DODECANESE = "Δωδεκάνησα",
  CHALCIDICE = "Χαλκιδική",
  CORFU = "Κέρκυρα",
  RHODOPE = "Ροδόπη",
  KARDITSA = "Καρδίτσα",
  CYCLADES = "Κυκλάδες",
  LESBOS = "Λέσβος",
  ARGOLIS = "Αργολίδα",
  XANTHI = "Ξάνθη",
  LACONIA = "Λακωνία",
  ELIS = "Ηλεία",
  RETHYMNO = "Ρέθυμνο",
  ARKADIA = "Αρκαδία",
  DRAMA = "Δράμα",
  KILKIS = "Κιλκίς",
  FLORINA = "Φλώρινα",
  KASTORIA = "Καστοριά",
  CHIOS = "Χίος",
  PHOCIS = "Φωκίδα",
  SAMOS = "Σάμος",
  THESPROTIA = "Θεσπρωτία",
  KEPHALONIA = "Κεφαλονιά",
  GREVENA = "Γρεβενά",
  ZAKYNTHOS = "Ζάκυνθος",
  EURYTANIA = "Ευρυτανία",
  LEFKADA = "Λευκάδα",
  ARTA = "Άρτα",
  PREVEZA = "Πρέβεζα",
}

export enum SpecialtyType {
  CLINICAL = "Κλινικό",
  LABORATORY = "Εργαστηριακό",
  SURGICAL = "Χειρουργικό",
}

export const CATEGORY_MAP: Record<DiseaseCategory, { el: string; en: string; type: SpecialtyType }> = {
  [DiseaseCategory.CARDIOLOGY]: { el: "Καρδιολογία", en: "Cardiology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.GASTROENTEROLOGY]: { el: "Γαστρεντερολογία", en: "Gastroenterology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.NEUROLOGY]: { el: "Νευρολογία", en: "Neurology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.INFECTIOUS]: { el: "Λοιμωξιολογία / Λοιμώδη Νοσήματα", en: "Infectious Diseases", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.PULMONOLOGY]: { el: "Πνευμονολογία", en: "Pulmonology / Respiratory Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.DERMATOLOGY]: { el: "Δερματολογία & Αφροδισιολογία", en: "Dermatology & Venereology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.ENDOCRINOLOGY]: { el: "Ενδοκρινολογία – Διαβήτη – Μεταβολισμού", en: "Endocrinology, Diabetes & Metabolism", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.HEMATOLOGY]: { el: "Αιματολογία", en: "Haematology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.NEPHROLOGY]: { el: "Νεφρολογία", en: "Nephrology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.ORTHOPEDICS]: { el: "Ορθοπαιδική", en: "Orthopaedics", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.PEDIATRICS]: { el: "Παιδιατρική", en: "Pediatrics", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.PSYCHIATRY]: { el: "Ψυχιατρική", en: "Psychiatry", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.RADIOLOGY]: { el: "Ακτινολογία", en: "Radiology / Diagnostic Imaging", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.SURGERY]: { el: "Γενική Χειρουργική", en: "General Surgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.OPHTHALMOLOGY]: { el: "Οφθαλμολογία", en: "Ophthalmology", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.UROLOGY]: { el: "Ουρολογία", en: "Urology", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.RHEUMATOLOGY]: { el: "Ρευματολογία", en: "Rheumatology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.GYNECOLOGY]: { el: "Μαιευτική & Γυναικολογία", en: "Obstetrics & Gynecology", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.ONCOLOGY]: { el: "Ογκολογία", en: "Oncology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.ANESTHESIOLOGY]: { el: "Αναισθησιολογία", en: "Anesthesiology", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.INTERNAL_MEDICINE]: { el: "Εσωτερική Παθολογία", en: "Internal Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.VASCULAR_SURGERY]: { el: "Αγγειοχειρουργική", en: "Vascular Surgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.RADIATION_ONCOLOGY]: { el: "Ακτινοθεραπευτική Ογκολογία", en: "Radiation Oncology", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.ALLERGOLOGY]: { el: "Αλλεργιολογία", en: "Allergology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.GENERAL_PRACTICE]: { el: "Γενική/Οικογενειακή Ιατρική", en: "General Practice / Family Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.GERIATRICS]: { el: "Γηριατρική Ιατρική", en: "Geriatric Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.INTENSIVE_CARE]: { el: "Εντατική Θεραπεία", en: "Intensive Care / Critical Care Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.EMERGENCY_MEDICINE]: { el: "Επείγουσα Ιατρική", en: "Emergency Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.BIOPATHOLOGY]: { el: "Ιατρική Βιοπαθολογία / Μικροβιολογία", en: "Clinical Biochemistry & Microbiology", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.OCCUPATIONAL_MEDICINE]: { el: "Ιατρική της Εργασίας", en: "Occupational Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.MEDICAL_GENETICS]: { el: "Ιατρική Γενετική", en: "Medical Genetics", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.FORENSIC_MEDICINE]: { el: "Ιατροδικαστική", en: "Forensic Medicine", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.CARDIAC_SURGERY]: { el: "Καρδιοχειρουργική", en: "Cardiac Surgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.NEUROSURGERY]: { el: "Νευροχειρουργική", en: "Neurosurgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.HISTOPATHOLOGY]: { el: "Παθολογική Ανατομική", en: "Pathology / Histopathology", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.PLASTIC_SURGERY]: { el: "Πλαστική, Επανορθωτική & Αισθητική Χειρουργική", en: "Plastic & Reconstructive Surgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.NUCLEAR_MEDICINE]: { el: "Πυρηνική Ιατρική", en: "Nuclear Medicine", type: SpecialtyType.LABORATORY },
  [DiseaseCategory.PEDIATRIC_SURGERY]: { el: "Χειρουργική Παίδων", en: "Pediatric Surgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.ENT]: { el: "Ωτορινολαρυγγολογία", en: "ENT", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.THORACIC_SURGERY]: { el: "Θωρακοχειρουργική", en: "Thoracic Surgery", type: SpecialtyType.SURGICAL },
  [DiseaseCategory.REHABILITATION]: { el: "Φυσική Ιατρική & Αποκατάσταση", en: "Physical Medicine & Rehabilitation", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.PEDIATRIC_CARDIOLOGY]: { el: "Παιδοκαρδιολογία", en: "Pediatric Cardiology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.PEDIATRIC_NEUROLOGY]: { el: "Παιδονευρολογία", en: "Pediatric Neurology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.IMMUNOLOGY]: { el: "Ανοσολογία", en: "Immunology", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.SLEEP_MEDICINE]: { el: "Ιατρική Ύπνου", en: "Sleep Medicine", type: SpecialtyType.CLINICAL },
  [DiseaseCategory.NEONATOLOGY]: { el: "Νεογνολογία", en: "Neonatology", type: SpecialtyType.CLINICAL },
};

export const GREEK_MEDICAL_ASSOCIATIONS = [
  "Ιατρικός Σύλλογος Αθηνών (Ι.Σ.Α.)",
  "Ιατρικός Σύλλογος Πειραιώς (Ι.Σ.Πειραιώς)",
  "Ιατρικός Σύλλογος Θεσσαλονίκης (Ι.Σ.Θ.)",
  "Ιατρικός Σύλλογος Πατρών (Ι.Σ.Π.)",
  "Ιατρικός Σύλλογος Ηρακλείου (Ι.Σ.Η.)",
  "Ιατρικός Σύλλογος Λάρισας (Ι.Σ.Λ.)",
  "Ιατρικός Σύλλογος Ιωαννίνων",
  "Ιατρικός Σύλλογος Χανίων",
  "Ιατρικός Σύλλογος Λασιθίου",
  "Ιατρικός Σύλλογος Έβρου",
  "Ιατρικός Σύλλογος Καβάλας",
  "Ιατρικός Σύλλογος Σερρών",
  "Ιατρικός Σύλλογος Μεσσηνίας",
  "Ιατρικός Σύλλογος Μαγνησίας",
  "Ιατρικός Σύλλογος Φθιώτιδας",
  "Ιατρικός Σύλλογος Κοζάνης",
  "Ιατρικός Σύλλογος Κορινθίας",
  "Ιατρικός Σύλλογος Πέλλας",
  "Ιατρικός Σύλλογος Ημαθίας",
  "Ιατρικός Σύλλογος Τρικάλων",
  "Ιατρικός Σύλλογος Βοιωτίας",
  "Ιατρικός Σύλλογος Πιερίας",
  "Ιατρικός Σύλλογος Ρόδου (Δωδεκανήσου)",
  "Ιατρικός Σύλλογος Χαλκιδικής",
  "Ιατρικός Σύλλογος Κέρκυρας",
  "Ιατρικός Σύλλογος Ροδόπης",
  "Ιατρικός Σύλλογος Καρδίτσας",
  "Ιατρικός Σύλλογος Κυκλάδων",
  "Ιατρικός Σύλλογος Λέσβου",
  "Ιατρικός Σύλλογος Αργολίδας",
  "Ιατρικός Σύλλογος Ξάνθης",
  "Ιατρικός Σύλλογος Λακωνίας",
  "Ιατρικός Σύλλογος Ηλείας",
  "Ιατρικός Σύλλογος Ρεθύμνου",
  "Ιατρικός Σύλλογος Αρκαδίας",
  "Ιατρικός Σύλλογος Δράμας",
  "Ιατρικός Σύλλογος Κιλκίς",
  "Ιατρικός Σύλλογος Φλώρινας",
  "Ιατρικός Σύλλογος Καστοριάς",
  "Ιατρικός Σύλλογος Χίου",
  "Ιατρικός Σύλλογος Φωκίδας",
  "Ιατρικός Σύλλογος Σάμου",
  "Ιατρικός Σύλλογος Θεσπρωτίας",
  "Ιατρικός Σύλλογος Κεφαλληνίας",
  "Ιατρικός Σύλλογος Γρεβενών",
  "Ιατρικός Σύλλογος Ζακύνθου",
  "Ιατρικός Σύλλογος Ευρυτανίας",
  "Ιατρικός Σύλλογος Λευκάδας",
  "Ιατρικός Σύλλογος Αιτωλοακαρνανίας",
  "Ιατρικός Σύλλογος Πρεβέζης",
  "Ιατρικός Σύλλογος Άρτας",
  "Ιατρικός Σύλλογος Χαλκίδας (Ευβοίας)"
];

export type DoctorGrade = 'resident_a' | 'resident_b' | 'specialist' | 'consultant' | 'director';
export type CaseDifficulty = 'standard' | 'challenging' | 'rare';

export const DOCTOR_GRADE_LABELS: Record<DoctorGrade, string> = {
  resident_a: "Ειδικευόμενος Α'",
  resident_b: "Ειδικευόμενος Β'",
  specialist: "Ειδικός Ιατρός",
  consultant: "Επιμελητής",
  director: "Διευθυντής",
};

export const WORK_SETTING_LABELS: Record<'hospital' | 'health_center' | 'private_practice', string> = {
  hospital: "Νοσοκομείο",
  health_center: "Κέντρο Υγείας",
  private_practice: "Ιδιωτικό Ιατρείο",
};

export const DIFFICULTY_LABELS: Record<CaseDifficulty, { label: string; desc: string }> = {
  standard: { label: "Τυπικό Περιστατικό", desc: "Κλασική κλινική εικόνα & βασικά πρωτόκολλα" },
  challenging: { label: "Απαιτητικό", desc: "Συννοσηρότητες, διαφορική διάγνωση & νεότερες οδηγίες" },
  rare: { label: "Άτυπο / Σπάνιο", desc: "Ασυνήθιστη παρουσίαση, διαγνωστικές παγίδες" },
};

export interface DoctorProfile {
  fullName: string;
  amNumber: string;
  medicalAssociation: string;
  grade: DoctorGrade;
  primarySpecialty?: DiseaseCategory | '';
  careerStartDate: string; // YYYY-MM-DD
  workSetting: 'hospital' | 'health_center' | 'private_practice';
  location: {
    region: GreekRegion;
    city: string;
    setting: 'urban' | 'rural';
  };
}

export const calculateYearsOfExperience = (careerStartDate?: string): number => {
  if (!careerStartDate) return 0;
  const start = new Date(careerStartDate);
  if (Number.isNaN(start.getTime())) return 0;
  const now = new Date();
  let years = now.getFullYear() - start.getFullYear();
  const monthDiff = now.getMonth() - start.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < start.getDate())) {
    years -= 1;
  }
  return Math.max(0, years);
};

export const getDoctorInitials = (fullName?: string): string => {
  if (!fullName || !fullName.trim()) return "ΙΑ";
  const cleaned = fullName
    .replace(/^(Δρ\.?|Dr\.?|Καθ\.?|Prof\.?)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ΙΑ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  year?: number;
}

export interface Disease {
  id: string;
  name: string;
  category: DiseaseCategory;
  description: string;
  certificationRequirements?: string[];
  isCommon?: boolean;
  regionalHotspots?: GreekRegion[];
  basicSciencesQuiz?: Question[];
  recentDevelopmentsQuiz?: Question[];
  clinicalFindings?: string[];
  labResults?: string[];
  suggestedProcedures?: string[];
  icd10Code?: string;
}

export interface Patient {
  name: string;
  age: number;
  gender: 'Άνδρας' | 'Γυναίκα';
  occupation: string;
  id: string;
}

export interface Message {
  id: string;
  role: 'patient' | 'doctor' | 'system';
  text: string;
  timestamp: string;
}

export interface ServerHealthStatus {
  ok: boolean;
  apiKeyConfigured: boolean;
  model: string;
  demoAvailable: boolean;
}

export type EvaluationStep = 'patient' | 'basic-sciences' | 'recent-developments' | 'summary';

export interface StructuredEvaluation {
  score: number;
  certificationStatus: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  guidelineReferences: string[];
  clinicalLogicAnalysis: string;
  actionAnalysis: string;
  diseaseProgression: string;
  professionalCritique: string;
}

export interface EvaluationResult {
  step: EvaluationStep;
  score: number;
  maxScore: number;
  correctCount?: number;
  totalCount?: number;
  feedback?: string;
  structuredEvaluation?: StructuredEvaluation;
}

export interface MedicalInterventionResult {
  outcome: string;
  pathologicalFinding?: string;
  normalDistractor?: string;
}

export interface ArchivedCase {
  id: string;
  disease: Disease;
  score: number;
  basicScore: number;
  basicCorrect?: number;
  basicTotal?: number;
  recentScore: number;
  recentCorrect?: number;
  recentTotal?: number;
  patientScore: number;
  timestamp: string;
  issuedDate: string;
  certHash?: string;
  appMode: 'practice' | 'certification';
  passedCertification: boolean;
  candidateName: string;
  candidateAM: string;
  candidateAssociation: string;
  structuredEvaluation?: StructuredEvaluation;
  feedback?: string;
}
