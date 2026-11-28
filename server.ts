import dotenv from "dotenv";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import {
  createDemoDisease,
  generateDemoPatientReply,
  generateDemoIntervention,
  generateDemoEvaluation,
} from "./server/demoData.ts";

dotenv.config({ path: ".env.local" });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

const isApiKeyConfigured = (): boolean => {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  return Boolean(key) && key !== "MY_GEMINI_API_KEY" && key !== "YOUR_GEMINI_API_KEY";
};

function safeParseModelJson<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startIdx = cleaned.indexOf("{");
    const arrIdx = cleaned.indexOf("[");
    const first =
      startIdx === -1 ? arrIdx : arrIdx === -1 ? startIdx : Math.min(startIdx, arrIdx);
    const last = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function sanitizeQuestions(rawQuestions: any[]): any[] {
  if (!Array.isArray(rawQuestions)) return [];
  return rawQuestions
    .filter((q) => q && typeof q.text === "string" && Array.isArray(q.options) && q.options.length >= 2)
    .map((q, idx) => {
      const options = q.options.map((o: any) => String(o));
      const rawAns = Number.isInteger(q.correctAnswer) ? q.correctAnswer : 0;
      const correctAnswer = Math.max(0, Math.min(options.length - 1, rawAns));
      return {
        id: String(q.id || `q-${idx + 1}`),
        text: q.text.trim(),
        options,
        correctAnswer,
        explanation: String(q.explanation || "Δεν διατίθεται πρόσθετη αιτιολόγηση."),
        ...(typeof q.year === "number" ? { year: q.year } : {}),
      };
    });
}

const SPECIALTY_TYPE_MAP: Record<string, "Κλινικό" | "Εργαστηριακό" | "Χειρουργικό"> = {
  "Ορθοπαιδική": "Χειρουργικό",
  "Γενική Χειρουργική": "Χειρουργικό",
  "Οφθαλμολογία": "Χειρουργικό",
  "Ουρολογία": "Χειρουργικό",
  "Μαιευτική & Γυναικολογία": "Χειρουργικό",
  "Αναισθησιολογία": "Χειρουργικό",
  "Αγγειοχειρουργική": "Χειρουργικό",
  "Καρδιοχειρουργική": "Χειρουργικό",
  "Νευροχειρουργική": "Χειρουργικό",
  "Πλαστική, Επανορθωτική & Αισθητική Χειρουργική": "Χειρουργικό",
  "Χειρουργική Παίδων": "Χειρουργικό",
  "Ωτορινολαρυγγολογία": "Χειρουργικό",
  "Θωρακοχειρουργική": "Χειρουργικό",
  "Ακτινολογία": "Εργαστηριακό",
  "Ακτινοθεραπευτική Ογκολογία": "Εργαστηριακό",
  "Ιατρική Βιοπαθολογία / Μικροβιολογία": "Εργαστηριακό",
  "Ιατρική Γενετική": "Εργαστηριακό",
  "Ιατροδικαστική": "Εργαστηριακό",
  "Παθολογική Ανατομική": "Εργαστηριακό",
  "Πυρηνική Ιατρική": "Εργαστηριακό",
};

const getSpecialtyType = (category: string): "Κλινικό" | "Εργαστηριακό" | "Χειρουργικό" => {
  return SPECIALTY_TYPE_MAP[category] || "Κλινικό";
};

