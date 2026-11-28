import React from 'react';
import { CheckCircle2, AlertCircle, BookOpen, Stethoscope, Activity, FileText } from 'lucide-react';
import { StructuredEvaluation } from '../types';

interface StructuredEvaluationViewProps {
  evaluation: StructuredEvaluation;
  compact?: boolean;
}

export const StructuredEvaluationView: React.FC<StructuredEvaluationViewProps> = ({
  evaluation,
  compact = false,
}) => {
  const scoreColor =
    evaluation.score >= 85
      ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
      : evaluation.score >= 70
        ? 'text-blue-800 bg-blue-50 border-blue-200'
        : 'text-red-800 bg-red-50 border-red-200';

  return (
    <div className={`space-y-6 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* Score & Status Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-editorial-light/50 border border-editorial-border">
        <div className="space-y-1">
          <p className="font-sans text-xs font-semibold text-editorial-muted">
            Εκτίμηση Εξεταστή
          </p>
          <p className="font-serif text-base text-editorial-text leading-relaxed">
            {evaluation.summary}
          </p>
        </div>
        <div className={`px-4 py-3 border text-center shrink-0 ${scoreColor}`}>
          <div className="text-2xl font-mono font-bold tabular-nums">{evaluation.score}/100</div>
          <div className="font-sans text-[11px] font-semibold mt-0.5 max-w-[200px]">
            {evaluation.certificationStatus}
          </div>
        </div>
      </div>

      {/* Strengths & Improvements */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 bg-white border border-editorial-border space-y-3">
          <div className="flex items-center gap-2 font-sans text-xs font-bold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Δυνατά Σημεία</span>
          </div>
          <ul className="space-y-2 font-serif text-editorial-text">
            {evaluation.strengths.map((item, i) => (
              <li key={i} className="leading-relaxed pl-3 border-l border-emerald-300">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 bg-white border border-editorial-border space-y-3">
          <div className="flex items-center gap-2 font-sans text-xs font-bold text-amber-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Σημεία Βελτίωσης</span>
          </div>
          <ul className="space-y-2 font-serif text-editorial-text">
            {evaluation.improvements.map((item, i) => (
              <li key={i} className="leading-relaxed pl-3 border-l border-amber-300">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Detailed Analyses */}
      <div className="space-y-4">
        <div className="p-5 bg-white border border-editorial-border space-y-2">
          <div className="flex items-center gap-2 font-sans text-xs font-bold text-editorial-text">
            <Stethoscope className="w-4 h-4 text-editorial-accent" />
            <span>Ανάλυση Κλινικής Λογικής & Διάγνωσης</span>
          </div>
          <p className="font-serif text-editorial-text leading-relaxed">
            {evaluation.clinicalLogicAnalysis}
          </p>
        </div>

        <div className="p-5 bg-white border border-editorial-border space-y-2">
          <div className="flex items-center gap-2 font-sans text-xs font-bold text-editorial-text">
            <Activity className="w-4 h-4 text-editorial-accent" />
            <span>Αξιολόγηση Ιατρικών Πράξεων & Εξετάσεων</span>
          </div>
          <p className="font-serif text-editorial-text leading-relaxed">
            {evaluation.actionAnalysis}
          </p>
        </div>

        <div className="p-5 bg-white border border-editorial-border space-y-2">
          <div className="flex items-center gap-2 font-sans text-xs font-bold text-editorial-text">
            <FileText className="w-4 h-4 text-editorial-accent" />
            <span>Πορεία της Νόσου & Επαγγελματική Κριτική</span>
          </div>
          <p className="font-serif text-editorial-text leading-relaxed">
            {evaluation.diseaseProgression}
          </p>
          <p className="font-serif italic text-editorial-muted leading-relaxed pt-2 border-t border-editorial-border/60">
            {evaluation.professionalCritique}
          </p>
        </div>

        {evaluation.guidelineReferences.length > 0 && (
          <div className="p-5 bg-editorial-light/40 border border-editorial-border space-y-2">
            <div className="flex items-center gap-2 font-sans text-xs font-bold text-editorial-text">
              <BookOpen className="w-4 h-4 text-editorial-accent" />
              <span>Κατευθυντήριες Οδηγίες & Βιβλιογραφικές Αναφορές</span>
            </div>
            <ul className="space-y-1.5 font-sans text-xs text-editorial-muted list-disc pl-5">
              {evaluation.guidelineReferences.map((ref, i) => (
                <li key={i} className="leading-relaxed">
                  {ref}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
