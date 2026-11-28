import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  AlertCircle,
  CheckCircle2,
  History,
  ClipboardList,
  Loader2,
  ListChecks,
  Info,
  Stethoscope,
  Microscope,
  Mic,
  MicOff,
  RefreshCw,
} from 'lucide-react';
import {
  Disease,
  Patient,
  Message,
  SpecialtyType,
  CATEGORY_MAP,
  DoctorProfile,
  StructuredEvaluation,
} from '../types';
import {
  chatWithPatient,
  evaluateDiagnosis,
  generatePatientPersona,
  performMedicalIntervention,
} from '../services/geminiService';
import { StructuredEvaluationView } from './StructuredEvaluationView';

interface SimulationProps {
  disease: Disease;
  doctorProfile?: DoctorProfile;
  demoMode?: boolean;
  onExit: () => void;
  onComplete: (score: number, feedback: string, structured: StructuredEvaluation) => void;
}

interface PerformedIntervention {
  id: string;
  name: string;
  outcome: string;
  timestamp: string;
}

interface Phase2Finding {
  id: string;
  text: string;
  isPathological: boolean;
  selected: boolean;
  examSource: string;
}

const PROCEDURES_BY_SPECIALTY: Record<SpecialtyType, string[]> = {
  [SpecialtyType.CLINICAL]: [
    'Κλινική Εξέταση (Ακρόαση & Ψηλάφηση)',
    'Μέτρηση Ζωτικών Σημείων (Πίεση, Σφύξεις, Θερμοκρασία, SpO2)',
    'Διαγνωστικός Έλεγχος (12-πολικό ΗΚΓ / Υπερηχογράφημα)',
    'Παραγγελία Εργαστηριακών Εξετάσεων (Αιματολογικός & Βιοχημικός)',
    'Χορήγηση Άμεσης Φαρμακευτικής Αγωγής (π.χ. Υγρά, Αντιβίωση)',
  ],
  [SpecialtyType.LABORATORY]: [
    'Βαθμονόμηση & Ποιοτικός Έλεγχος Αυτόματων Αναλυτών',
    'Επεξεργασία & Χρώση Δείγματος (Gram, Giemsa ή Παπανικολάου)',
    'Μικροσκοπική Εξέταση Δείγματος (Επιχρίσματος)',
    'Διενέργεια Μοριακής Εξέτασης / Καλλιέργειας (PCR, ELISA)',
    'Σύνταξη & Επικύρωση Εργαστηριακού Πορίσματος',
  ],
  [SpecialtyType.SURGICAL]: [
    'Προεγχειρητική Σχεδίαση, Σήμανση & Αντισηψία Πεδίου',
    'Χειρουργική Τομή & Προσπέλαση Ανατομικής Περιοχής',
    'Χειρουργική Παρασκευή & Εκτομή / Αποκατάσταση Βλάβης',
    'Διεγχειρητική Αιμόσταση & Σύγκλιση Τραύματος (Ράμματα)',
    'Αντιμετώπιση Οξείας Διεγχειρητικής Επιπλοκής (Αιμορραγία / Αιμοδυναμική Αστάθεια)',
  ],
};

const GET_REQUIREMENTS = (type: SpecialtyType): string[] => {
  switch (type) {
    case SpecialtyType.CLINICAL:
      return [
        'Αξιολόγηση Κλινικών Συμπτωμάτων',
        'Επιλογή & Ερμηνεία Εργαστηριακών Εξετάσεων',
        'Διαφορική Διάγνωση',
        'Καθορισμός Θεραπευτικού Σχήματος',
        'Πρόγνωση & Πορεία της Νόσου',
      ];
    case SpecialtyType.LABORATORY:
      return [
        'Εκτέλεση Διαγνωστικών Πρωτοκόλλων',
        'Ποιοτικός Έλεγχος & Διακρίβωση',
        'Εργαστηριακή Συμβουλή προς Κλινικούς',
        'Τεχνική Ερμηνεία Αποτελεσμάτων',
        'Διαχείριση Εργαστηριακού Κινδύνου',
      ];
    case SpecialtyType.SURGICAL:
      return [
        'Σχεδιασμός Χειρουργικής Επέμβασης',
        'Διαχείριση Μετεγχειρητικής Κατάστασης',
        'Παρακολούθηση Διαδικασίας Ανάρρωσης',
        'Περιοδική Μετα-ανάρρωσης Παρακολούθηση',
        'Αντιμετώπιση Χειρουργικών Επιπλοκών',
      ];
    default:
      return ['Γενική Ιατρική Αξιολόγηση'];
  }
};

const PHASES = [
  { id: 1, label: 'Φάση 1: Ιστορικό', desc: 'Λήψη ιατρικού ιστορικού', icon: History },
  { id: 2, label: 'Φάση 2: Κλινική Εξέταση', desc: 'Φυσική εξέταση ασθενούς', icon: Stethoscope },
  { id: 3, label: 'Φάση 3: Διαγνωστικά', desc: 'Εργαστηριακός & απεικονιστικός έλεγχος', icon: Microscope },
  { id: 4, label: 'Φάση 4: Διάγνωση', desc: 'Σύνταξη φακέλου & αγωγής', icon: ClipboardList },
  { id: 5, label: 'Φάση 5: Αξιολόγηση', desc: 'Ανατροφοδότηση εξεταστή', icon: CheckCircle2 },
];