const getRequirements = (type: string): string[] => {
  switch (type) {
    case "Κλινικό":
      return [
        "Διαγνωστική Ικανότητα (Κλινική & Εργαστηριακή)",
        "Θεραπευτική Προσέγγιση (Φαρμακευτική/Παρεμβατική)",
        "Διαχείριση Ασθένειας & Πρωτόκολλο Αποθεραπείας",
        "Αξιολόγηση Αποτελεσματικότητας & Πρόγνωση",
        "Επικοινωνία & Ενσυναίσθηση (Ελληνικό Πλαίσιο)",
      ];
    case "Εργαστηριακό":
      return [
        "Εκτέλεση Διαγνωστικών Πρωτοκόλλων",
        "Ποιοτικός Έλεγχος & Διακρίβωση",
        "Εργαστηριακή Συμβουλή προς Κλινικούς",
        "Τεχνική Ερμηνεία Αποτελεσμάτων",
        "Διαχείριση Εργαστηριακού Κινδύνου",
      ];
    case "Χειρουργικό":
      return [
        "Σχεδιασμός Χειρουργικής Επέμβασης",
        "Διαχείριση Μετεγχειρητικής Κατάστασης",
        "Παρακολούθηση Διαδικασίας Ανάρρωσης",
        "Περιοδική Μετα-ανάρρωσης Παρακολούθηση",
        "Αντιμετώπιση Χειρουργικών Επιπλοκών",
      ];
    default:
      return ["Γενική Ιατρική Αξιολόγηση"];
  }
};

const computeExperienceYears = (careerStartDate?: string): number => {
  if (!careerStartDate || typeof careerStartDate !== "string") return 0;
  const start = new Date(careerStartDate);
  if (Number.isNaN(start.getTime())) return 0;
  const now = new Date();
  let years = now.getFullYear() - start.getFullYear();
  const m = now.getMonth() - start.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < start.getDate())) years--;
  return Math.max(0, years);
};

const formatProfilePromptContext = (doctorProfile: any): string => {
  if (!doctorProfile || typeof doctorProfile !== "object") return "";
  const years = computeExperienceYears(doctorProfile.careerStartDate);
  const workSetting = String(doctorProfile.workSetting || "hospital");
  const grade = String(doctorProfile.grade || "resident_b");
  const city = String(doctorProfile.location?.city || "Αθήνα");
  const region = String(doctorProfile.location?.region || "Αττική");
  const setting = String(doctorProfile.location?.setting || "urban");

  return `
  Doctor Profile Context:
  - Clinical Grade: ${grade}
  - Years of Experience: ${years}
  - Work Setting: ${workSetting}
  - Practice Location: ${city}, ${region} (${setting} area)
  - Regional Epidemiological Context: Consider local prevalence, healthcare infrastructure constraints (e.g., rural health center vs tertiary hospital), and specific health risks relevant to "${region}" in Greece.
  `;
};

const getAiClient = (): GoogleGenAI => {
  if (!isApiKeyConfigured()) {
    throw new Error("API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "medisim-app",
      },
    },
  });
};

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const status = err?.status || err?.code;
    if (retries > 0 && (status === 429 || status === 503 || status === 500)) {
      await new Promise((r) => setTimeout(r, 900));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

const mapErrorResponse = (err: any) => {
  if (err?.message === "API_KEY_MISSING") {
    return {
      status: 503,
      message:
        "Δεν έχει ρυθμιστεί το GEMINI_API_KEY στο αρχείο .env.local. Προσθέστε το κλειδί σας ή ενεργοποιήστε τη Λειτουργία Επίδειξης (Demo Mode).",
    };
  }
  const code = err?.status || err?.code;
  if (code === 400 || code === 403) {
    return {
      status: 502,
      message:
        "Πρόβλημα αυθεντικοποίησης με το Gemini API. Ελέγξτε ότι το GEMINI_API_KEY στο .env.local είναι έγκυρο.",
    };
  }
  if (code === 404) {
    return {
      status: 502,
      message: `Το επιλεγμένο μοντέλο AI (${MODEL_NAME}) δεν είναι διαθέσιμο για το κλειδί σας. Δοκιμάστε να ορίσετε GEMINI_MODEL στο .env.local.`,
    };
  }
  if (code === 429) {
    return {
      status: 429,
      message: "Προσωρινή υπέρβαση ορίου αιτημάτων AI. Δοκιμάστε ξανά σε λίγα δευτερόλεπτα.",
    };
  }
  return {
    status: 500,
    message: "Προέκυψε σφάλμα κατά την επικοινωνία με τη μηχανή AI. Παρακαλώ δοκιμάστε ξανά.",
  };
};

const app = express();
app.use(express.json({ limit: "1mb" }));

// 0. Health & Configuration Status Endpoint
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    apiKeyConfigured: isApiKeyConfigured(),
    model: MODEL_NAME,
    demoAvailable: true,
  });
});

