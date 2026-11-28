import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, ChevronRight, HelpCircle, AlertCircle, Info } from 'lucide-react';
import { Question } from '../types';

interface QuestionnaireProps {
  questions: Question[];
  onComplete: (score: number, correctCount: number, totalCount: number) => void;
  title: string;
  hideImmediateScore?: boolean;
}

export const Questionnaire: React.FC<QuestionnaireProps> = ({
  questions,
  onComplete,
  title,
  hideImmediateScore = false,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const validQuestions = useMemo(
    () =>
      [...(questions || [])].filter(
        (q) => q && typeof q === 'object' && q.text && Array.isArray(q.options) && q.options.length > 0
      ),
    [questions]
  );

  const handleSelect = useCallback(
    (idx: number) => {
      if (showExplanation) return;
      setSelectedOption(idx);
    },
    [showExplanation]
  );

  const advanceQuestion = useCallback(
    (isCorrectNow: boolean) => {
      const nextCorrect = correctCount + (isCorrectNow ? 1 : 0);
      setCorrectCount(nextCorrect);

      if (currentIndex < validQuestions.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setSelectedOption(null);
        setShowExplanation(false);
      } else {
        const total = validQuestions.length;
        const finalScore = Math.round((nextCorrect / total) * 100);
        onComplete(finalScore, nextCorrect, total);
      }
    },
    [correctCount, currentIndex, validQuestions.length, onComplete]
  );

  const handlePrimaryAction = useCallback(() => {
    if (selectedOption === null || !validQuestions[currentIndex]) return;
    const isCorrect = selectedOption === validQuestions[currentIndex].correctAnswer;

    // In certification exam mode (hidden immediate score), single click records answer and moves straight on
    if (hideImmediateScore) {
      advanceQuestion(isCorrect);
      return;
    }

    // In practice mode: first click validates & reveals explanation, second click advances
    if (!showExplanation) {
      setShowExplanation(true);
    } else {
      advanceQuestion(isCorrect);
    }
  }, [selectedOption, validQuestions, currentIndex, hideImmediateScore, showExplanation, advanceQuestion]);

  // Keyboard shortcuts: 1-4 to pick option, Enter to verify/continue
  useEffect(() => {
    const currentQ = validQuestions[currentIndex];
    if (!currentQ) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const num = Number(e.key);
      if (num >= 1 && num <= currentQ.options.length && !showExplanation) {
        e.preventDefault();
        handleSelect(num - 1);
      } else if (e.key === 'Enter' && selectedOption !== null) {
        e.preventDefault();
        handlePrimaryAction();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [validQuestions, currentIndex, showExplanation, selectedOption, handleSelect, handlePrimaryAction]);

  if (validQuestions.length === 0) {
    return (
      <div className="bg-white border border-editorial-border p-12 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-editorial-muted mx-auto" />
        <p className="font-serif italic text-xl text-editorial-text">
          Δεν υπάρχουν διαθέσιμες ερωτήσεις για αυτή την ενότητα προς το παρόν.
        </p>
        <button
          type="button"
          onClick={() => onComplete(0, 0, 0)}
          className="px-8 py-3 bg-editorial-text text-white font-sans text-xs font-semibold hover:bg-black transition-colors"
        >
          Συνέχεια στο επόμενο βήμα →
        </button>
      </div>
    );
  }

  const currentQ = validQuestions[currentIndex];
  const isLastQuestion = currentIndex === validQuestions.length - 1;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white border border-editorial-border shadow-sm overflow-hidden">
        {/* Header */}
        <div className="p-6 md:p-8 border-b border-editorial-border bg-editorial-light/60 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-sans font-medium text-editorial-muted mb-1">
              Ενότητα Αξιολόγησης (2020–2025)
            </p>
            <h3 className="text-xl md:text-2xl font-serif italic text-editorial-text">{title}</h3>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-sans text-editorial-muted mb-0.5">Ερώτηση</p>
            <span className="text-lg font-mono font-semibold text-editorial-text tabular-nums">
              {currentIndex + 1} / {validQuestions.length}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-editorial-light">
          <motion.div
            className="h-full bg-editorial-accent"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + 1) / validQuestions.length) * 100}%` }}
            transition={{ duration: 0.25 }}
          />
        </div>

        <div className="p-6 md:p-10">
          {/* Question Text */}
          <div className="mb-8 space-y-3">
            {currentQ.year && (
              <p className="text-xs font-sans font-medium text-editorial-muted">
                Βιβλιογραφία έτους {currentQ.year}
              </p>
            )}
            <h4 className="text-xl md:text-2xl font-serif leading-relaxed text-editorial-text">
              {currentQ.text}
            </h4>
          </div>

          {/* Options */}
          <div className="space-y-3 mb-8">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectAtEnd = showExplanation && idx === currentQ.correctAnswer;
              const isWrongAtEnd = showExplanation && isSelected && idx !== currentQ.correctAnswer;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelect(idx)}
                  className={`w-full text-left p-4 md:p-5 border transition-colors flex items-center justify-between gap-4
                    ${showExplanation ? 'cursor-default' : 'cursor-pointer hover:border-editorial-text hover:bg-editorial-light/40'}
                    ${isSelected && !showExplanation ? 'border-editorial-text bg-editorial-light/70 ring-1 ring-editorial-text' : 'border-editorial-border'}
                    ${isCorrectAtEnd && !hideImmediateScore ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-600' : ''}
                    ${isWrongAtEnd && !hideImmediateScore ? 'bg-red-50 border-red-600 ring-1 ring-red-600' : ''}
                  `}
                >
                  <span className="text-base font-serif text-editorial-text leading-relaxed">
                    {opt}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {isCorrectAtEnd && !hideImmediateScore && (
                      <span className="flex items-center gap-1 text-xs font-sans font-semibold text-emerald-700">
                        <CheckCircle2 className="w-5 h-5" />
                        Ορθό
                      </span>
                    )}
                    {isWrongAtEnd && !hideImmediateScore && (
                      <span className="flex items-center gap-1 text-xs font-sans font-semibold text-red-700">
                        <XCircle className="w-5 h-5" />
                        Λάθος
                      </span>
                    )}
                    {(!showExplanation || hideImmediateScore) && (
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-editorial-text border-editorial-text'
                            : 'border-editorial-border'
                        }`}
                      >
                        {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Action Area */}
          <div className="flex flex-col gap-6">
            <AnimatePresence>
              {showExplanation && !hideImmediateScore && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-editorial-light/70 p-5 border border-editorial-border text-sm font-serif leading-relaxed text-editorial-text space-y-2"
                >
                  <div className="flex items-center gap-2 font-sans text-xs font-semibold text-editorial-text">
                    <Info className="w-4 h-4 text-editorial-accent" />
                    <span>Επιστημονική Αιτιολόγηση</span>
                  </div>
                  <p>{currentQ.explanation}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
              <div className="flex items-center gap-2 text-editorial-muted font-sans text-xs">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Επιλέξτε τη μία ορθή απάντηση (πλήκτρα 1–4 & Enter)</span>
              </div>

              <button
                type="button"
                disabled={selectedOption === null}
                onClick={handlePrimaryAction}
                className={`px-7 py-3.5 text-white font-sans text-xs font-semibold transition-colors disabled:opacity-40 flex items-center gap-2 whitespace-nowrap ${
                  showExplanation && !hideImmediateScore
                    ? 'bg-editorial-accent hover:brightness-95'
                    : 'bg-editorial-text hover:bg-black'
                }`}
              >
                {hideImmediateScore
                  ? isLastQuestion
                    ? 'Καταχώρηση & Συνέχεια'
                    : 'Καταχώρηση & Επόμενη'
                  : !showExplanation
                    ? 'Επαλήθευση Απάντησης'
                    : isLastQuestion
                      ? 'Ολοκλήρωση Ενότητας'
                      : 'Επόμενη Ερώτηση'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
