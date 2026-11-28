/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  Microscope,
  Scissors,
  Stethoscope,
  Search,
  Brain,
  UserCheck,
  RefreshCw,
  Award,
  AlertCircle,
  X,
  Settings,
  CheckCircle2,
  Printer,
  Trash2,
  Download,
  Sparkles,
  FlaskConical,
} from 'lucide-react';
import {
  Disease,
  DiseaseCategory,
  CATEGORY_MAP,
  SpecialtyType,
  GreekRegion,
  EvaluationResult,
  EvaluationStep,
  DoctorProfile,
  CaseDifficulty,
  ArchivedCase,
  ServerHealthStatus,
  DOCTOR_GRADE_LABELS,
  WORK_SETTING_LABELS,
  DIFFICULTY_LABELS,
  GREEK_MEDICAL_ASSOCIATIONS,
  calculateYearsOfExperience,
  getDoctorInitials,
} from './types';
import { EvaluationHub, CompletionMetadata } from './components/EvaluationHub';
import { DoctorProfileSetup } from './components/DoctorProfileSetup';
import { ProgressDashboard } from './components/ProgressDashboard';
import { StructuredEvaluationView } from './components/StructuredEvaluationView';
import { CertificateCard } from './components/CertificateCard';
import { generateDiseaseOnTheFly, getServerHealth } from './services/geminiService';
import { getDiseaseSuggestions } from './diseaseSuggestions';

const DEFAULT_DOCTOR_PROFILE: DoctorProfile = {
  fullName: 'Δρ. Κωνσταντίνος Παπαδόπουλος',
  amNumber: 'AM-94031',
  medicalAssociation: GREEK_MEDICAL_ASSOCIATIONS[0],
  grade: 'resident_b',
  primarySpecialty: '',
  careerStartDate: '2021-01-15',
  workSetting: 'hospital',
  location: {
    region: GreekRegion.ATTICA,
    city: 'Αθήνα',
    setting: 'urban',
  },
};

function safeLoadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

const normalizeGreek = (text: string): string => {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
};

interface CategoryCardProps {
  category: DiseaseCategory;
  onClick: (cat: DiseaseCategory) => void;
  info: { el: string; en: string; type: SpecialtyType };
  completedCount?: number;
}

const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  onClick,
  info,
  completedCount = 0,
}) => (
  <motion.button
    type="button"
    whileHover={{ y: -3 }}
    transition={{ duration: 0.16 }}
    onClick={() => onClick(category)}
    className="bg-white border border-editorial-border p-7 text-left hover:border-editorial-text transition-colors group relative flex flex-col justify-between gap-5"
  >
    <div className="flex items-start justify-between gap-4">
      <div className="p-3 bg-editorial-light text-editorial-text group-hover:bg-editorial-text group-hover:text-white transition-colors">
        {info.type === SpecialtyType.CLINICAL ? (
          <Stethoscope className="w-6 h-6" />
        ) : info.type === SpecialtyType.SURGICAL ? (
          <Scissors className="w-6 h-6" />
        ) : (
          <Microscope className="w-6 h-6" />
        )}
      </div>

      {completedCount > 0 && (
        <span className="text-xs font-sans font-semibold text-emerald-800 tabular-nums">
          {completedCount} {completedCount === 1 ? 'περιστατικό' : 'περιστατικά'}
        </span>
      )}
    </div>

    <div className="space-y-1">
      <p className="text-xs font-sans text-editorial-muted">
        {info.type} · {info.en}
      </p>
      <h3 className="text-xl font-serif italic text-editorial-text leading-snug">{info.el}</h3>
    </div>
  </motion.button>
);