// 1. Generate Disease Scenario
app.post("/api/ai/generate-disease", async (req, res) => {
  try {
    const { category, customTopic, excludedTopics, doctorProfile, difficulty, demoMode } =
      req.body || {};
    if (!category || typeof category !== "string" || category.length > 120) {
      return res.status(400).json({ error: "Μη έγκυρη ιατρική ειδικότητα." });
    }

    if (demoMode === true) {
      const scenario = createDemoDisease(category, customTopic);
      const { patientPersona: _p, symptomReplies: _s, examOutcomes: _e, ...diseasePayload } =
        scenario;
      return res.json(diseasePayload);
    }

    const safeTopic = typeof customTopic === "string" ? customTopic.trim().slice(0, 150) : "";
    const safeExcluded = Array.isArray(excludedTopics)
      ? excludedTopics.filter((t) => typeof t === "string").slice(0, 30)
      : [];
    const safeDifficulty =
      difficulty === "challenging" || difficulty === "rare" ? difficulty : "standard";

    const difficultyPrompt =
      safeDifficulty === "rare"
        ? "Generate a rare, atypical, or diagnostically deceptive presentation with subtle red flags."
        : safeDifficulty === "challenging"
          ? "Generate a complex case involving comorbidities, overlapping differential diagnoses, and nuanced guideline-driven therapeutic choices."
          : "Generate a realistic, clinically representative presentation testing core diagnostic reasoning and current clinical guidelines.";

    const prompt = `You are a highly experienced medical professor in Greece, serving as an examiner and mentor for doctors.
Generate a realistic, specific medical disease or clinical pathology scenario for the Greek medical specialty: "${category}".

DIFFICULTY LEVEL (${safeDifficulty}):
${difficultyPrompt}

MULTIMEDIA DIAGNOSTICS ENRICHMENT:
Include highly technical and specific imaging/diagnostic findings (MRI, CT, Ultrasound, ECG, Pathology, Lab panels) with concrete clinical correlation.

CLINICAL GUIDELINES INTEGRATION:
Cite relevant Hellenic and international (ESC, ASCO, KDIGO, ADA, ERS, etc.) clinical practice guidelines (2020-2025) within the disease description and explanations.

${formatProfilePromptContext(doctorProfile)}
${safeTopic ? `Requested specific condition/topic: "${safeTopic}". You MUST generate the scenario specifically for this pathology.` : "Select a representative pathology for this specialty."}
${safeExcluded.length > 0 ? `EXCLUSION LIST: Do NOT generate any disease identical or overly similar to these already completed cases: ${safeExcluded.join(", ")}.` : ""}

CRITICAL BILINGUAL TERMINOLOGY RULE:
For EVERY medical term, disease name, anatomical entity, drug, clinical finding, or laboratory value, write the Greek text followed immediately by its English/international counterpart in parentheses (e.g., 'Κολπική Μαρμαρυγή (Atrial Fibrillation)').

Provide exactly 5 high-level multiple choice questions in basicSciencesQuiz (pathophysiology, anatomy, pharmacology) and exactly 5 high-level multiple choice questions in recentDevelopmentsQuiz (2020-2025 guidelines and therapies). Randomize which index (0-3) is the correctAnswer across questions so it is NOT always 0. Provide 5 specific suggestedProcedures appropriate for this specialty and condition.`;

    const ai = getAiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              icd10Code: { type: Type.STRING },
              isCommon: { type: Type.BOOLEAN },
              certificationRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
              clinicalFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
              labResults: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedProcedures: { type: Type.ARRAY, items: { type: Type.STRING } },
              basicSciencesQuiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    text: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctAnswer: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    year: { type: Type.INTEGER },
                  },
                  required: ["id", "text", "options", "correctAnswer", "explanation"],
                },
              },
              recentDevelopmentsQuiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    text: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctAnswer: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    year: { type: Type.INTEGER },
                  },
                  required: ["id", "text", "options", "correctAnswer", "explanation"],
                },
              },
            },
            required: [
              "id",
              "name",
              "description",
              "icd10Code",
              "clinicalFindings",
              "labResults",
              "suggestedProcedures",
              "basicSciencesQuiz",
              "recentDevelopmentsQuiz",
            ],
          },
        },
      })
    );

    const parsed = safeParseModelJson<any>(response.text, null);
    if (!parsed || !parsed.name) {
      return res.status(502).json({
        error: "Μη αναμενόμενη μορφή απάντησης από το AI κατά τη σύνθεση περιστατικού. Δοκιμάστε ξανά.",
      });
    }
    parsed.category = category;
    if (!parsed.id) parsed.id = `case-${Date.now()}`;
    parsed.basicSciencesQuiz = sanitizeQuestions(parsed.basicSciencesQuiz);
    parsed.recentDevelopmentsQuiz = sanitizeQuestions(parsed.recentDevelopmentsQuiz);
    return res.json(parsed);
  } catch (err) {
    console.error("generate-disease error:", err);
    const { status, message } = mapErrorResponse(err);
    return res.status(status).json({ error: message });
  }
});

