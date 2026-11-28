import React from 'react';
import { ArchivedCase } from '../types';
import { Award, TrendingUp, CheckCircle2 } from 'lucide-react';

interface ProgressDashboardProps {
  archivedCases: ArchivedCase[];
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ archivedCases }) => {
  const totalCompleted = archivedCases.length;
  const averageScore =
    totalCompleted > 0
      ? Math.round(archivedCases.reduce((acc, c) => acc + c.score, 0) / totalCompleted)
      : 0;
  const certifiedCount = archivedCases.filter(
    (c) => c.appMode === 'certification' && c.passedCertification
  ).length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white p-6 border border-editorial-border flex items-center gap-4">
        <div className="p-3 bg-emerald-50 text-emerald-700 border border-emerald-200/70">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-sans font-medium text-editorial-muted">
            Ολοκληρωμένα Περιστατικά
          </div>
          <div className="text-2xl font-mono font-semibold text-editorial-text tabular-nums">
            {totalCompleted}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 border border-editorial-border flex items-center gap-4">
        <div className="p-3 bg-blue-50 text-blue-700 border border-blue-200/70">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-sans font-medium text-editorial-muted">
            Μέσος Όρος Βαθμολογίας
          </div>
          <div className="text-2xl font-mono font-semibold text-editorial-text tabular-nums">
            {totalCompleted > 0 ? `${averageScore}%` : '—'}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 border border-editorial-border flex items-center gap-4">
        <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200/70">
          <Award className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-sans font-medium text-editorial-muted">
            Επιτυχείς Πιστοποιήσεις (≥85%)
          </div>
          <div className="text-2xl font-mono font-semibold text-editorial-text tabular-nums">
            {certifiedCount}
          </div>
        </div>
      </div>
    </div>
  );
};
