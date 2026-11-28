import React from 'react';
import { Disease } from '../types';

interface CertificateCardProps {
  candidateName: string;
  candidateAM: string;
  candidateAssociation: string;
  disease: Disease;
  basicScore: number;
  recentScore: number;
  patientScore: number;
  totalWeighted: number;
  issuedDate: string;
  certHash: string;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  candidateName,
  candidateAM,
  candidateAssociation,
  disease,
  basicScore,
  recentScore,
  patientScore,
  totalWeighted,
  issuedDate,
  certHash,
}) => {
  return (
    <div
      id="cert-print-area"
      className="bg-[#FDFBF7] border-4 border-double border-blue-950 p-8 md:p-12 shadow-sm text-center space-y-8 max-w-4xl mx-auto"
    >
      <div className="border border-blue-950/20 p-6 md:p-10 space-y-8">
        <div className="space-y-2">
          <div className="text-xs font-sans font-bold tracking-[0.35em] text-blue-950">
            ΕΛΛΗΝΙΚΗ ΔΗΜΟΚΡΑΤΙΑ
          </div>
          <div className="text-lg md:text-xl font-sans font-extrabold tracking-wide text-blue-900 border-b border-blue-950/15 pb-4 max-w-lg mx-auto">
            {candidateAssociation.toUpperCase()}
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="font-serif italic text-3xl md:text-4xl text-blue-950 font-normal">
            Πιστοποιητικό Κλινικής Επάρκειας
          </h4>
          <p className="text-xs font-sans tracking-[0.2em] font-semibold text-editorial-muted">
            CERTIFICATE OF MEDICAL CLINICAL COMPETENCE
          </p>
        </div>

        <div className="space-y-2 py-3">
          <p className="text-sm font-serif italic text-editorial-text">
            Διά του παρόντος βεβαιούται ότι ο/η ιατρός
          </p>
          <p className="text-2xl md:text-3xl font-serif font-bold text-blue-950 tracking-wide select-all">
            {candidateName}
          </p>
          <p className="text-xs font-mono text-editorial-muted font-semibold">
            Αριθμός Μητρώου Συλλόγου: {candidateAM}
          </p>
        </div>

        <div className="max-w-2xl mx-auto text-sm font-serif leading-relaxed text-editorial-text space-y-3">
          <p className="italic">
            αξιολογήθηκε επιτυχώς στη θεωρητική και πρακτική διαχείριση της πάθησης
          </p>
          <p className="text-lg font-bold text-blue-900 not-italic">
            {disease.name}
            {disease.icd10Code ? ` (ICD-10: ${disease.icd10Code})` : ''}
          </p>
          <p className="text-xs font-sans font-semibold text-editorial-muted">
            Ειδικότητα: {disease.category}
          </p>
          <p className="italic">
            επιδεικνύοντας εξαιρετική επάρκεια στους τρεις πυλώνες: Βασικές Επιστήμες (
            <span className="font-mono not-italic font-semibold tabular-nums">{basicScore}%</span>),
            Πρόσφατες Εξελίξεις (
            <span className="font-mono not-italic font-semibold tabular-nums">{recentScore}%</span>),
            και Κλινική Προσομοίωση Εικονικού Ασθενούς (
            <span className="font-mono not-italic font-semibold tabular-nums">{patientScore}%</span>)
            με συνολική βαθμολογία{' '}
            <span className="font-mono not-italic font-bold underline tabular-nums">
              {totalWeighted}%
            </span>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-8 items-end max-w-xl mx-auto text-left">
          <div className="space-y-1">
            <span className="block text-[10px] font-sans font-semibold tracking-wider text-editorial-muted">
              Ημερομηνία Έκδοσης
            </span>
            <span className="block text-xs font-mono font-bold text-editorial-text">
              {issuedDate}
            </span>
            <span className="block text-[10px] font-sans font-semibold tracking-wider text-editorial-muted mt-3">
              Κωδικός Πιστοποίησης
            </span>
            <span className="block text-xs font-mono text-blue-900 font-bold select-all">
              {certHash}
            </span>
          </div>
          <div className="sm:text-right space-y-2">
            <div className="inline-block border-b border-blue-950/30 w-36 h-10" />
            <span className="block text-[10px] font-sans font-semibold tracking-wider text-editorial-muted">
              Ο Πρόεδρος του Συλλόγου
            </span>
            <span className="block text-xs font-serif italic text-editorial-text">
              Υπογραφή & Ψηφιακή Σφραγίδα
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