// 2. Generate Patient Persona
app.post("/api/ai/generate-patient", async (req, res) => {
  try {
    const { disease, doctorProfile, demoMode } = req.body || {};
    if (!disease?.name || !disease?.description) {
      return res.status(400).json({ error: "Απαιτούνται στοιχεία περιστατικού." });
    }

    if (demoMode === true) {
      const scenario = createDemoDisease(disease.category || "Καρδιολογία");
      return res.json(scenario.patientPersona);
    }

    const prompt = `Generate a realistic virtual patient persona for a medical simulation in Greece.
The patient has the following condition (hidden from the doctor): ${disease.name} (${disease.description}).
${formatProfilePromptContext(doctorProfile)}
The persona should reflect typical demographics, Greek names, and occupations found in Greece (and consistent with the clinical epidemiology of the disease).`;

    const ai = getAiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              age: { type: Type.INTEGER },
              gender: { type: Type.STRING, description: "Must be 'Άνδρας' or 'Γυναίκα'" },
              occupation: { type: Type.STRING },
            },
            required: ["id", "name", "age", "gender", "occupation"],
          },
        },
      })
    );

    const patient = safeParseModelJson<any>(response.text, null);
    if (!patient?.name) {
      return res.status(502).json({ error: "Αποτυχία δημιουργίας προφίλ ασθενούς από το AI." });
    }
    if (patient.gender !== "Άνδρας" && patient.gender !== "Γυναίκα") {
      patient.gender = "Άνδρας";
    }
    return res.json(patient);
  } catch (err) {
    console.error("generate-patient error:", err);
    const { status, message } = mapErrorResponse(err);
    return res.status(status).json({ error: message });
  }
});

