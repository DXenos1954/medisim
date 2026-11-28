import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  Award,
  Brain,
  Microscope,
  User,
  Timer,
  AlertTriangle,
  CheckCircle,
  Info,
  RefreshCw,
} from 'lucide-react';
import {
  Disease,
  EvaluationStep,
  EvaluationResult,
  Question,
  CATEGORY_MAP,
  DoctorProfile,
  StructuredEvaluation,
} from '../types';
import { Simulation } from './Simulation';
import { Questionnaire } from './Questionnaire';
import { StructuredEvaluationView } from './StructuredEvaluationView';
import { CertificateCard } from './CertificateCard';
import { generateMedicalQuiz } from '../services/geminiService';

export interface CompletionMetadata {
  certHash: string;
  issuedDate: string;
  passedCertification: boolean;
}

interface EvaluationHubProps {
  disease: Disease;
  doctorProfile?: DoctorProfile;
  demoMode?: boolean;
  onExit: () => void;
  onComplete: (results: EvaluationResult[], meta: CompletionMetadata) => void;
  initialStep?: EvaluationStep;
  isPractice?: boolean;
  candidateName: string;
  candidateAM: string;
  candidateAssociation: string;
}

const CERTIFICATION_TIME_SECONDS = 900; // 15 minutes for full official exam

