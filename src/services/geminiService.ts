import {
  Disease,
  Patient,
  Question,
  DiseaseCategory,
  DoctorProfile,
  CaseDifficulty,
  StructuredEvaluation,
  MedicalInterventionResult,
  ServerHealthStatus,
} from "../types";

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || "Προέκυψε σφάλμα επικοινωνίας με τον διακομιστή.");
  }
  return data as T;
}

export const getServerHealth = async (): Promise<ServerHealthStatus> => {
  const response = await fetch("/api/health");
  if (!response.ok) {
    throw new Error("Αδυναμία επικοινωνίας με τον διακομιστή MediSim.");
  }
  return (await response.json()) as ServerHealthStatus;
};

export const generateDiseaseOnTheFly = async (
  category: DiseaseCategory,
  customTopic?: string,
  excludedTopics?: string[],
  doctorProfile?: DoctorProfile,
  difficulty: CaseDifficulty = "standard",
  demoMode = false
): Promise<Disease> => {
  return postJson<Disease>("/api/ai/generate-disease", {
    category,
    customTopic,
    excludedTopics,
    doctorProfile,
    difficulty,
    demoMode,
  });
};

export const generatePatientPersona = async (
  disease: Disease,
  doctorProfile?: DoctorProfile,
  demoMode = false
): Promise<Patient> => {
  return postJson<Patient>("/api/ai/generate-patient", {
    disease,
    doctorProfile,
    demoMode,
  });
};

export const chatWithPatient = async (
  patient: Patient,
  disease: Disease,
  messageHistory: { role: "user" | "model"; text: string }[],
  userMessage: string,
  demoMode = false
): Promise<string> => {
  const res = await postJson<{ text: string }>("/api/ai/patient-chat", {
    patient,
    disease,
    messageHistory,
    userMessage,
    demoMode,
  });
  return res.text;
};

export const generateMedicalQuiz = async (
  disease: Disease,
  type: "basic-sciences" | "recent-developments",
  doctorProfile?: DoctorProfile,
  demoMode = false
): Promise<Question[]> => {
  return postJson<Question[]>("/api/ai/generate-quiz", {
    disease,
    type,
    doctorProfile,
    demoMode,
  });
};

export const performMedicalIntervention = async (
  patient: Patient,
  disease: Disease,
  interventionName: string,
  history: string,
  isPhysicalExam = false,
  demoMode = false
): Promise<MedicalInterventionResult> => {
  return postJson<MedicalInterventionResult>("/api/ai/medical-intervention", {
    patient,
    disease,
    interventionName,
    history,
    isPhysicalExam,
    demoMode,
  });
};

export const evaluateDiagnosis = async (
  patient: Patient,
  disease: Disease,
  userDiagnosis: string,
  history: string,
  performedActions: { name: string; outcome: string }[],
  doctorProfile?: DoctorProfile,
  demoMode = false
): Promise<StructuredEvaluation> => {
  return postJson<StructuredEvaluation>("/api/ai/evaluate-diagnosis", {
    patient,
    disease,
    userDiagnosis,
    history,
    performedActions,
    doctorProfile,
    demoMode,
  });
};