// 3. Chat with Patient
app.post("/api/ai/patient-chat", async (req, res) => {
  try {
    const { patient, disease, messageHistory, userMessage, demoMode } = req.body || {};
    if (!patient?.name || !disease?.name || typeof userMessage !== "string" || !userMessage.trim()) {
      return res.status(400).json({ error: "Μη έγκυρο μήνυμα συνομιλίας." });
    }

    const safeHistory = Array.isArray(messageHistory)
      ? messageHistory
          .filter((m) => (m.role === "user" || m.role === "model") && typeof m.text === "string")
          .slice(-24)
      : [];

    if (demoMode === true) {
      return res.json({ text: generateDemoPatientReply(safeHistory, userMessage) });
    }

    const systemInstruction = `You are roleplaying a virtual patient in a medical simulation in Greece.
Name: ${patient.name}, Age: ${patient.age}, Gender: ${patient.gender}, Occupation: ${patient.occupation}.
Underlying condition (you DO NOT know the clinical name): ${disease.name} (${disease.description}).
Clinical findings associated with your case: ${(disease.clinicalFindings || []).join("; ")}.
Describe your symptoms in plain, everyday Greek as a real patient would (natural expressions, appropriate concern, answering only what the doctor asks without revealing the diagnosis name).
Keep responses realistic and concise (2-4 sentences). Respond strictly in Greek.`;

    const ai = getAiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          ...safeHistory.map((m) => ({
            role: m.role,
            parts: [{ text: m.text.slice(0, 1500) }],
          })),
          { role: "user", parts: [{ text: userMessage.trim().slice(0, 1500) }] },
        ],
        config: {
          systemInstruction,
        },
      })
    );

    return res.json({ text: response.text || "Δεν είμαι σίγουρος πώς να απαντήσω σε αυτό, γιατρέ." });
  } catch (err) {
    console.error("patient-chat error:", err);
    const { status, message } = mapErrorResponse(err);
    return res.status(status).json({ error: message });
  }
});

// 4. Generate Medical Quiz
app.post("/api/ai/generate-quiz", async (req, res) => {
  try {
    const { disease, type, doctorProfile, demoMode } = req.body || {};
    if (!disease?.name || (type !== "basic-sciences" && type !== "recent-developments")) {
      return res.status(400).json({ error: "Μη έγκυρη αίτηση ερωτηματολογίου." });
    }

    if (demoMode === true) {
      const scenario = createDemoDisease(disease.category || "Καρδιολογία");
      return res.json(
        type === "basic-sciences" ? scenario.basicSciencesQuiz : scenario.recentDevelopmentsQuiz
      );
    }

    const isBasic = type === "basic-sciences";
    const prompt = `${
      isBasic
        ? `Generate 5 high-level multiple choice questions in Greek for a medical certification exam in Greece about the Basic Sciences (pathophysiology, anatomy, biochemistry, pharmacology) of ${disease.name} (${disease.category}).`
        : `Generate 5 high-level multiple choice questions in Greek for a medical certification exam in Greece about Recent Developments (2020-2025) including new clinical guidelines (Hellenic & International Medical Societies), treatments, and protocols for ${disease.name} (${disease.category}).`
    }
${formatProfilePromptContext(doctorProfile)}
Randomize the correctAnswer index (0-3) across questions.
CRITICAL: For every medical term, drug, pathological, or anatomical concept used, write the Greek term followed immediately by its English/international form in parentheses.`;

    const ai = getAiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                year: { type: Type.INTEGER },
              },
              required: ["id", "text", "options", "correctAnswer", "explanation"],
            },
          },
        },
      })
    );

    const questions = sanitizeQuestions(safeParseModelJson<any[]>(response.text, []));
    return res.json(questions);
  } catch (err) {
    console.error("generate-quiz error:", err);
    const { status, message } = mapErrorResponse(err);
    return res.status(status).json({ error: message });
  }
});