export const EvaluationHub = ({
  disease,
  doctorProfile,
  demoMode = false,
  onExit,
  onComplete,
  initialStep,
  isPractice = true,
  candidateName,
  candidateAM,
  candidateAssociation,
}: EvaluationHubProps) => {
  const [currentStep, setCurrentStep] = useState<EvaluationStep>(initialStep || 'basic-sciences');
  const [results, setResults] = useState<EvaluationResult[]>([]);
  const [timeSeconds, setTimeSeconds] = useState(isPractice ? 0 : CERTIFICATION_TIME_SECONDS);
  const [currentQuestions, setCurrentQuestions] = useState<Question[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [completionMeta, setCompletionMeta] = useState<CompletionMetadata | null>(null);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);

  const loadQuestions = useCallback(
    async (step: 'basic-sciences' | 'recent-developments') => {
      setQuizError(null);
      const preloaded =
        step === 'basic-sciences' ? disease.basicSciencesQuiz : disease.recentDevelopmentsQuiz;

      if (preloaded && preloaded.length > 0) {
        setCurrentQuestions(preloaded);
        return;
      }

      setIsLoadingQuestions(true);
      try {
        const aiQuestions = await generateMedicalQuiz(disease, step, doctorProfile, demoMode);
        setCurrentQuestions(aiQuestions);
      } catch (err: any) {
        setQuizError(err?.message || 'Αποτυχία φόρτωσης ερωτηματολογίου.');
      } finally {
        setIsLoadingQuestions(false);
      }
    },
    [disease, doctorProfile, demoMode]
  );

  useEffect(() => {
    if (currentStep === 'basic-sciences' || currentStep === 'recent-developments') {
      loadQuestions(currentStep);
    }
  }, [currentStep, loadQuestions]);

  const finalizeExam = useCallback(
    (finalResults: EvaluationResult[]) => {
      const basicScore = finalResults.find((r) => r.step === 'basic-sciences')?.score || 0;
      const recentScore = finalResults.find((r) => r.step === 'recent-developments')?.score || 0;
      const patientScore = finalResults.find((r) => r.step === 'patient')?.score || 0;
      const totalWeighted = Math.round((basicScore + recentScore + patientScore) / 3);

      const now = new Date();
      const issuedDate = now.toLocaleDateString('el-GR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
      const codePrefix = (CATEGORY_MAP[disease.category]?.en || 'MED')
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 3)
        .toUpperCase();
      const certHash = `MEDSIM-${codePrefix}-${now.getFullYear()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;

      const meta: CompletionMetadata = {
        certHash,
        issuedDate,
        passedCertification: !isPractice && totalWeighted >= 85,
      };

      setCompletionMeta(meta);
      setCurrentStep('summary');
      onComplete(finalResults, meta);
    },
    [disease.category, isPractice, onComplete]
  );

  // Timer: strict countdown across entire certification exam; gentle stopwatch in practice mode
  useEffect(() => {
    if (currentStep === 'summary') return;

    const timer = setInterval(() => {
      setTimeSeconds((prev) => {
        if (isPractice) return prev + 1;
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentStep, isPractice]);

  // Auto-finalize ONLY in certification mode when exam clock hits 0
  useEffect(() => {
    if (!isPractice && currentStep !== 'summary' && timeSeconds === 0) {
      const completedSteps = new Set(results.map((r) => r.step));
      const filledResults: EvaluationResult[] = [...results];
      if (!completedSteps.has('basic-sciences')) {
        filledResults.push({ step: 'basic-sciences', score: 0, maxScore: 100, correctCount: 0, totalCount: 0 });
      }
      if (!completedSteps.has('recent-developments')) {
        filledResults.push({ step: 'recent-developments', score: 0, maxScore: 100, correctCount: 0, totalCount: 0 });
      }
      if (!completedSteps.has('patient')) {
        filledResults.push({
          step: 'patient',
          score: 0,
          maxScore: 100,
          feedback: 'Ο διαθέσιμος χρόνος της εξέτασης έληξε πριν την ολοκλήρωση της προσομοίωσης.',
        });
      }
      setResults(filledResults);
      finalizeExam(filledResults);
    }
  }, [isPractice, currentStep, timeSeconds, results, finalizeExam]);

  const handleQuizComplete = (score: number, correctCount: number, totalCount: number) => {
    const newResult: EvaluationResult = {
      step: currentStep,
      score,
      maxScore: 100,
      correctCount,
      totalCount,
    };
    const updatedResults = [...results, newResult];
    setResults(updatedResults);

    if (currentStep === 'basic-sciences') setCurrentStep('recent-developments');
    else if (currentStep === 'recent-developments') setCurrentStep('patient');
  };

  const handleSimulationComplete = (
    score: number,
    feedback: string,
    structuredEvaluation: StructuredEvaluation
  ) => {
    const newResult: EvaluationResult = {
      step: 'patient',
      score,
      maxScore: 100,
      feedback,
      structuredEvaluation,
    };
    const updatedResults = [...results, newResult];
    setResults(updatedResults);
    finalizeExam(updatedResults);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const specialtyLabel = CATEGORY_MAP[disease.category]?.el || disease.category;
  const specialtyType = CATEGORY_MAP[disease.category]?.type || 'Κλινικό';

  return (
    <div className="min-h-screen bg-editorial-bg py-6 md:py-10">
      <div className="w-full max-w-[1500px] mx-auto space-y-8">
        {/* Top Case Header — Blind during Steps 1-3, Revealed on Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-editorial-border pb-4">
          <div>
            <p className="text-xs font-sans font-semibold text-editorial-accent">
              {isPractice ? 'Αυτοαξιολόγηση' : 'Επίσημη Εξέταση Πιστοποίησης'} · {specialtyLabel}
              {demoMode ? ' · Λειτουργία Επίδειξης (Demo)' : ''}
            </p>
            <h1 className="text-2xl md:text-4xl font-serif italic text-editorial-text">
              {currentStep === 'summary'
                ? disease.name
                : 'Κλινικό Περιστατικό (Υπό Διερεύνηση)'}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              if (currentStep === 'summary') {
                onExit();
              } else {
                setIsExitConfirmOpen(true);
              }
            }}
            className="text-xs font-sans font-semibold text-editorial-muted hover:text-editorial-text border border-editorial-border bg-white px-4 py-2 self-start sm:self-auto transition-colors"
          >
            ← Έξοδος στο Ευρετήριο
          </button>
        </div>

        {/* Exit Confirmation Modal */}
        {isExitConfirmOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-editorial-border max-w-md w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h3 className="text-lg font-serif italic text-editorial-text">
                    Διακοπή Τρέχουσας Δοκιμασίας;
                  </h3>
                  <p className="text-xs font-sans text-editorial-muted leading-relaxed">
                    Η δοκιμασία βρίσκεται σε εξέλιξη. Αν επιστρέψετε τώρα στο ευρετήριο, οι μέχρι
                    τώρα απαντήσεις και ο διάλογος του περιστατικού δεν θα αποθηκευτούν.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2 border-t border-editorial-border">
                <button
                  type="button"
                  onClick={() => setIsExitConfirmOpen(false)}
                  className="px-4 py-2 border border-editorial-border text-xs font-sans font-semibold text-editorial-text hover:bg-editorial-light/50"
                >
                  Συνέχεια Δοκιμασίας
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsExitConfirmOpen(false);
                    onExit();
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-sans font-semibold"
                >
                  Έξοδος χωρίς αποθήκευση
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Progress Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 md:p-5 border border-editorial-border">
          <div className="flex items-center gap-4 md:gap-8 overflow-x-auto">
            <StepIndicator
              active={currentStep === 'basic-sciences'}
              completed={results.some((r) => r.step === 'basic-sciences')}
              icon={<Brain className="w-4 h-4" />}
              label="Βασικές Επιστήμες"
              stepNumber={1}
            />
            <ChevronRight className="w-4 h-4 text-editorial-muted/40 shrink-0" />
            <StepIndicator
              active={currentStep === 'recent-developments'}
              completed={results.some((r) => r.step === 'recent-developments')}
              icon={<Microscope className="w-4 h-4" />}
              label="Πρόσφατες Εξελίξεις"
              stepNumber={2}
            />
            <ChevronRight className="w-4 h-4 text-editorial-muted/40 shrink-0" />
            <StepIndicator
              active={currentStep === 'patient'}
              completed={results.some((r) => r.step === 'patient')}
              icon={<User className="w-4 h-4" />}
              label="Εικονικός Ασθενής"
              stepNumber={3}
            />
          </div>

          {currentStep !== 'summary' && (
            <div
              className={`flex items-center gap-2 px-3.5 py-2 border text-xs font-sans ${
                !isPractice && timeSeconds < 120
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'bg-editorial-light/60 border-editorial-border text-editorial-text'
              }`}
            >
              <Timer className="w-4 h-4" />
              <span className="text-editorial-muted">
                {isPractice ? 'Χρόνος:' : 'Υπόλοιπο:'}
              </span>
              <span className="font-mono font-bold tabular-nums">{formatTime(timeSeconds)}</span>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {(currentStep === 'basic-sciences' || currentStep === 'recent-developments') && (
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-2xl md:text-3xl font-serif italic text-editorial-text">
                  {currentStep === 'basic-sciences'
                    ? 'Ερωτηματολόγιο Βασικών Επιστημών'
                    : 'Ερωτηματολόγιο Πρόσφατων Εξελίξεων'}
                </h2>
                <p className="text-xs font-sans text-editorial-muted mt-1">
                  Πυλώνας {currentStep === 'basic-sciences' ? '1' : '2'} · Θεωρητική κατάρτιση και
                  επικαιροποίηση γνώσεων
                </p>
              </div>

              {isLoadingQuestions ? (
                <div className="bg-white border border-editorial-border p-16 text-center flex flex-col items-center gap-4">
                  <div className="w-10 h-10 border-2 border-editorial-accent border-t-transparent rounded-full animate-spin" />
                  <p className="font-serif italic text-xl text-editorial-text">
                    Προετοιμασία ερωτήσεων...
                  </p>
                </div>
              ) : quizError ? (
                <div className="bg-white border border-red-200 p-10 text-center space-y-4">
                  <AlertTriangle className="w-8 h-8 text-red-600 mx-auto" />
                  <p className="text-sm font-sans text-red-800">{quizError}</p>
                  <button
                    type="button"
                    onClick={() => loadQuestions(currentStep)}
                    className="px-5 py-2.5 bg-editorial-text text-white text-xs font-sans font-semibold inline-flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Επανάληψη
                  </button>
                </div>
              ) : (
                <Questionnaire
                  key={currentStep}
                  questions={currentQuestions}
                  onComplete={handleQuizComplete}
                  title={
                    currentStep === 'basic-sciences'
                      ? 'Ιατρικές Βιοεπιστήμες & Παθοφυσιολογία'
                      : 'Κλινικές Κατευθυντήριες Γραμμές & Νέες Θεραπείες'
                  }
                  hideImmediateScore={!isPractice}
                />
              )}
            </motion.div>
          )}

          {currentStep === 'patient' && (
            <motion.div
              key="patient"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-2xl md:text-3xl font-serif italic text-editorial-text">
                  Διαγνωστική & Θεραπευτική Προσομοίωση
                </h2>
                <p className="text-xs font-sans text-editorial-muted mt-1">
                  Πυλώνας 3 · Λήψη ιστορικού, φυσική εξέταση, διαγνωστικές πράξεις και τελική
                  διάγνωση
                </p>
              </div>
              <Simulation
                disease={disease}
                doctorProfile={doctorProfile}
                demoMode={demoMode}
                onExit={onExit}
                onComplete={handleSimulationComplete}
              />
            </motion.div>
          )}

          {currentStep === 'summary' &&
            (() => {
              const basicRes = results.find((r) => r.step === 'basic-sciences');
              const recentRes = results.find((r) => r.step === 'recent-developments');
              const patientRes = results.find((r) => r.step === 'patient');

              const basicScore = basicRes?.score ?? 0;
              const recentScore = recentRes?.score ?? 0;
              const patientScore = patientRes?.score ?? 0;
              const totalWeighted = Math.round((basicScore + recentScore + patientScore) / 3);
              const passedCertification = completionMeta?.passedCertification ?? false;

              return (
                <motion.div
                  key="summary"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-10 max-w-4xl mx-auto"
                >
                  {/* Score Header */}
                  <div className="bg-white border border-editorial-border p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center md:text-left">
                      <p className="text-xs font-sans font-semibold text-editorial-accent">
                        {isPractice ? 'Αυτοαξιολόγηση' : 'Επίσημη Εξέταση Πιστοποίησης'}
                      </p>
                      <h2 className="text-3xl font-serif italic text-editorial-text">
                        Σύνοψη Αποτελεσμάτων
                      </h2>
                      <p className="text-sm font-serif text-editorial-muted">
                        {disease.name}
                        {disease.icd10Code ? ` (${disease.icd10Code})` : ''} · {specialtyType} ·{' '}
                        {specialtyLabel}
                      </p>
                    </div>

                    <div className="text-center bg-editorial-light/60 border border-editorial-border px-8 py-6 min-w-[200px]">
                      <p className="text-xs font-sans text-editorial-muted mb-1">
                        {isPractice ? 'Συνολικός Μέσος Όρος' : 'Αποτέλεσμα Εξέτασης'}
                      </p>
                      <div className="text-4xl font-mono font-bold text-editorial-text tabular-nums">
                        {totalWeighted}%
                      </div>
                      <p
                        className={`text-xs font-sans font-semibold mt-2 ${
                          totalWeighted >= 85
                            ? 'text-emerald-700'
                            : totalWeighted >= 70
                              ? 'text-blue-700'
                              : 'text-red-700'
                        }`}
                      >
                        {totalWeighted >= 85
                          ? isPractice
                            ? 'Άριστη Επίδοση'
                            : 'Πιστοποίηση Εγκρίθηκε'
                          : totalWeighted >= 70
                            ? isPractice
                              ? 'Επαρκής Γνώση'
                              : 'Κάτω από το όριο (≥85%)'
                            : 'Απαιτείται Περαιτέρω Μελέτη'}
                      </p>
                    </div>
                  </div>

                  {/* 3 Pillars breakdown with accurate counts */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white border border-editorial-border p-6 text-center space-y-3">
                      <Brain className="w-7 h-7 text-blue-700 mx-auto" />
                      <p className="text-xs font-sans font-semibold text-editorial-muted">
                        1. Βασικές Επιστήμες
                      </p>
                      <p className="text-2xl font-mono font-semibold text-editorial-text tabular-nums">
                        {basicRes?.totalCount
                          ? `${basicRes.correctCount}/${basicRes.totalCount}`
                          : `${basicScore}%`}
                      </p>
                      <div className="w-full bg-editorial-light h-1.5 overflow-hidden">
                        <div className="h-full bg-blue-700" style={{ width: `${basicScore}%` }} />
                      </div>
                      <p className="text-xs font-sans text-editorial-muted tabular-nums">
                        Ποσοστό: {basicScore}%
                      </p>
                    </div>

                    <div className="bg-white border border-editorial-border p-6 text-center space-y-3">
                      <Microscope className="w-7 h-7 text-purple-700 mx-auto" />
                      <p className="text-xs font-sans font-semibold text-editorial-muted">
                        2. Πρόσφατες Εξελίξεις
                      </p>
                      <p className="text-2xl font-mono font-semibold text-editorial-text tabular-nums">
                        {recentRes?.totalCount
                          ? `${recentRes.correctCount}/${recentRes.totalCount}`
                          : `${recentScore}%`}
                      </p>
                      <div className="w-full bg-editorial-light h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-purple-700"
                          style={{ width: `${recentScore}%` }}
                        />
                      </div>
                      <p className="text-xs font-sans text-editorial-muted tabular-nums">
                        Ποσοστό: {recentScore}%
                      </p>
                    </div>

                    <div className="bg-white border border-editorial-border p-6 text-center space-y-3">
                      <User className="w-7 h-7 text-emerald-700 mx-auto" />
                      <p className="text-xs font-sans font-semibold text-editorial-muted">
                        3. Εικονικός Ασθενής
                      </p>
                      <p className="text-2xl font-mono font-semibold text-editorial-text tabular-nums">
                        {patientScore}%
                      </p>
                      <div className="w-full bg-editorial-light h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-emerald-700"
                          style={{ width: `${patientScore}%` }}
                        />
                      </div>
                      <p className="text-xs font-sans text-editorial-muted">
                        Κλινική Προσομοίωση
                      </p>
                    </div>
                  </div>

                  {/* Structured Clinical Critique */}
                  <div className="bg-white border border-editorial-border p-6 md:p-8 space-y-5">
                    <h3 className="text-xl font-serif italic border-b border-editorial-border pb-3 flex items-center gap-2 text-editorial-text">
                      <Info className="w-5 h-5 text-editorial-accent" />
                      Κλινική Αξιολόγηση & Παρατηρήσεις Εξεταστή
                    </h3>
                    {patientRes?.structuredEvaluation ? (
                      <StructuredEvaluationView evaluation={patientRes.structuredEvaluation} />
                    ) : (
                      <p className="font-serif italic text-editorial-text leading-relaxed">
                        {patientRes?.feedback ||
                          'Η αξιολόγηση ολοκληρώθηκε. Μπορείτε να επιστρέψετε στο ευρετήριο για νέο περιστατικό.'}
                      </p>
                    )}
                  </div>

                  {/* Official Certificate */}
                  {!isPractice && passedCertification && completionMeta ? (
                    <CertificateCard
                      candidateName={candidateName}
                      candidateAM={candidateAM}
                      candidateAssociation={candidateAssociation}
                      disease={disease}
                      basicScore={basicScore}
                      recentScore={recentScore}
                      patientScore={patientScore}
                      totalWeighted={totalWeighted}
                      issuedDate={completionMeta.issuedDate}
                      certHash={completionMeta.certHash}
                    />
                  ) : !isPractice ? (
                    <div className="bg-red-50/50 border border-red-200 p-8 text-center space-y-3">
                      <AlertTriangle className="w-10 h-10 text-red-600 mx-auto" />
                      <h4 className="text-xl font-serif italic text-red-950">
                        Μη Επίτευξη Ορίου Πιστοποίησης
                      </h4>
                      <p className="text-xs font-sans font-semibold text-red-800">
                        Απαιτείται συνολική βαθμολογία ≥ 85% για την έκδοση Πιστοποιητικού.
                      </p>
                      <p className="text-sm font-serif text-editorial-text max-w-xl mx-auto leading-relaxed">
                        Η συνολική σας βαθμολογία ήταν{' '}
                        <strong className="font-mono tabular-nums">{totalWeighted}%</strong>.
                        Προτείνεται εξάσκηση στη λειτουργία Αυτοαξιολόγησης με αναλυτικές
                        επεξηγήσεις πριν την επανάληψη της εξέτασης.
                      </p>
                    </div>
                  ) : null}

                  {/* Bottom Actions */}
                  <div className="flex flex-col sm:flex-row gap-4 pt-2">
                    {!isPractice && passedCertification && (
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="flex-1 py-4 bg-blue-950 hover:bg-blue-900 text-white font-sans text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Award className="w-4 h-4" />
                        Εκτύπωση / Αποθήκευση Πιστοποιητικού (PDF)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onExit}
                      className="flex-1 py-4 bg-editorial-text hover:bg-black text-white font-sans text-xs font-semibold transition-colors"
                    >
                      Επιστροφή στο Ευρετήριο
                    </button>
                  </div>
                </motion.div>
              );
            })()}
        </AnimatePresence>
      </div>
    </div>
  );
};

const StepIndicator = ({
  active,
  completed,
  icon,
  label,
  stepNumber,
}: {
  active: boolean;
  completed: boolean;
  icon: React.ReactNode;
  label: string;
  stepNumber: number;
}) => (
  <div
    className={`flex items-center gap-3 shrink-0 transition-opacity ${
      active || completed ? 'opacity-100' : 'opacity-45'
    }`}
  >
    <div
      className={`w-9 h-9 flex items-center justify-center border ${
        completed
          ? 'bg-editorial-text text-white border-editorial-text'
          : active
            ? 'bg-editorial-accent text-white border-editorial-accent'
            : 'bg-white text-editorial-muted border-editorial-border'
      }`}
    >
      {completed ? <CheckCircle className="w-4 h-4" /> : icon}
    </div>
    <div>
      <span className="block text-[10px] font-sans text-editorial-muted">Βήμα 0{stepNumber}</span>
      <span
        className={`block text-xs font-sans font-semibold whitespace-nowrap ${
          active ? 'text-editorial-text' : 'text-editorial-muted'
        }`}
      >
        {label}
      </span>
    </div>
  </div>
);