export default function App() {
  const [selectedType, setSelectedType] = useState<SpecialtyType | 'ALL'>('ALL');
  const [specialtySearch, setSpecialtySearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DiseaseCategory | null>(null);
  const [selectedDisease, setSelectedDisease] = useState<Disease | null>(null);
  const [viewMode, setViewMode] = useState<'categories' | 'dashboard'>('categories');
  const [initialStep, setInitialStep] = useState<EvaluationStep>('basic-sciences');

  const [appMode, setAppMode] = useState<'practice' | 'certification'>('practice');
  const [difficulty, setDifficulty] = useState<CaseDifficulty>('standard');
  const [customTopic, setCustomTopic] = useState('');
  const [archiveFilter, setArchiveFilter] = useState<'all' | 'certified' | 'practice'>('all');

  const [serverHealth, setServerHealth] = useState<ServerHealthStatus | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile>(() => {
    const saved = safeLoadJSON<Partial<DoctorProfile> | null>('medisim_doctor_profile', null);
    if (!saved) return DEFAULT_DOCTOR_PROFILE;
    return {
      ...DEFAULT_DOCTOR_PROFILE,
      ...saved,
      location: {
        ...DEFAULT_DOCTOR_PROFILE.location,
        ...(saved.location || {}),
      },
    };
  });

  const [hasCustomizedProfile, setHasCustomizedProfile] = useState<boolean>(() => {
    return Boolean(localStorage.getItem('medisim_doctor_profile'));
  });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGeneratingDisease, setIsGeneratingDisease] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [selectedArchivedCase, setSelectedArchivedCase] = useState<ArchivedCase | null>(null);

  const [archivedCases, setArchivedCases] = useState<ArchivedCase[]>(() =>
    safeLoadJSON<ArchivedCase[]>('medisim_completed_archive', [])
  );

  const checkHealth = useCallback(async () => {
    try {
      const status = await getServerHealth();
      setServerHealth(status);
      if (!status.apiKeyConfigured) {
        setDemoMode(true);
      }
    } catch {
      setServerHealth(null);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  // Close open modals with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedArchivedCase) setSelectedArchivedCase(null);
      else if (isResetModalOpen) setIsResetModalOpen(false);
      else if (isProfileModalOpen) setIsProfileModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedArchivedCase, isResetModalOpen, isProfileModalOpen]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const categories = useMemo(
    () => Object.values(DiseaseCategory).sort((a, b) => a.localeCompare(b, 'el')),
    []
  );

  const categoryCounts = useMemo(() => {
    const counts = {
      ALL: categories.length,
      [SpecialtyType.CLINICAL]: 0,
      [SpecialtyType.SURGICAL]: 0,
      [SpecialtyType.LABORATORY]: 0,
    };
    for (const c of categories) {
      counts[CATEGORY_MAP[c].type] += 1;
    }
    return counts;
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = normalizeGreek(specialtySearch.trim());
    return categories.filter((c) => {
      const info = CATEGORY_MAP[c];
      const matchesType = selectedType === 'ALL' || info.type === selectedType;
      if (!q) return matchesType;
      return (
        matchesType &&
        (normalizeGreek(info.el).includes(q) || normalizeGreek(info.en).includes(q))
      );
    });
  }, [categories, selectedType, specialtySearch]);

  const filteredArchive = useMemo(() => {
    if (archiveFilter === 'certified') {
      return archivedCases.filter((c) => c.passedCertification);
    }
    if (archiveFilter === 'practice') {
      return archivedCases.filter((c) => c.appMode === 'practice');
    }
    return archivedCases;
  }, [archivedCases, archiveFilter]);

  const experienceYears = calculateYearsOfExperience(doctorProfile.careerStartDate);
  const doctorInitials = getDoctorInitials(doctorProfile.fullName);
  const isCredentialsComplete =
    doctorProfile.fullName.trim().length >= 4 && doctorProfile.amNumber.trim().length >= 3;

  const handleSaveProfile = (profile: DoctorProfile) => {
    setDoctorProfile(profile);
    setHasCustomizedProfile(true);
    try {
      localStorage.setItem('medisim_doctor_profile', JSON.stringify(profile));
    } catch {}
    setIsProfileModalOpen(false);
    showToast('success', 'Το προφίλ ιατρού αποθηκεύτηκε επιτυχώς.');
  };

  const handleCategorySelect = (category: DiseaseCategory) => {
    setSelectedCategory(category);
    setCustomTopic('');
    setGenerationError(null);
    setViewMode('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startFullEvaluation = async (step: EvaluationStep = 'basic-sciences') => {
    if (!selectedCategory) return;

    if (appMode === 'certification' && !isCredentialsComplete) {
      setGenerationError(
        'Για επίσημη εξέταση πιστοποίησης απαιτείται πλήρες Ονοματεπώνυμο και Αριθμός Μητρώου (Α.Μ.) στο Προφίλ Ιατρού.'
      );
      setIsProfileModalOpen(true);
      return;
    }

    setGenerationError(null);
    setIsGeneratingDisease(true);

    try {
      // Only exclude already mastered cases (>= 70%) so failed attempts can be retried
      const excludedTopics = archivedCases
        .filter((c) => c.disease.category === selectedCategory && c.score >= 70)
        .map((c) => c.disease.name);

      // In certification mode, topic is always blind/randomly generated for exam integrity
      const topicToPass = appMode === 'practice' ? customTopic.trim() || undefined : undefined;

      const dynamicD = await generateDiseaseOnTheFly(
        selectedCategory,
        topicToPass,
        excludedTopics,
        doctorProfile,
        difficulty,
        demoMode
      );

      setSelectedDisease(dynamicD);
      setInitialStep(step);
    } catch (err: any) {
      const msg =
        err?.message || 'Αποτυχία σύνθεσης περιστατικού από το AI. Παρακαλούμε δοκιμάστε ξανά.';
      setGenerationError(msg);
      showToast('error', msg);
    } finally {
      setIsGeneratingDisease(false);
    }
  };

  const handleSimComplete = (
    disease: Disease,
    results: EvaluationResult[],
    meta: CompletionMetadata
  ) => {
    const basicRes = results.find((r) => r.step === 'basic-sciences');
    const recentRes = results.find((r) => r.step === 'recent-developments');
    const patientRes = results.find((r) => r.step === 'patient');

    const basicScore = basicRes?.score ?? 0;
    const recentScore = recentRes?.score ?? 0;
    const patientScore = patientRes?.score ?? 0;
    const avgScore = Math.round((basicScore + recentScore + patientScore) / 3);

    const newArchiveItem: ArchivedCase = {
      id: `${disease.id}-${Date.now()}`,
      disease,
      score: avgScore,
      basicScore,
      basicCorrect: basicRes?.correctCount,
      basicTotal: basicRes?.totalCount,
      recentScore,
      recentCorrect: recentRes?.correctCount,
      recentTotal: recentRes?.totalCount,
      patientScore,
      timestamp:
        new Date().toLocaleDateString('el-GR') +
        ' ' +
        new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }),
      issuedDate: meta.issuedDate,
      certHash: meta.certHash,
      appMode,
      passedCertification: meta.passedCertification,
      candidateName: doctorProfile.fullName,
      candidateAM: doctorProfile.amNumber,
      candidateAssociation: doctorProfile.medicalAssociation,
      structuredEvaluation: patientRes?.structuredEvaluation,
      feedback: patientRes?.feedback,
    };

    setArchivedCases((prev) => {
      const updated = [newArchiveItem, ...prev];
      try {
        localStorage.setItem('medisim_completed_archive', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleDeleteArchivedCase = (caseId: string) => {
    setArchivedCases((prev) => {
      const updated = prev.filter((c) => c.id !== caseId);
      try {
        localStorage.setItem('medisim_completed_archive', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setSelectedArchivedCase(null);
    showToast('success', 'Το περιστατικό αφαιρέθηκε από το αρχείο.');
  };

  const handleExportArchive = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        doctorProfile,
        archivedCases,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medisim-archive-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('success', 'Το αντίγραφο ασφαλείας εξήχθη επιτυχώς.');
    } catch {
      showToast('error', 'Αποτυχία εξαγωγής αρχείου.');
    }
  };

  const handleConfirmResetProgress = () => {
    setArchivedCases([]);
    try {
      localStorage.removeItem('medisim_completed_archive');
      localStorage.removeItem('medisim_progress');
      localStorage.removeItem('medisim_practice_scores');
    } catch {}
    setIsResetModalOpen(false);
    showToast('success', 'Όλο το ιστορικό προόδου μηδενίστηκε.');
  };

  const suggestionsForCategory = selectedCategory ? getDiseaseSuggestions(selectedCategory) : [];

  return (
    <div className="min-h-screen bg-editorial-bg text-editorial-text font-serif flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-editorial-border sticky top-0 bg-editorial-bg/95 backdrop-blur-md z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(null);
                setSelectedDisease(null);
                setViewMode('categories');
              }}
              className="text-xl md:text-2xl font-sans font-extrabold tracking-tight text-editorial-text whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
            >
              MediSim
            </button>

            {serverHealth && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-sans font-semibold border ${
                  demoMode
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}
              >
                {demoMode ? (
                  <>
                    <FlaskConical className="w-3 h-3" />
                    Demo
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3" />
                    Live AI
                  </>
                )}
              </span>
            )}
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-sans font-medium text-editorial-muted">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(null);
                setSelectedDisease(null);
                setViewMode('categories');
              }}
              className="hover:text-editorial-text transition-colors whitespace-nowrap shrink-0"
            >
              Ευρετήριο Ειδικοτήτων
            </button>
            {doctorProfile.primarySpecialty && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDisease(null);
                  handleCategorySelect(doctorProfile.primarySpecialty as DiseaseCategory);
                }}
                className="hover:text-editorial-text transition-colors whitespace-nowrap shrink-0"
              >
                Η Ειδικότητά μου
              </button>
            )}
            {archivedCases.length > 0 && (
              <a
                href="#archived-cases"
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedDisease(null);
                  setViewMode('categories');
                }}
                className="hover:text-editorial-text transition-colors whitespace-nowrap shrink-0"
              >
                Αρχείο ({archivedCases.length})
              </a>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-3 px-3 py-1.5 bg-white border border-editorial-border hover:border-editorial-text transition-colors shrink-0"
            aria-label="Άνοιγμα Προφίλ Ιατρού"
          >
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-xs font-sans font-semibold text-editorial-text whitespace-nowrap">
                {DOCTOR_GRADE_LABELS[doctorProfile.grade]}
              </span>
              <span className="text-[11px] font-sans text-editorial-muted tabular-nums whitespace-nowrap">
                {experienceYears} {experienceYears === 1 ? 'έτος' : 'έτη'} ·{' '}
                {WORK_SETTING_LABELS[doctorProfile.workSetting]}
              </span>
            </div>
            <div className="w-9 h-9 bg-editorial-text text-white flex items-center justify-center text-xs font-sans font-bold shrink-0">
              {doctorInitials}
            </div>
          </button>
        </div>
      </header>

      {/* AI / Demo Mode Status Banner */}
      {serverHealth && !serverHealth.apiKeyConfigured && !selectedDisease && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans text-amber-950">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Λειτουργία Επίδειξης (Demo Mode):</strong> Δεν έχει οριστεί ακόμη το{' '}
                <code className="bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">
                  GEMINI_API_KEY
                </code>{' '}
                στο <code className="bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">.env.local</code>.
                Μπορείτε να δοκιμάσετε ολόκληρη τη ροή (Κουίζ, Εικονικός Ασθενής, Πιστοποιητικό) άμεσα.
              </span>
            </div>
            <button
              type="button"
              onClick={checkHealth}
              className="inline-flex items-center gap-1.5 font-semibold text-amber-900 hover:underline shrink-0 self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Επανέλεγχος API Key
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`fixed top-20 right-4 z-50 max-w-sm border px-4 py-3 shadow-lg font-sans text-xs flex items-center gap-2.5 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-2 font-bold opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile Modal */}
      {isProfileModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProfileModalOpen(false);
          }}
        >
          <DoctorProfileSetup
            initialProfile={doctorProfile}
            onComplete={handleSaveProfile}
            onCancel={() => setIsProfileModalOpen(false)}
          />
        </div>
      )}

      {/* Reset Progress Confirmation Modal */}
      {isResetModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsResetModalOpen(false);
          }}
        >
          <div className="bg-white border border-editorial-border max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <Trash2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h3 className="text-lg font-serif italic text-editorial-text">
                  Μηδενισμός Ιστορικού Προόδου
                </h3>
                <p className="text-xs font-sans text-editorial-muted leading-relaxed">
                  Θέλετε σίγουρα να διαγράψετε όλα τα αρχειοθετημένα περιστατικά και τα
                  πιστοποιητικά από αυτή τη συσκευή; Η ενέργεια δεν αναιρείται.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-editorial-border">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 border border-editorial-border text-xs font-sans font-semibold text-editorial-muted hover:text-editorial-text"
              >
                Ακύρωση
              </button>
              <button
                type="button"
                onClick={handleConfirmResetProgress}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-sans font-semibold"
              >
                Οριστική Διαγραφή
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Archived Case Review & Certificate Reprint Modal */}
      {selectedArchivedCase && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 print-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedArchivedCase(null);
          }}
        >
          <div className="bg-editorial-bg border border-editorial-border max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl print-modal-container">
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-editorial-border shrink-0">
              <div>
                <p className="text-xs font-sans text-editorial-muted">
                  {CATEGORY_MAP[selectedArchivedCase.disease.category]?.el ||
                    selectedArchivedCase.disease.category}{' '}
                  · {selectedArchivedCase.timestamp}
                </p>
                <h3 className="text-xl font-serif italic text-editorial-text">
                  {selectedArchivedCase.disease.name}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDeleteArchivedCase(selectedArchivedCase.id)}
                  className="p-2 text-red-600 hover:bg-red-50 transition-colors"
                  title="Διαγραφή περιστατικού"
                  aria-label="Διαγραφή περιστατικού"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedArchivedCase(null)}
                  className="p-2 text-editorial-muted hover:text-editorial-text"
                  aria-label="Κλείσιμο"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-sans">
                <div className="bg-white border border-editorial-border p-4 text-center">
                  <p className="text-xs text-editorial-muted">Συνολικό Σκορ</p>
                  <p className="text-2xl font-mono font-bold tabular-nums">
                    {selectedArchivedCase.score}%
                  </p>
                </div>
                <div className="bg-white border border-editorial-border p-4 text-center">
                  <p className="text-xs text-editorial-muted">Βασικές Επιστήμες</p>
                  <p className="text-xl font-mono font-semibold tabular-nums">
                    {selectedArchivedCase.basicTotal
                      ? `${selectedArchivedCase.basicCorrect}/${selectedArchivedCase.basicTotal}`
                      : `${selectedArchivedCase.basicScore ?? selectedArchivedCase.score}%`}
                  </p>
                </div>
                <div className="bg-white border border-editorial-border p-4 text-center">
                  <p className="text-xs text-editorial-muted">Πρόσφατες Εξελίξεις</p>
                  <p className="text-xl font-mono font-semibold tabular-nums">
                    {selectedArchivedCase.recentTotal
                      ? `${selectedArchivedCase.recentCorrect}/${selectedArchivedCase.recentTotal}`
                      : `${selectedArchivedCase.recentScore ?? selectedArchivedCase.score}%`}
                  </p>
                </div>
                <div className="bg-white border border-editorial-border p-4 text-center">
                  <p className="text-xs text-editorial-muted">Εικονικός Ασθενής</p>
                  <p className="text-xl font-mono font-semibold tabular-nums">
                    {selectedArchivedCase.patientScore ?? selectedArchivedCase.score}%
                  </p>
                </div>
              </div>

              {selectedArchivedCase.structuredEvaluation && (
                <div className="bg-white border border-editorial-border p-6">
                  <StructuredEvaluationView evaluation={selectedArchivedCase.structuredEvaluation} />
                </div>
              )}

              {selectedArchivedCase.passedCertification && selectedArchivedCase.certHash && (
                <div className="space-y-4">
                  <CertificateCard
                    candidateName={selectedArchivedCase.candidateName}
                    candidateAM={selectedArchivedCase.candidateAM}
                    candidateAssociation={selectedArchivedCase.candidateAssociation}
                    disease={selectedArchivedCase.disease}
                    basicScore={selectedArchivedCase.basicScore}
                    recentScore={selectedArchivedCase.recentScore}
                    patientScore={selectedArchivedCase.patientScore}
                    totalWeighted={selectedArchivedCase.score}
                    issuedDate={selectedArchivedCase.issuedDate}
                    certHash={selectedArchivedCase.certHash}
                  />
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full py-3.5 bg-blue-950 hover:bg-blue-900 text-white font-sans text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    Επανεκτύπωση Πιστοποιητικού
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <AnimatePresence mode="wait">
          {!selectedDisease ? (
            <motion.div
              key="main-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
            >
              {viewMode === 'categories' && (
                <>
                  {/* Hero Section */}
                  <section className="grid grid-cols-12 gap-8 items-end border-b border-editorial-border pb-12">
                    <div className="col-span-12 lg:col-span-8 space-y-4">
                      <p className="text-xs font-sans font-semibold text-editorial-accent">
                        Αξιολόγηση Ιατρικής Επάρκειας · Ελλάδα · 2026
                      </p>
                      <h1 className="text-4xl md:text-6xl leading-[1.1] font-serif italic tracking-tight text-editorial-text text-balance">
                        Αυτοαξιολόγηση και πιστοποίηση ιατρικής επάρκειας
                      </h1>
                    </div>
                    <div className="col-span-12 lg:col-span-4 space-y-4">
                      <div className="bg-amber-50 border border-amber-200 p-4 text-xs font-sans text-amber-900 space-y-2">
                        <p className="leading-relaxed">
                          <strong>Υπενθύμιση:</strong> Παρακαλούμε ενημερώνετε το προφίλ σας
                          (ημερομηνία έναρξης επαγγέλματος, πλαίσιο εργασίας, τοποθεσία) σε
                          περίπτωση μεταβολής των στοιχείων σας, ώστε η αξιολόγηση να παραμένει
                          ακριβής.
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsProfileModalOpen(true)}
                          className="inline-flex items-center gap-1.5 font-semibold text-amber-950 underline hover:no-underline"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          {hasCustomizedProfile ? 'Ενημέρωση Προφίλ' : 'Συμπλήρωση Προφίλ'}
                        </button>
                      </div>
                      <p className="text-base text-editorial-muted leading-relaxed font-serif italic">
                        Οι ειδικότητες διακρίνονται σε Κλινικές, Εργαστηριακές και Χειρουργικές.
                        Επιλέξτε την ειδικότητα για την πιστοποίηση βάσει των ελληνικών προτύπων.
                      </p>
                    </div>
                  </section>

                  {/* Mode Selector & Unified Doctor Summary */}
                  <section className="bg-white border border-editorial-border p-6 md:p-8 space-y-6">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                      <div className="space-y-1.5">
                        <p className="text-xs font-sans font-semibold text-editorial-accent">
                          Λειτουργία Δοκιμασίας
                        </p>
                        <h2 className="text-2xl font-serif italic text-editorial-text">
                          {appMode === 'practice'
                            ? 'Εκπαίδευση & Αυτοαξιολόγηση'
                            : 'Επίσημη Εξέταση & Πιστοποίηση'}
                        </h2>
                        <p className="text-sm font-serif text-editorial-muted max-w-2xl leading-relaxed">
                          {appMode === 'practice'
                            ? 'Ελεύθερη μελέτη χωρίς αυστηρό χρονόμετρο, με άμεσες επιστημονικές επεξηγήσεις, βιβλιογραφικές αναφορές και δυνατότητα επιλογής θέματος.'
                            : 'Επίσημη «τυφλή» εξέταση με χρονομέτρηση 15 λεπτών, κρυφά αποτελέσματα κατά τη διάρκεια του τεστ και έκδοση Πιστοποιητικού Επάρκειας με βαθμολογία ≥ 85%.'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <div className="flex bg-editorial-light border border-editorial-border p-1 gap-1">
                          <button
                            type="button"
                            onClick={() => setAppMode('practice')}
                            className={`px-4 py-2 font-sans text-xs font-semibold transition-colors whitespace-nowrap ${
                              appMode === 'practice'
                                ? 'bg-editorial-text text-white'
                                : 'text-editorial-muted hover:text-editorial-text'
                            }`}
                          >
                            Αυτοαξιολόγηση
                          </button>
                          <button
                            type="button"
                            onClick={() => setAppMode('certification')}
                            className={`px-4 py-2 font-sans text-xs font-semibold transition-colors whitespace-nowrap ${
                              appMode === 'certification'
                                ? 'bg-editorial-accent text-white'
                                : 'text-editorial-muted hover:text-editorial-text'
                            }`}
                          >
                            Πιστοποίηση (Εξέταση)
                          </button>
                        </div>

                        {serverHealth?.apiKeyConfigured && (
                          <button
                            type="button"
                            onClick={() => setDemoMode((prev) => !prev)}
                            className={`px-3 py-2 border text-xs font-sans font-semibold transition-colors ${
                              demoMode
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : 'bg-white border-editorial-border text-editorial-muted hover:text-editorial-text'
                            }`}
                            title="Εναλλαγή μεταξύ Live Gemini AI και Λειτουργίας Επίδειξης"
                          >
                            {demoMode ? 'Λειτουργία Demo' : 'Live Gemini AI'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Unified Doctor Profile Strip */}
                    <div className="bg-editorial-bg/60 border border-editorial-border p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                          <span className="font-semibold text-editorial-text">
                            {doctorProfile.fullName}
                          </span>
                          <span className="text-editorial-muted">·</span>
                          <span className="font-mono text-xs text-editorial-muted">
                            Α.Μ.: {doctorProfile.amNumber || 'Μη καταχωρημένος'}
                          </span>
                          <span className="text-editorial-muted">·</span>
                          <span className="text-xs text-editorial-muted">
                            {doctorProfile.medicalAssociation}
                          </span>
                        </div>
                        <div className="text-xs text-editorial-muted flex flex-wrap items-center gap-x-2">
                          <span>{DOCTOR_GRADE_LABELS[doctorProfile.grade]}</span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {experienceYears} {experienceYears === 1 ? 'έτος' : 'έτη'} εμπειρίας
                          </span>
                          <span>·</span>
                          <span>{WORK_SETTING_LABELS[doctorProfile.workSetting]}</span>
                          <span>·</span>
                          <span>
                            {doctorProfile.location.city}, {doctorProfile.location.region}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {!isCredentialsComplete && appMode === 'certification' && (
                          <span className="text-xs font-semibold text-amber-800">
                            Απαιτείται συμπλήρωση στοιχείων
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsProfileModalOpen(true)}
                          className="px-4 py-2 bg-white border border-editorial-border hover:border-editorial-text text-xs font-semibold text-editorial-text transition-colors whitespace-nowrap"
                        >
                          Επεξεργασία Προφίλ
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* Specialty Filter & Search Bar */}
                  <section className="space-y-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-editorial-text text-white p-6">
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            { id: 'ALL', label: `Όλες (${categoryCounts.ALL})`, icon: GraduationCap },
                            {
                              id: SpecialtyType.CLINICAL,
                              label: `Κλινικές (${categoryCounts[SpecialtyType.CLINICAL]})`,
                              icon: Stethoscope,
                            },
                            {
                              id: SpecialtyType.SURGICAL,
                              label: `Χειρουργικές (${categoryCounts[SpecialtyType.SURGICAL]})`,
                              icon: Scissors,
                            },
                            {
                              id: SpecialtyType.LABORATORY,
                              label: `Εργαστηριακές (${categoryCounts[SpecialtyType.LABORATORY]})`,
                              icon: Microscope,
                            },
                          ] as const
                        ).map((tab) => {
                          const Icon = tab.icon;
                          const active = selectedType === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setSelectedType(tab.id)}
                              className={`px-4 py-2.5 text-xs font-sans font-semibold flex items-center gap-2 border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-white text-editorial-text border-white'
                                  : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/15'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="relative w-full lg:w-80">
                        <Search className="w-4 h-4 text-white/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={specialtySearch}
                          onChange={(e) => {
                            setSpecialtySearch(e.target.value);
                            if (e.target.value.trim() && selectedType !== 'ALL') {
                              setSelectedType('ALL');
                            }
                          }}
                          placeholder="Αναζήτηση ειδικότητας (π.χ. Καρδιολογία)..."
                          className="w-full pl-10 pr-8 py-2.5 bg-white/10 border border-white/20 text-xs font-sans text-white placeholder:text-white/60 focus:outline-none focus:bg-white/15 focus:border-white"
                        />
                        {specialtySearch && (
                          <button
                            type="button"
                            onClick={() => setSpecialtySearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 hover:text-white text-xs"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    {filteredCategories.length === 0 ? (
                      <div className="bg-white border border-editorial-border p-12 text-center space-y-2">
                        <p className="font-serif italic text-lg text-editorial-text">
                          Δεν βρέθηκε ειδικότητα που να ταιριάζει με «{specialtySearch}».
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSpecialtySearch('');
                            setSelectedType('ALL');
                          }}
                          className="text-xs font-sans font-semibold text-editorial-accent underline"
                        >
                          Εμφάνιση όλων των ειδικοτήτων
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredCategories.map((cat) => {
                          const count = archivedCases.filter(
                            (c) => c.disease.category === cat
                          ).length;
                          return (
                            <CategoryCard
                              key={cat}
                              category={cat}
                              onClick={handleCategorySelect}
                              info={CATEGORY_MAP[cat]}
                              completedCount={count}
                            />
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Archived Cases Section */}
                  {archivedCases.length > 0 && (
                    <section
                      id="archived-cases"
                      className="border-t border-editorial-border pt-12 space-y-6"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs font-sans font-semibold text-emerald-800">
                            Αρχείο Ολοκληρωμένων Περιστατικών
                          </p>
                          <h3 className="text-3xl font-serif italic text-editorial-text">
                            Ιστορικό Αξιολογήσεων ({archivedCases.length})
                          </h3>
                          <p className="text-xs font-sans text-editorial-muted max-w-2xl">
                            Επιλέξτε οποιοδήποτε περιστατικό για να δείτε ξανά την αναλυτική
                            ανατροφοδότηση ή να επανεκτυπώσετε το πιστοποιητικό σας.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex bg-white border border-editorial-border p-0.5 text-xs font-sans">
                            {(
                              [
                                { id: 'all', label: 'Όλα' },
                                { id: 'certified', label: 'Πιστοποιητικά' },
                                { id: 'practice', label: 'Αυτοαξιολόγηση' },
                              ] as const
                            ).map((tab) => (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setArchiveFilter(tab.id)}
                                className={`px-3 py-1.5 font-semibold transition-colors ${
                                  archiveFilter === tab.id
                                    ? 'bg-editorial-text text-white'
                                    : 'text-editorial-muted hover:text-editorial-text'
                                }`}
                              >
                                {tab.label}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={handleExportArchive}
                            className="px-3.5 py-2 border border-editorial-border bg-white hover:border-editorial-text text-editorial-text font-sans text-xs font-semibold flex items-center gap-1.5 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Εξαγωγή JSON
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsResetModalOpen(true)}
                            className="px-3.5 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-sans text-xs font-semibold transition-colors"
                          >
                            Μηδενισμός
                          </button>
                        </div>
                      </div>

                      {filteredArchive.length === 0 ? (
                        <div className="bg-white border border-editorial-border p-8 text-center text-xs font-sans text-editorial-muted">
                          Δεν υπάρχουν καταχωρήσεις σε αυτό το φίλτρο.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {filteredArchive.map((item) => (
                            <button
                              key={item.id || item.timestamp}
                              type="button"
                              onClick={() => setSelectedArchivedCase(item)}
                              className="bg-white border border-editorial-border hover:border-editorial-text p-6 text-left flex flex-col justify-between gap-4 transition-colors"
                            >
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 text-xs font-sans">
                                  <span className="text-editorial-muted truncate">
                                    {CATEGORY_MAP[item.disease.category]?.el ||
                                      item.disease.category}
                                  </span>
                                  <span
                                    className={`font-mono font-bold tabular-nums shrink-0 ${
                                      item.score >= 85
                                        ? 'text-emerald-700'
                                        : item.score >= 70
                                          ? 'text-blue-700'
                                          : 'text-amber-700'
                                    }`}
                                  >
                                    {item.score}%
                                  </span>
                                </div>
                                <h4 className="text-lg font-serif italic text-editorial-text leading-snug">
                                  {item.disease.name}
                                </h4>
                                <p className="text-xs font-serif text-editorial-muted line-clamp-2 leading-relaxed">
                                  {item.disease.description}
                                </p>
                              </div>

                              <div className="border-t border-editorial-border/60 pt-3 flex items-center justify-between text-xs font-sans text-editorial-muted">
                                <span className="font-mono">{item.timestamp}</span>
                                <span className="font-semibold text-editorial-text flex items-center gap-1">
                                  {item.passedCertification ? (
                                    <>
                                      <Award className="w-3.5 h-3.5 text-editorial-accent" />
                                      Πιστοποιητικό
                                    </>
                                  ) : item.score < 70 ? (
                                    <>
                                      <RefreshCw className="w-3.5 h-3.5 text-amber-700" />
                                      Επανάληψη
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                                      Προβολή
                                    </>
                                  )}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  )}
                </>
              )}

              {viewMode === 'dashboard' && selectedCategory && (
                <div className="space-y-10">
                  <div className="border-b border-editorial-border pb-6 space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(null);
                        setViewMode('categories');
                      }}
                      className="text-xs font-sans font-semibold text-editorial-muted hover:text-editorial-text"
                    >
                      ← Πίσω στις Ειδικότητες
                    </button>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                      <div>
                        <p className="text-xs font-sans text-editorial-accent font-semibold">
                          {CATEGORY_MAP[selectedCategory].type} ·{' '}
                          {CATEGORY_MAP[selectedCategory].en}
                        </p>
                        <h2 className="text-3xl md:text-5xl font-serif italic text-editorial-text">
                          {CATEGORY_MAP[selectedCategory].el}
                        </h2>
                      </div>
                      <span className="text-xs font-sans font-semibold text-editorial-muted">
                        Λειτουργία:{' '}
                        <strong className="text-editorial-text">
                          {appMode === 'practice' ? 'Αυτοαξιολόγηση' : 'Επίσημη Πιστοποίηση'}
                        </strong>
                        {demoMode ? ' · Demo' : ''}
                      </span>
                    </div>
                  </div>

                  <ProgressDashboard
                    archivedCases={archivedCases.filter(
                      (c) => c.disease.category === selectedCategory
                    )}
                  />

                  {/* Case Configuration & Launch Panel */}
                  <div className="bg-white border border-editorial-border p-6 md:p-10 space-y-8">
                    <div className="space-y-2 border-b border-editorial-border pb-6">
                      <p className="text-xs font-sans font-semibold text-editorial-accent">
                        Σύνθεση Κλινικού Περιστατικού
                      </p>
                      <h3 className="text-2xl md:text-3xl font-serif italic text-editorial-text">
                        Προετοιμασία Δοκιμασίας (3 Πυλώνες)
                      </h3>
                      <p className="text-sm font-serif text-editorial-muted leading-relaxed max-w-3xl">
                        Το σενάριο διαμορφώνεται δυναμικά βάσει του προφίλ σας ({experienceYears}{' '}
                        έτη εμπειρίας, {WORK_SETTING_LABELS[doctorProfile.workSetting]},{' '}
                        {doctorProfile.location.region}) και περιλαμβάνει 5 ερωτήσεις Βασικών
                        Επιστημών, 5 ερωτήσεις Πρόσφατων Εξελίξεων (2020–2025) και πλήρη προσομοίωση
                        Εικονικού Ασθενούς.
                      </p>
                    </div>

                    {/* Difficulty Selector */}
                    <div className="space-y-3">
                      <label className="block text-xs font-sans font-semibold text-editorial-text">
                        Επίπεδο Πολυπλοκότητας Περιστατικού
                      </label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {(
                          Object.entries(DIFFICULTY_LABELS) as [
                            CaseDifficulty,
                            { label: string; desc: string },
                          ][]
                        ).map(([key, info]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setDifficulty(key)}
                            className={`p-4 text-left border transition-colors ${
                              difficulty === key
                                ? 'bg-editorial-text text-white border-editorial-text'
                                : 'bg-editorial-bg/40 border-editorial-border hover:border-editorial-text text-editorial-text'
                            }`}
                          >
                            <div className="text-xs font-sans font-semibold">{info.label}</div>
                            <div
                              className={`text-xs font-serif italic mt-1 ${
                                difficulty === key ? 'text-white/75' : 'text-editorial-muted'
                              }`}
                            >
                              {info.desc}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Optional Custom Topic (Practice Mode only to preserve blind exam integrity) */}
                    {appMode === 'practice' && (
                      <div className="space-y-3 pt-2 border-t border-editorial-border/60">
                        <label className="block text-xs font-sans font-semibold text-editorial-text">
                          Επιλογή Συγκεκριμένης Πάθησης (προαιρετικό — αφήστε κενό για τυχαίο
                          περιστατικό)
                        </label>
                        <input
                          type="text"
                          value={customTopic}
                          onChange={(e) => setCustomTopic(e.target.value)}
                          placeholder="π.χ. Κολπική Μαρμαρυγή, Οξεία Παγκρεατίτιδα..."
                          className="w-full px-4 py-2.5 bg-editorial-bg/40 border border-editorial-border focus:outline-none focus:border-editorial-text text-sm font-serif"
                        />
                        {suggestionsForCategory.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {suggestionsForCategory.slice(0, 6).map((sug) => (
                              <button
                                key={sug}
                                type="button"
                                onClick={() => setCustomTopic(sug)}
                                className={`px-3 py-1.5 text-xs font-sans border transition-colors ${
                                  customTopic === sug
                                    ? 'bg-editorial-accent text-white border-editorial-accent'
                                    : 'bg-white border-editorial-border text-editorial-muted hover:border-editorial-text hover:text-editorial-text'
                                }`}
                              >
                                {sug}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {generationError && (
                      <div className="p-4 bg-red-50 border border-red-200 text-xs font-sans text-red-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{generationError}</span>
                      </div>
                    )}

                    <div className="flex flex-col items-center pt-4 border-t border-editorial-border space-y-3">
                      {isGeneratingDisease ? (
                        <div className="flex items-center gap-3 py-3 text-editorial-text font-sans text-xs font-semibold">
                          <RefreshCw className="w-5 h-5 animate-spin text-editorial-accent" />
                          <span>Σύνθεση περιστατικού & ερωτηματολογίων...</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startFullEvaluation('basic-sciences')}
                          className="px-10 py-4 bg-editorial-accent hover:brightness-95 text-white font-sans text-xs font-semibold flex items-center gap-2.5 transition-all"
                        >
                          <Brain className="w-4 h-4" />
                          {appMode === 'practice'
                            ? demoMode
                              ? 'Έναρξη Αυτοαξιολόγησης (Demo) →'
                              : 'Έναρξη Αυτοαξιολόγησης →'
                            : demoMode
                              ? 'Έναρξη Επίσημης Εξέτασης (Demo · 15 λεπτά) →'
                              : 'Έναρξη Επίσημης Εξέτασης (15 λεπτά) →'}
                        </button>
                      )}
                      <p className="text-xs font-sans text-editorial-muted text-center">
                        Η ονομασία της πάθησης παραμένει κρυφή κατά την προσομοίωση ασθενούς για
                        αυθεντική διαγνωστική αξιολόγηση.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="simulation-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full"
            >
              <EvaluationHub
                disease={selectedDisease}
                doctorProfile={doctorProfile}
                demoMode={demoMode}
                initialStep={initialStep}
                isPractice={appMode === 'practice'}
                candidateName={doctorProfile.fullName}
                candidateAM={doctorProfile.amNumber}
                candidateAssociation={doctorProfile.medicalAssociation}
                onExit={() => setSelectedDisease(null)}
                onComplete={(results, meta) => handleSimComplete(selectedDisease, results, meta)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-16 py-10 border-t border-editorial-border bg-editorial-light/40">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-sans text-editorial-muted">
          <span className="font-bold text-editorial-text">MediSim</span>
          <span>Πλατφόρμα Ιατρικής Προσομοίωσης & Πιστοποίησης · © 2026</span>
        </div>
      </footer>
    </div>
  );
}