// 5. Perform Medical Intervention / Clinical Examination
app.post("/api/ai/medical-intervention", async (req, res) => {
  try {
    const { patient, disease, interventionName, history, isPhysicalExam, demoMode } = req.body || {};
    if (!patient?.name || !disease?.name || typeof interventionName !== "string" || !interventionName.trim()) {
      return res.status(400).json({ error: "Μη έγκυρη ιατρική πράξη." });
    }

    if (demoMode === true) {
      return res.json(generateDemoIntervention(interventionName, Boolean(isPhysicalExam)));
    }

    const specialtyType = getSpecialtyType(disease.category || "");
    const safeHistory = typeof history === "string" ? history.slice(-4000) : "";

    const ai = getAiClient();

    if (isPhysicalExam) {
      const prompt = `You are the clinical simulation engine for a medical exam in Greece.
The doctor performed the following Physical Examination on the patient: "${interventionName.trim().slice(0, 200)}".
Patient: ${patient.name}, ${patient.age} years old, ${patient.gender}, ${patient.occupation}.
Underlying Condition (DO NOT name the disease directly in the finding): ${disease.name} (${disease.description}).
Known clinical findings: ${(disease.clinicalFindings || []).join("; ")}.
Consultation history:
${safeHistory}

Return JSON with:
1. "outcome": A realistic 2-4 sentence professional clinical examination note in Greek describing what the doctor observes/measures during THIS SPECIFIC examination, with English medical terms in parentheses. Never reveal the diagnosis name.
2. "pathologicalFinding": A concise 1-sentence summary of the actual clinical finding from THIS SPECIFIC examination (if this exam is genuinely normal for this disease, describe the true relevant negative finding accurately).
3. "normalDistractor": A plausible contrasting/alternative 1-sentence clinical finding for THIS SAME examination (so the doctor must distinguish which finding actually occurred during the exam they just performed).`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                outcome: { type: Type.STRING },
                pathologicalFinding: { type: Type.STRING },
                normalDistractor: { type: Type.STRING },
              },
              required: ["outcome", "pathologicalFinding", "normalDistractor"],
            },
          },
        })
      );
      const parsed = safeParseModelJson<any>(response.text, {
        outcome: "Η φυσική εξέταση ολοκληρώθηκε χωρίς ειδικά παθολογικά ευρήματα.",
        pathologicalFinding: "Χωρίς αξιοσημείωτα παθολογικά ευρήματα κατά τη συγκεκριμένη εξέταση.",
        normalDistractor: "Έντονη εστιακή ευαισθησία και παθολογική αλλοίωση στην εξεταζόμενη περιοχή.",
      });
      return res.json(parsed);
    }

    const prompt = `You are the simulation engine for a medical certification exam in Greece.
The doctor decided to perform the following Medical Procedure/Diagnostic Act: "${interventionName.trim().slice(0, 200)}" (Specialty Type: ${specialtyType}).
Patient: ${patient.name}, ${patient.age} years old, ${patient.gender}, ${patient.occupation}.
Underlying Disease (DO NOT directly state the final diagnosis name unless the test is literally pathognomonic/histology): ${disease.name} (${disease.description}).
Known lab/imaging context: ${(disease.labResults || []).join("; ")}.
Previous Consultation History:
${safeHistory}

Simulate and describe the IMMEDIATE OUTCOME / FINDINGS of this specific medical act in Greek (3-5 sentences), using realistic clinicopathological values, imaging metrics, or operative/lab findings. Include English medical terms in parentheses.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      })
    );

    return res.json({
      outcome: response.text || "Η ιατρική πράξη εκτελέστηκε χωρίς συγκεκριμένα παθολογικά ευρήματα.",
    });
  } catch (err) {
    console.error("medical-intervention error:", err);
    const { status, message } = mapErrorResponse(err);
    return res.status(status).json({ error: message });
  }
});

// 6. Structured Diagnosis Evaluation
app.post("/api/ai/evaluate-diagnosis", async (req, res) => {
  try {
    const { patient, disease, userDiagnosis, history, performedActions, doctorProfile, demoMode } =
      req.body || {};
    if (!patient?.name || !disease?.name || typeof userDiagnosis !== "string" || !userDiagnosis.trim()) {
      return res.status(400).json({ error: "Απαιτείται η τελική διάγνωση για αξιολόγηση." });
    }

    const safeActions = Array.isArray(performedActions) ? performedActions.slice(0, 30) : [];

    if (demoMode === true) {
      return res.json(generateDemoEvaluation(userDiagnosis, safeActions));
    }

    const specialtyType = getSpecialtyType(disease.category || "");
    const requirements = getRequirements(specialtyType);
    const safeHistory = typeof history === "string" ? history.slice(-6000) : "";

    const prompt = `You are a highly experienced medical professor in Greece acting as examiner and mentor.