const CLINICAL_EXAMS = [
  'Μέτρηση Ζωτικών Σημείων (Vital Signs - BP, HR, Temp, SpO2)',
  'Ακρόαση Καρδιάς & Πνευμόνων (Cardiopulmonary Auscultation)',
  'Ψηλάφηση Κοιλιακής Χώρας (Abdominal Palpation)',
  'Επισκόπηση Δέρματος & Βλεννογόνων (Skin & Mucosa Inspection)',
  'Νευρολογική Εξέταση & Αντανακλαστικά (Neurological Reflexes)',
  'Ψηλάφηση Λεμφαδένων & Ψηλαφητών Μαζών (Lymph Nodes Palpation)',
];

export const Simulation = ({
  disease,
  doctorProfile,
  demoMode = false,
  onComplete,
}: SimulationProps) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [currentPhase, setCurrentPhase] = useState<number>(1);
  const [diagnosisInput, setDiagnosisInput] = useState('');
  const [evaluation, setEvaluation] = useState<StructuredEvaluation | null>(null);
  const [showChecklist, setShowChecklist] = useState(true);

  const [interventions, setInterventions] = useState<PerformedIntervention[]>([]);
  const [interventionLoading, setInterventionLoading] = useState(false);
  const [customIntervention, setCustomIntervention] = useState('');

  const [inputMethod, setInputMethod] = useState<'voice' | 'typing'>('typing');
  const [diagnosisInputMethod, setDiagnosisInputMethod] = useState<'voice' | 'typing'>('typing');

  const chatEndRef = useRef<HTMLDivElement>(null);

  const [isRecordingChat, setIsRecordingChat] = useState(false);
  const chatRecognizerRef = useRef<any>(null);

  const [isRecordingDiagnosis, setIsRecordingDiagnosis] = useState(false);
  const diagnosisRecognizerRef = useRef<any>(null);

  const [speechErrorMsg, setSpeechErrorMsg] = useState<string | null>(null);
  const [selectedHistoryNotes, setSelectedHistoryNotes] = useState<string[]>([]);
  const [historyNoteDraft, setHistoryNoteDraft] = useState('');
  const [phase2Findings, setPhase2Findings] = useState<Phase2Finding[]>([]);
  const [lastPhysicalExamNote, setLastPhysicalExamNote] = useState<{
    name: string;
    outcome: string;
  } | null>(null);

  const specialtyType = CATEGORY_MAP[disease.category]?.type || SpecialtyType.CLINICAL;
  const requirements = GET_REQUIREMENTS(specialtyType);

  const initPatient = useCallback(async () => {
    setInitializing(true);
    setInitError(null);
    try {
      const p = await generatePatientPersona(disease, doctorProfile, demoMode);
      setPatient(p);
      setMessages([
        {
          id: 'welcome-1',
          role: 'patient',
          text: `Γεια σας γιατρέ. Ονομάζομαι ${p.name}. Δεν αισθάνομαι πολύ καλά σήμερα...`,
          timestamp: new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setInitError(err?.message || 'Αποτυχία δημιουργίας εικονικού ασθενούς.');
    } finally {
      setInitializing(false);
    }
  }, [disease, doctorProfile, demoMode]);

  useEffect(() => {
    initPatient();
  }, [initPatient]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      try {
        chatRecognizerRef.current?.stop();
      } catch {}
      try {
        diagnosisRecognizerRef.current?.stop();
      } catch {}
    };
  }, []);

  const stopChatSpeechToText = () => {
    if (chatRecognizerRef.current) {
      try {
        chatRecognizerRef.current.stop();
      } catch {}
      setIsRecordingChat(false);
    }
  };

  const stopDiagnosisSpeechToText = () => {
    if (diagnosisRecognizerRef.current) {
      try {
        diagnosisRecognizerRef.current.stop();
      } catch {}
      setIsRecordingDiagnosis(false);
    }
  };

  const startSpeech = (target: 'chat' | 'diagnosis') => {
    setSpeechErrorMsg(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechErrorMsg(
        'Η αναγνώριση φωνής δεν υποστηρίζεται από το πρόγραμμα περιήγησής σας. Χρησιμοποιήστε πληκτρολόγηση.'
      );
      if (target === 'chat') setInputMethod('typing');
      else setDiagnosisInputMethod('typing');
      return;
    }

    if (target === 'chat') stopDiagnosisSpeechToText();
    else stopChatSpeechToText();

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'el-GR';

      recognition.onstart = () => {
        if (target === 'chat') {
          setIsRecordingChat(true);
          setInputMethod('voice');
        } else {
          setIsRecordingDiagnosis(true);
          setDiagnosisInputMethod('voice');
        }
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        if (target === 'chat') {
          setInput((prev) => (prev ? prev + ' ' + transcript : transcript));
        } else {
          setDiagnosisInput((prev) => (prev ? prev + ' ' + transcript : transcript));
        }
      };

      recognition.onerror = (event: any) => {
        if (target === 'chat') {
          setIsRecordingChat(false);
          setInputMethod('typing');
        } else {
          setIsRecordingDiagnosis(false);
          setDiagnosisInputMethod('typing');
        }
        if (event.error === 'not-allowed') {
          setSpeechErrorMsg(
            'Η πρόσβαση στο μικρόφωνο δεν επιτράπηκε. Ενεργοποιήθηκε αυτόματα η πληκτρολόγηση.'
          );
        } else {
          setSpeechErrorMsg(
            `Σφάλμα αναγνώρισης φωνής (${event.error}). Ενεργοποιήθηκε η πληκτρολόγηση.`
          );
        }
      };

      recognition.onend = () => {
        if (target === 'chat') setIsRecordingChat(false);
        else setIsRecordingDiagnosis(false);
      };

      if (target === 'chat') chatRecognizerRef.current = recognition;
      else diagnosisRecognizerRef.current = recognition;

      recognition.start();
    } catch (err: any) {
      setSpeechErrorMsg(
        `Αποτυχία έναρξης μικροφώνου: ${err?.message || err}. Ενεργοποιήθηκε η πληκτρολόγηση.`
      );
      if (target === 'chat') setInputMethod('typing');
      else setDiagnosisInputMethod('typing');
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !patient || loading) return;
    setActionError(null);

    const trimmed = input.trim();
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'doctor',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }),
    };

    const currentHistory = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'doctor' ? ('user' as const) : ('model' as const),
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    stopChatSpeechToText();

    try {
      const response = await chatWithPatient(patient, disease, currentHistory, trimmed, demoMode);
      const patientResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'patient',
        text: response,
        timestamp: new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, patientResponse]);
    } catch (err: any) {
      setActionError(err?.message || 'Αποτυχία αποστολής μηνύματος στον εικονικό ασθενή.');
    } finally {
      setLoading(false);
    }
  };

  const handlePerformIntervention = async (name: string, isPhysicalExam = false) => {
    if (!name.trim() || !patient || interventionLoading) return;
    setActionError(null);
    setInterventionLoading(true);

    try {
      const historyText = messages
        .map(
          (m) =>
            `${m.role === 'doctor' ? 'Doctor' : m.role === 'system' ? 'Clinical Finding' : 'Patient'}: ${m.text}`
        )
        .join('\n');

      const result = await performMedicalIntervention(
        patient,
        disease,
        name.trim(),
        historyText,
        isPhysicalExam,
        demoMode
      );

      const nowStr = new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' });
      const newAct: PerformedIntervention = {
        id: Date.now().toString(),
        name: name.trim(),
        outcome: result.outcome,
        timestamp: nowStr,
      };
      setInterventions((prev) => [newAct, ...prev]);

      const systemMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'system',
        text: `[${isPhysicalExam ? 'Κλινική Εξέταση' : 'Διαγνωστική Πράξη'}: ${name.trim()}] — ${result.outcome}`,
        timestamp: nowStr,
      };
      setMessages((prev) => [...prev, systemMsg]);

      if (isPhysicalExam) {
        setLastPhysicalExamNote({ name: name.trim(), outcome: result.outcome });
      }

      if (isPhysicalExam && result.pathologicalFinding && result.normalDistractor) {
        const pair: Phase2Finding[] = [
          {
            id: `${Date.now()}-real`,
            text: result.pathologicalFinding,
            isPathological: true,
            selected: false,
            examSource: name.trim(),
          },
          {
            id: `${Date.now()}-alt`,
            text: result.normalDistractor,
            isPathological: false,
            selected: false,
            examSource: name.trim(),
          },
        ];
        // Shuffle order randomly so the true finding isn't always first
        if (Math.random() > 0.5) {
          pair.reverse();
        }
        setPhase2Findings((prev) => [...prev.filter((f) => f.examSource !== name.trim()), ...pair]);
      }
    } catch (err: any) {
      setActionError(err?.message || 'Αποτυχία εκτέλεσης ιατρικής πράξης.');
    } finally {
      setInterventionLoading(false);
    }
  };

  const handleSubmitDiagnosis = async () => {
    if (!diagnosisInput.trim() || !patient || loading) return;
    setActionError(null);
    setLoading(true);
    stopDiagnosisSpeechToText();

    try {
      const p1Selected =
        selectedHistoryNotes.length > 0
          ? `\n[Σημειώσεις Ιστορικού (Φάση 1)]: ${selectedHistoryNotes.join(' | ')}`
          : '';
      const p2Selected =
        phase2Findings.filter((f) => f.selected).length > 0
          ? `\n[Επιλεγμένα Κλινικά Ευρήματα (Φάση 2)]: ${phase2Findings
              .filter((f) => f.selected)
              .map((f) => `${f.examSource}: ${f.text}`)
              .join(' | ')}`
          : '';

      const fullDiagnosisInput = diagnosisInput.trim() + p1Selected + p2Selected;
      const fullHistoryText = messages
        .map(
          (m) =>
            `${m.role === 'doctor' ? 'Doctor' : m.role === 'system' ? 'Clinical Finding' : 'Patient'}: ${m.text}`
        )
        .join('\n');

      const structured = await evaluateDiagnosis(
        patient,
        disease,
        fullDiagnosisInput,
        fullHistoryText,
        interventions.map((i) => ({ name: i.name, outcome: i.outcome })),
        doctorProfile,
        demoMode
      );

      setEvaluation(structured);
      setCurrentPhase(5);
    } catch (err: any) {
      setActionError(err?.message || 'Αποτυχία αξιολόγησης της διάγνωσης. Δοκιμάστε ξανά.');
    } finally {
      setLoading(false);
    }
  };

  const addHistoryNote = () => {
    const trimmed = historyNoteDraft.trim();
    if (!trimmed) return;
    setSelectedHistoryNotes((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setHistoryNoteDraft('');
  };

  if (initializing) {
    return (
      <div className="flex flex-col items-center justify-center h-[55vh] bg-white border border-editorial-border text-editorial-muted gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-editorial-accent" />
        <p className="font-serif italic text-lg text-editorial-text">
          Προετοιμασία εικονικού ασθενούς...
        </p>
      </div>
    );
  }

  if (initError || !patient) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] bg-white border border-editorial-border p-8 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-600" />
        <h3 className="text-xl font-serif italic text-editorial-text">
          Αδυναμία φόρτωσης εικονικού ασθενούς
        </h3>
        <p className="text-sm font-sans text-editorial-muted max-w-md">
          {initError || 'Δεν ήταν δυνατή η δημιουργία του προφίλ ασθενούς.'}
        </p>
        <button
          type="button"
          onClick={initPatient}
          className="px-6 py-2.5 bg-editorial-text text-white font-sans text-xs font-semibold flex items-center gap-2 hover:bg-black transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Επανάληψη Προσπάθειας
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1500px] mx-auto min-h-[640px] lg:h-[calc(100vh-160px)] flex flex-col bg-white border border-editorial-border overflow-hidden shadow-sm">
      {/* Header */}
      <div className="p-5 md:p-6 border-b border-editorial-border bg-editorial-light/70 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white border border-editorial-border rounded-full flex items-center justify-center text-editorial-muted shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-sans font-medium text-editorial-muted">Καρτέλα Ασθενούς</p>
            <h2 className="text-2xl font-serif italic text-editorial-text leading-tight">
              {patient.name}
            </h2>
            <div className="flex flex-wrap gap-2 mt-0.5 text-xs font-sans text-editorial-muted">
              <span className="tabular-nums">{patient.age} ετών</span>
              <span aria-hidden="true">·</span>
              <span>{patient.gender}</span>
              <span aria-hidden="true">·</span>
              <span>{patient.occupation}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowChecklist(!showChecklist)}
            className="hidden lg:flex items-center gap-2 px-3.5 py-2 text-xs font-sans font-medium text-editorial-muted hover:text-editorial-text border border-editorial-border bg-white transition-colors"
          >
            <ListChecks className="w-4 h-4" />
            Κριτήρια
          </button>
          {!evaluation && (
            <button
              type="button"
              onClick={() => setCurrentPhase(currentPhase === 4 ? 1 : 4)}
              className={`flex items-center gap-2 px-5 py-2.5 font-sans text-xs font-semibold transition-colors whitespace-nowrap ${
                currentPhase === 4
                  ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                  : 'bg-editorial-text text-white hover:bg-black'
              }`}
              id="diagnosis-toggle-btn"
            >
              <ClipboardList className="w-4 h-4" />
              {currentPhase === 4 ? 'Επιστροφή στο Ιστορικό' : 'Υποβολή Διάγνωσης'}
            </button>
          )}
        </div>
      </div>

      {/* Phases Bar */}
      <div className="bg-white border-b border-editorial-border px-4 md:px-6 py-3 overflow-x-auto shrink-0">
        <div className="flex items-center justify-between gap-2 min-w-[600px]">
          {PHASES.map((phase) => {
            const IconComponent = phase.icon;
            const isActive = currentPhase === phase.id;
            const isCompleted = currentPhase > phase.id || !!evaluation;
            const isSelectable = (!evaluation && phase.id < 5) || (!!evaluation && phase.id === 5);

            return (
              <button
                key={phase.id}
                type="button"
                disabled={!isSelectable}
                onClick={() => isSelectable && setCurrentPhase(phase.id)}
                className={`flex-1 flex items-center gap-2.5 text-left px-3 py-2 border transition-colors ${
                  isActive
                    ? 'bg-editorial-text text-white border-editorial-text'
                    : isCompleted
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-editorial-bg/60 text-editorial-muted border-editorial-border/70 hover:border-editorial-text hover:text-editorial-text disabled:opacity-60'
                }`}
              >
                <IconComponent className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-sans font-semibold truncate">
                    {phase.label}
                  </span>
                  <span className="block text-[11px] font-serif italic opacity-80 truncate">
                    {phase.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error alert if any action failed */}
      {actionError && (
        <div className="px-6 py-3 bg-red-50 border-b border-red-200 flex items-center justify-between gap-4 text-xs font-sans text-red-800 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold hover:text-red-950"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Sidebar Checklist */}
        {showChecklist && (
          <aside className="hidden lg:block w-64 shrink-0 border-r border-editorial-border bg-editorial-light/40 p-5 overflow-y-auto space-y-5">
            <div>
              <p className="text-xs font-sans font-semibold text-editorial-accent mb-1">
                {specialtyType} Ειδικότητα
              </p>
              <h4 className="text-lg font-serif italic text-editorial-text">
                Κριτήρια Αξιολόγησης
              </h4>
            </div>
            <ul className="space-y-3 font-sans text-xs text-editorial-text/85">
              {requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="font-mono text-editorial-muted mt-0.5">{idx + 1}.</span>
                  <span>{req}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 border-t border-editorial-border text-xs font-serif italic text-editorial-muted leading-relaxed">
              Όλος ο διάλογος ιστορικού και οι ιατρικές πράξεις που εκτελείτε διατηρούνται και συνεκτιμώνται στην τελική κρίση του εξεταστή.
            </div>
          </aside>
        )}

        {/* Left Column: Persistent Clinical Dialogue */}
        <div className="w-full lg:w-1/2 flex flex-col border-b lg:border-b-0 lg:border-r border-editorial-border bg-editorial-bg/30 min-h-[420px] lg:h-full overflow-hidden">
          <div className="px-5 py-3 border-b border-editorial-border bg-white flex items-center justify-between shrink-0">
            <span className="text-xs font-sans font-semibold text-editorial-text">
              Κλινικός Διάλογος & Καταγραφή ({messages.length})
            </span>
            <span className="text-xs font-sans text-editorial-muted">
              Ιστορικό σε πραγματικό χρόνο
            </span>
          </div>

          {speechErrorMsg && (
            <div className="mx-5 mt-3 bg-amber-50 border border-amber-300 p-3 text-xs font-sans text-amber-900 flex items-start justify-between gap-2 shrink-0">
              <span>{speechErrorMsg}</span>
              <button
                type="button"
                onClick={() => setSpeechErrorMsg(null)}
                className="font-bold text-amber-800 hover:text-amber-950"
              >
                ✕
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => {
              const isInterventionMsg =
                m.role === 'system' ||
                m.text.startsWith('[Κλινική Εξέταση:') ||
                m.text.startsWith('[Διαγνωστική Πράξη:');
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'doctor' ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[11px] font-sans text-editorial-muted mb-1 px-1">
                    {m.role === 'doctor' ? 'Ιατρός' : isInterventionMsg ? 'Εύρημα Πράξης' : patient.name}{' '}
                    · <span className="font-mono tabular-nums">{m.timestamp}</span>
                  </span>
                  <div
                    className={`max-w-[90%] p-3.5 border text-sm font-serif leading-relaxed ${
                      isInterventionMsg
                        ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                        : m.role === 'doctor'
                          ? 'bg-editorial-text text-white border-editorial-text'
                          : 'bg-white text-editorial-text border-editorial-border'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
            {loading && currentPhase !== 4 && (
              <div className="flex justify-start">
                <div className="bg-white px-4 py-3 border border-editorial-border text-xs font-sans text-editorial-muted flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Ο ασθενής απαντά...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Persistent Chat Input Bar */}
          {!evaluation && (
            <div className="p-4 border-t border-editorial-border bg-white space-y-2.5 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-sans font-medium text-editorial-muted">
                  Ερώτηση προς τον ασθενή
                </span>
                <div className="flex bg-editorial-light p-0.5 border border-editorial-border text-[11px] font-sans">
                  <button
                    type="button"
                    onClick={() => {
                      setInputMethod('typing');
                      stopChatSpeechToText();
                    }}
                    className={`px-2.5 py-1 font-medium transition-colors ${
                      inputMethod === 'typing'
                        ? 'bg-editorial-text text-white'
                        : 'text-editorial-muted hover:text-editorial-text'
                    }`}
                  >
                    Κείμενο
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMethod('voice')}
                    className={`px-2.5 py-1 font-medium transition-colors ${
                      inputMethod === 'voice'
                        ? 'bg-editorial-text text-white'
                        : 'text-editorial-muted hover:text-editorial-text'
                    }`}
                  >
                    Φωνή
                  </button>
                </div>
              </div>

              {inputMethod === 'voice' ? (
                <div className="space-y-2">
                  {input && (
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      rows={2}
                      className="w-full p-2.5 text-sm font-serif bg-editorial-bg/40 border border-editorial-border focus:outline-none focus:border-editorial-text"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        isRecordingChat ? stopChatSpeechToText() : startSpeech('chat')
                      }
                      className={`px-4 py-2 text-xs font-sans font-semibold text-white flex items-center gap-2 ${
                        isRecordingChat
                          ? 'bg-red-600 hover:bg-red-700'
                          : 'bg-editorial-accent hover:brightness-95'
                      }`}
                    >
                      {isRecordingChat ? (
                        <>
                          <MicOff className="w-3.5 h-3.5" />
                          Διακοπή Ηχογράφησης
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" />
                          Έναρξη Ομιλίας
                        </>
                      )}
                    </button>
                    {input.trim() && (
                      <button
                        type="button"
                        onClick={handleSendMessage}
                        disabled={loading}
                        className="px-4 py-2 bg-editorial-text hover:bg-black text-white text-xs font-sans font-semibold disabled:opacity-50"
                      >
                        Αποστολή →
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="chat-input"
                    type="text"
                    placeholder="Κάντε μια ερώτηση στον ασθενή..."
                    className="flex-1 px-3.5 py-2.5 bg-editorial-bg/40 border border-editorial-border focus:outline-none focus:border-editorial-text text-sm font-serif"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <button
                    id="send-btn"
                    type="button"
                    onClick={handleSendMessage}
                    disabled={loading || !input.trim()}
                    className="px-5 py-2.5 bg-editorial-text hover:bg-black text-white font-sans text-xs font-semibold disabled:opacity-50 shrink-0"
                  >
                    Αποστολή
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Phase Workspace */}
        <div className="w-full lg:w-1/2 flex flex-col p-5 md:p-6 overflow-y-auto bg-editorial-light/25">
          <AnimatePresence mode="wait">
            {currentPhase === 5 && evaluation ? (
              <motion.div
                key="phase5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="border-b border-editorial-border pb-3">
                  <p className="text-xs font-sans font-semibold text-editorial-accent">
                    Φάση 5: Έκθεση Εξεταστή
                  </p>
                  <h3 className="text-2xl font-serif italic text-editorial-text">
                    Αναλυτική Κλινική Ανατροφοδότηση
                  </h3>
                  <p className="text-xs font-sans text-editorial-muted mt-1">
                    Πραγματική Διάγνωση: <strong className="text-editorial-text">{disease.name}</strong>
                    {disease.icd10Code ? ` (ICD-10: ${disease.icd10Code})` : ''}
                  </p>
                </div>

                <StructuredEvaluationView evaluation={evaluation} compact />

                <button
                  type="button"
                  onClick={() => onComplete(evaluation.score, evaluation.summary, evaluation)}
                  className="w-full py-4 bg-editorial-text hover:bg-black text-white font-sans text-xs font-semibold transition-colors"
                >
                  Συνέχεια στη Σύνοψη & Πιστοποίηση →
                </button>
              </motion.div>
            ) : currentPhase === 4 ? (
              <motion.div
                key="phase4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col space-y-4"
              >
                <div className="border-b border-editorial-border pb-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-sans font-semibold text-editorial-accent">
                      Φάση 4: Κατάθεση Φακέλου
                    </p>
                    <h3 className="text-2xl font-serif italic text-editorial-text">
                      Διάγνωση & Θεραπευτικό Πλάνο
                    </h3>
                  </div>
                  <div className="flex bg-white p-0.5 border border-editorial-border text-[11px] font-sans">
                    <button
                      type="button"
                      onClick={() => {
                        setDiagnosisInputMethod('typing');
                        stopDiagnosisSpeechToText();
                      }}
                      className={`px-2.5 py-1 font-medium ${
                        diagnosisInputMethod === 'typing'
                          ? 'bg-editorial-text text-white'
                          : 'text-editorial-muted'
                      }`}
                    >
                      Κείμενο
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiagnosisInputMethod('voice')}
                      className={`px-2.5 py-1 font-medium ${
                        diagnosisInputMethod === 'voice'
                          ? 'bg-editorial-text text-white'
                          : 'text-editorial-muted'
                      }`}
                    >
                      Υπαγόρευση
                    </button>
                  </div>
                </div>

                {diagnosisInputMethod === 'voice' && (
                  <div className="bg-white border border-editorial-border p-4 flex items-center justify-between gap-3">
                    <p className="text-xs font-sans text-editorial-muted">
                      {isRecordingDiagnosis
                        ? 'Η υπαγόρευση είναι ενεργή στα ελληνικά...'
                        : 'Υπαγορεύστε τον κλινικό φάκελο με τη φωνή σας.'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        isRecordingDiagnosis
                          ? stopDiagnosisSpeechToText()
                          : startSpeech('diagnosis')
                      }
                      className={`px-4 py-2 text-xs font-sans font-semibold text-white flex items-center gap-1.5 shrink-0 ${
                        isRecordingDiagnosis ? 'bg-red-600' : 'bg-editorial-accent'
                      }`}
                    >
                      {isRecordingDiagnosis ? (
                        <>
                          <MicOff className="w-3.5 h-3.5" /> Διακοπή
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" /> Υπαγόρευση
                        </>
                      )}
                    </button>
                  </div>
                )}

                <textarea
                  id="diagnosis-textarea"
                  className="flex-1 min-h-[260px] w-full p-4 bg-white border border-editorial-border focus:outline-none focus:border-editorial-text text-sm font-serif leading-relaxed"
                  placeholder="Καταγράψτε την τελική διάγνωση, τη διαφορική διάγνωση, την ερμηνεία των ευρημάτων και το προτεινόμενο θεραπευτικό πλάνο παρακολούθησης..."
                  value={diagnosisInput}
                  onChange={(e) => setDiagnosisInput(e.target.value)}
                />

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPhase(3)}
                    className="flex-1 py-3.5 border border-editorial-border bg-white hover:bg-editorial-light text-editorial-text font-sans text-xs font-semibold transition-colors"
                  >
                    ← Πίσω στα Διαγνωστικά
                  </button>
                  <button
                    id="submit-diagnosis-btn"
                    type="button"
                    onClick={handleSubmitDiagnosis}
                    disabled={loading || !diagnosisInput.trim()}
                    className="flex-1 py-3.5 bg-editorial-accent hover:brightness-95 text-white font-sans text-xs font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Αξιολόγηση...
                      </>
                    ) : (
                      'Υποβολή & Αξιολόγηση →'
                    )}
                  </button>
                </div>
              </motion.div>
            ) : currentPhase === 3 ? (
              <motion.div
                key="phase3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col space-y-4"
              >
                <div className="border-b border-editorial-border pb-3">
                  <p className="text-xs font-sans font-semibold text-editorial-accent">
                    Φάση 3: Διαγνωστικός Έλεγχος ({specialtyType})
                  </p>
                  <h3 className="text-2xl font-serif italic text-editorial-text">
                    Εργαστηριακές & Ειδικές Πράξεις
                  </h3>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-sans font-medium text-editorial-muted">
                    Επιλέξτε διαγνωστική ή θεραπευτική πράξη:
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(disease.suggestedProcedures && disease.suggestedProcedures.length > 0
                      ? disease.suggestedProcedures
                      : PROCEDURES_BY_SPECIALTY[specialtyType]
                    ).map((proc, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={interventionLoading || loading}
                        onClick={() => handlePerformIntervention(proc, false)}
                        className="w-full p-3 bg-white border border-editorial-border hover:border-editorial-accent text-left flex items-center gap-2.5 text-xs font-sans font-medium text-editorial-text disabled:opacity-50 transition-colors"
                      >
                        <Microscope className="w-4 h-4 text-editorial-accent shrink-0" />
                        <span>{proc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-3 border border-editorial-border space-y-2">
                  <label className="block text-xs font-sans font-medium text-editorial-muted">
                    Ελεύθερη εντολή εξέτασης / πράξης:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="π.χ. Αξονική Τομογραφία Θώρακος, Γενική Αίματος, PCR..."
                      className="flex-1 px-3 py-2 bg-editorial-bg/40 border border-editorial-border focus:outline-none focus:border-editorial-text text-xs font-serif"
                      value={customIntervention}
                      onChange={(e) => setCustomIntervention(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customIntervention.trim()) {
                          handlePerformIntervention(customIntervention, false);
                          setCustomIntervention('');
                        }
                      }}
                      disabled={interventionLoading || loading}
                    />
                    <button
                      type="button"
                      disabled={interventionLoading || loading || !customIntervention.trim()}
                      onClick={() => {
                        handlePerformIntervention(customIntervention, false);
                        setCustomIntervention('');
                      }}
                      className="px-4 py-2 bg-editorial-text hover:bg-black text-white text-xs font-sans font-semibold disabled:opacity-50 shrink-0"
                    >
                      Εκτέλεση
                    </button>
                  </div>
                </div>

                {/* Interventions Ledger */}
                <div className="flex-1 bg-white border border-editorial-border p-4 space-y-3 min-h-[160px]">
                  <div className="flex items-center justify-between border-b border-editorial-border pb-2">
                    <span className="text-xs font-sans font-semibold text-editorial-muted">
                      Αποτελέσματα Πράξεων ({interventions.length})
                    </span>
                    {interventionLoading && (
                      <span className="text-xs font-sans text-editorial-accent flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Εκτέλεση...
                      </span>
                    )}
                  </div>
                  {interventions.length === 0 ? (
                    <p className="text-xs font-serif italic text-editorial-muted py-6 text-center">
                      Δεν έχει εκτελεστεί ακόμα κάποια εξέταση ή πράξη.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                      {interventions.map((act) => (
                        <div
                          key={act.id}
                          className="p-3 bg-editorial-bg/40 border border-editorial-border space-y-1.5"
                        >
                          <div className="flex justify-between text-xs font-sans">
                            <span className="font-semibold text-editorial-text">{act.name}</span>
                            <span className="font-mono text-editorial-muted">{act.timestamp}</span>
                          </div>
                          <p className="text-xs font-serif leading-relaxed text-editorial-text/90">
                            {act.outcome}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPhase(2)}
                    className="flex-1 py-3.5 border border-editorial-border bg-white hover:bg-editorial-light text-editorial-text font-sans text-xs font-semibold"
                  >
                    ← Φάση 2: Κλινική Εξέταση
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPhase(4)}
                    className="flex-1 py-3.5 bg-editorial-text hover:bg-black text-white font-sans text-xs font-semibold"
                  >
                    Φάση 4: Διάγνωση →
                  </button>
                </div>
              </motion.div>
            ) : currentPhase === 2 ? (
              <motion.div
                key="phase2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col space-y-4"
              >
                <div className="border-b border-editorial-border pb-3">
                  <p className="text-xs font-sans font-semibold text-editorial-accent">
                    Φάση 2: Φυσική Εξέταση
                  </p>
                  <h3 className="text-2xl font-serif italic text-editorial-text">
                    Κλινική Επισκόπηση & Ευρήματα
                  </h3>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-sans font-medium text-editorial-muted">
                    Επιλέξτε φυσική εξέταση (τα αποτελέσματα καταγράφονται και στον διάλογο):
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {CLINICAL_EXAMS.map((exam, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={interventionLoading || loading}
                        onClick={() => handlePerformIntervention(exam, true)}
                        className="w-full p-2.5 bg-white border border-editorial-border hover:border-editorial-accent text-left flex items-center gap-2.5 text-xs font-sans font-medium text-editorial-text disabled:opacity-50 transition-colors"
                      >
                        <Stethoscope className="w-4 h-4 text-blue-700 shrink-0" />
                        <span>{exam}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Latest Physical Exam Note (visible directly in Phase 2) */}
                {lastPhysicalExamNote && (
                  <div className="bg-amber-50/70 border border-amber-200 p-3.5 space-y-1">
                    <p className="text-[11px] font-sans font-semibold text-amber-900">
                      Τελευταία Εξέταση: {lastPhysicalExamNote.name}
                    </p>
                    <p className="text-xs font-serif text-amber-950 leading-relaxed">
                      {lastPhysicalExamNote.outcome}
                    </p>
                  </div>
                )}

                {/* Exam-matched Findings Selection */}
                <div className="flex-1 bg-white border border-editorial-border p-4 space-y-3 min-h-[160px]">
                  <div className="flex items-center justify-between border-b border-editorial-border pb-2">
                    <span className="text-xs font-sans font-semibold text-editorial-muted">
                      Επιλογή Σημαντικών Ευρημάτων ({phase2Findings.filter((f) => f.selected).length})
                    </span>
                    {interventionLoading && (
                      <span className="text-xs font-sans text-editorial-accent flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Εξέταση...
                      </span>
                    )}
                  </div>

                  {phase2Findings.length === 0 ? (
                    <p className="text-xs font-serif italic text-editorial-muted py-5 text-center">
                      Εκτελέστε μία ή περισσότερες κλινικές εξετάσεις παραπάνω και επιλέξτε τα πραγματικά ευρήματα που παρατηρήσατε.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {phase2Findings.map((finding) => (
                        <button
                          key={finding.id}
                          type="button"
                          onClick={() =>
                            setPhase2Findings((prev) =>
                              prev.map((f) =>
                                f.id === finding.id ? { ...f, selected: !f.selected } : f
                              )
                            )
                          }
                          className={`w-full text-left p-3 border transition-colors ${
                            finding.selected
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : 'bg-editorial-bg/40 border-editorial-border hover:border-editorial-text text-editorial-text'
                          }`}
                        >
                          <div className="flex justify-between items-center text-[11px] font-sans text-editorial-muted mb-1">
                            <span className="truncate">{finding.examSource}</span>
                            <span className="font-semibold shrink-0 ml-2">
                              {finding.selected ? '✓ Επιλεγμένο' : 'Επιλογή'}
                            </span>
                          </div>
                          <p className="text-xs font-serif leading-relaxed">{finding.text}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPhase(1)}
                    className="flex-1 py-3.5 border border-editorial-border bg-white hover:bg-editorial-light text-editorial-text font-sans text-xs font-semibold"
                  >
                    ← Φάση 1: Ιστορικό
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPhase(3)}
                    className="flex-1 py-3.5 bg-editorial-text hover:bg-black text-white font-sans text-xs font-semibold"
                  >
                    Φάση 3: Διαγνωστικά →
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="phase1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="border-b border-editorial-border pb-3">
                    <p className="text-xs font-sans font-semibold text-editorial-accent">
                      Φάση 1: Λήψη Ιστορικού
                    </p>
                    <h3 className="text-2xl font-serif italic text-editorial-text">
                      Κλινικός Διάλογος
                    </h3>
                  </div>

                  <div className="bg-white p-4 border border-editorial-border space-y-3">
                    <div className="flex items-start gap-2 text-xs font-serif text-editorial-text leading-relaxed">
                      <Info className="w-4 h-4 text-editorial-accent shrink-0 mt-0.5" />
                      <p>
                        Συζητήστε με τον/την <strong>{patient.name}</strong> για τα συμπτώματα, τη
                        διάρκεια, το ατομικό και οικογενειακό ιστορικό και τη φαρμακευτική αγωγή.
                      </p>
                    </div>

                    <div className="pt-2 border-t border-editorial-border/60 space-y-2">
                      <p className="text-xs font-sans font-medium text-editorial-muted">
                        Προτεινόμενες ερωτήσεις εκκίνησης:
                      </p>
                      <div className="grid grid-cols-1 gap-1.5">
                        {[
                          'Πείτε μου αναλυτικά τι σας ενοχλεί σήμερα;',
                          'Πότε ξεκίνησαν τα συμπτώματα και πώς εξελίχθηκαν;',
                          'Υπάρχουν συνοδά συμπτώματα όπως πυρετός, δύσπνοια ή ναυτία;',
                          'Έχετε γνωστό ιατρικό ιστορικό, αλλεργίες ή παίρνετε κάποια φάρμακα;',
                        ].map((q, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setInputMethod('typing');
                              setInput(q);
                              document.getElementById('chat-input')?.focus();
                            }}
                            className="text-xs text-left font-serif italic bg-editorial-bg/50 hover:bg-editorial-light p-2.5 border border-editorial-border text-editorial-text transition-colors"
                          >
                            «{q}»
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Doctor's own clinical notes (doesn't leak true findings!) */}
                  <div className="bg-white p-4 border border-editorial-border space-y-2.5">
                    <p className="text-xs font-sans font-semibold text-editorial-text">
                      Σημειώσεις Ιστορικού (προαιρετικά)
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={historyNoteDraft}
                        onChange={(e) => setHistoryNoteDraft(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addHistoryNote()}
                        placeholder="Καταγράψτε βασικό εύρημα ιστορικού..."
                        className="flex-1 px-3 py-2 text-xs font-serif bg-editorial-bg/40 border border-editorial-border focus:outline-none focus:border-editorial-text"
                      />
                      <button
                        type="button"
                        onClick={addHistoryNote}
                        disabled={!historyNoteDraft.trim()}
                        className="px-3.5 py-2 bg-editorial-text text-white text-xs font-sans font-semibold disabled:opacity-40"
                      >
                        Προσθήκη
                      </button>
                    </div>
                    {selectedHistoryNotes.length > 0 && (
                      <ul className="space-y-1.5 pt-1">
                        {selectedHistoryNotes.map((note, idx) => (
                          <li
                            key={idx}
                            className="flex items-center justify-between gap-2 text-xs font-serif bg-editorial-bg/50 px-3 py-1.5 border border-editorial-border"
                          >
                            <span>{note}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedHistoryNotes((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-editorial-muted hover:text-red-600 font-sans font-bold"
                            >
                              ✕
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPhase(2)}
                  className="w-full py-3.5 bg-editorial-text hover:bg-black text-white font-sans text-xs font-semibold transition-colors"
                >
                  Προχωρήστε στη Φάση 2: Κλινική Εξέταση →
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