Evaluate the doctor's clinical performance in this medical simulation.

Specialty: ${disease.category} (${specialtyType})
Evaluation Criteria:
${requirements.map((r) => "- " + r).join("\n")}

${formatProfilePromptContext(doctorProfile)}

Patient: ${patient.name}, ${patient.age} years old, ${patient.gender}, ${patient.occupation}.
True Disease: ${disease.name} (${disease.description}) [ICD-10: ${disease.icd10Code || "N/A"}].
Doctor's Final Submission (Diagnosis, Selected Findings & Treatment Plan):
${userDiagnosis.trim().slice(0, 4000)}

Medical Interventions / Exams Performed:
${
  safeActions.length > 0
    ? safeActions.map((act: any, i: number) => `${i + 1}. Πράξη: ${act.name}\n   Αποτέλεσμα: ${act.outcome}`).join("\n")
    : "Καμία (ο υποψήφιος δεν διενήργησε καμία ειδική εξέταση/παρέμβαση)."
}

Full Consultation Dialogue History:
${safeHistory || "Δεν καταγράφηκε διάλογος ιστορικού."}

INSTRUCTIONS:
- Evaluate fairly and rigorously based on the doctor's dialogue history, examinations ordered, clinical reasoning, diagnostic accuracy, and therapeutic management (adjusted constructively for their experience level and work setting).
- Write all fields in clear, professional Greek WITHOUT raw markdown symbols (no **, no ###). Include English medical terms in parentheses where appropriate.
- Score strictly between 0 and 100.
- Set certificationStatus based on score:
  - >= 85: "Πλήρης Πιστοποίηση - Κατάλληλος για Νοσοκομειακό & Ιδιωτικό έργο."
  - 70-84: "Περιορισμένη Πιστοποίηση - Κατάλληλος για ιδιωτικό ιατρείο. Προτείνεται περαιτέρω παρακολούθηση."
  - < 70: "Ανεπαρκής - Απαιτείται επανεκπαίδευση."`;

    const ai = getAiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER, description: "Integer score from 0 to 100" },
              certificationStatus: { type: Type.STRING },
              summary: { type: Type.STRING, description: "Concise 2-3 sentence mentoring summary in Greek" },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              guidelineReferences: { type: Type.ARRAY, items: { type: Type.STRING } },
              clinicalLogicAnalysis: { type: Type.STRING },
              actionAnalysis: { type: Type.STRING },
              diseaseProgression: { type: Type.STRING },
              professionalCritique: { type: Type.STRING },
            },
            required: [
              "score",
              "certificationStatus",
              "summary",
              "strengths",
              "improvements",
              "guidelineReferences",
              "clinicalLogicAnalysis",
              "actionAnalysis",
              "diseaseProgression",
              "professionalCritique",
            ],
          },
        },
      })
    );

    const parsed = safeParseModelJson<any>(response.text, null);
    if (!parsed || typeof parsed.summary !== "string") {
      return res.status(502).json({ error: "Αποτυχία ανάλυσης της αξιολόγησης από το AI." });
    }
    parsed.score = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));
    parsed.strengths = Array.isArray(parsed.strengths) ? parsed.strengths : [];
    parsed.improvements = Array.isArray(parsed.improvements) ? parsed.improvements : [];
    parsed.guidelineReferences = Array.isArray(parsed.guidelineReferences)
      ? parsed.guidelineReferences
      : [];
    return res.json(parsed);
  } catch (err) {
    console.error("evaluate-diagnosis error:", err);
    const { status, message } = mapErrorResponse(err);
    return res.status(status).json({ error: message });
  }
});

// 404 handler for unknown API routes
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(port, "0.0.0.0", () => {
    const modeLabel = isApiKeyConfigured()
      ? `Live Gemini AI (${MODEL_NAME})`
      : "Demo Mode available (GEMINI_API_KEY not configured)";
    console.log(`MediSim server running on http://localhost:${port} [${modeLabel}]`);
  });
}

startServer();
