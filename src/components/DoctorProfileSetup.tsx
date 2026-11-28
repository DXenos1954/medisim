import React, { useState, useMemo } from 'react';
import { X, Save, UserCheck, Calendar } from 'lucide-react';
import {
  DoctorProfile,
  DoctorGrade,
  DiseaseCategory,
  GreekRegion,
  GREEK_MEDICAL_ASSOCIATIONS,
  DOCTOR_GRADE_LABELS,
  calculateYearsOfExperience,
} from '../types';

interface DoctorProfileSetupProps {
  initialProfile: DoctorProfile;
  onComplete: (profile: DoctorProfile) => void;
  onCancel: () => void;
}

export const DoctorProfileSetup: React.FC<DoctorProfileSetupProps> = ({
  initialProfile,
  onComplete,
  onCancel,
}) => {
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [amNumber, setAmNumber] = useState(initialProfile.amNumber);
  const [medicalAssociation, setMedicalAssociation] = useState(initialProfile.medicalAssociation);
  const [grade, setGrade] = useState<DoctorGrade>(initialProfile.grade);
  const [primarySpecialty, setPrimarySpecialty] = useState<DiseaseCategory | ''>(
    initialProfile.primarySpecialty || ''
  );
  const [careerStartDate, setCareerStartDate] = useState(initialProfile.careerStartDate);
  const [workSetting, setWorkSetting] = useState<'hospital' | 'health_center' | 'private_practice'>(
    initialProfile.workSetting
  );
  const [region, setRegion] = useState<GreekRegion>(initialProfile.location.region);
  const [city, setCity] = useState(initialProfile.location.city);
  const [setting, setSetting] = useState<'urban' | 'rural'>(initialProfile.location.setting);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayISO = useMemo(() => new Date().toISOString().split('T')[0], []);
  const computedYears = useMemo(() => calculateYearsOfExperience(careerStartDate), [careerStartDate]);
  const sortedSpecialties = useMemo(
    () => Object.values(DiseaseCategory).sort((a, b) => a.localeCompare(b, 'el')),
    []
  );
  const sortedRegions = useMemo(
    () => Object.values(GreekRegion).sort((a, b) => a.localeCompare(b, 'el')),
    []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg('Παρακαλούμε συμπληρώστε το ονοματεπώνυμο του ιατρού.');
      return;
    }
    if (careerStartDate && careerStartDate > todayISO) {
      setErrorMsg('Η ημερομηνία έναρξης επαγγέλματος δεν μπορεί να είναι μελλοντική.');
      return;
    }

    onComplete({
      fullName: fullName.trim(),
      amNumber: amNumber.trim(),
      medicalAssociation,
      grade,
      primarySpecialty,
      careerStartDate,
      workSetting,
      location: {
        region,
        city: city.trim() || region,
        setting,
      },
    });
  };

  return (
    <div className="bg-white border border-editorial-border shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
      <div className="flex items-center justify-between px-6 py-5 border-b border-editorial-border bg-editorial-light/50 shrink-0">
        <div>
          <p className="text-xs font-sans font-semibold text-editorial-accent">Προφίλ Ιατρού</p>
          <h2 className="text-2xl font-serif italic text-editorial-text">
            Στοιχεία & Κλινικό Πλαίσιο
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Κλείσιμο"
          className="p-2 text-editorial-muted hover:text-editorial-text border border-transparent hover:border-editorial-border transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 font-sans">
        {errorMsg && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* Section 1: Identity & Medical Association */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-editorial-text border-b border-editorial-border/60 pb-2">
            <UserCheck className="w-4 h-4 text-editorial-accent" />
            <span>Στοιχεία Μητρώου & Ιατρικού Συλλόγου</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Ονοματεπώνυμο Ιατρού *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="π.χ. Δρ. Κωνσταντίνος Παπαδόπουλος"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Αριθμός Μητρώου (Α.Μ.)
              </label>
              <input
                type="text"
                value={amNumber}
                onChange={(e) => setAmNumber(e.target.value)}
                placeholder="π.χ. ΑΜ-94031"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Ιατρικός Σύλλογος
              </label>
              <select
                value={medicalAssociation}
                onChange={(e) => setMedicalAssociation(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
              >
                {GREEK_MEDICAL_ASSOCIATIONS.map((assoc) => (
                  <option key={assoc} value={assoc}>
                    {assoc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Βαθμίδα / Επίπεδο Ιατρού
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as DoctorGrade)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
              >
                {(Object.entries(DOCTOR_GRADE_LABELS) as [DoctorGrade, string][]).map(
                  ([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Experience & Clinical Context */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-editorial-text border-b border-editorial-border/60 pb-2">
            <Calendar className="w-4 h-4 text-editorial-accent" />
            <span>Εμπειρία & Πλαίσιο Άσκησης</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-editorial-muted">
                  Ημερομηνία Έναρξης Επαγγέλματος *
                </label>
                {careerStartDate && (
                  <span className="text-xs font-mono font-semibold text-editorial-accent tabular-nums">
                    {computedYears} {computedYears === 1 ? 'έτος' : 'έτη'}
                  </span>
                )}
              </div>
              <input
                type="date"
                max={todayISO}
                value={careerStartDate}
                onChange={(e) => setCareerStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Κύρια Ειδικότητα (προαιρετικό)
              </label>
              <select
                value={primarySpecialty}
                onChange={(e) => setPrimarySpecialty(e.target.value as DiseaseCategory | '')}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
              >
                <option value="">— Χωρίς προεπιλογή —</option>
                {sortedSpecialties.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Πλαίσιο Εργασίας
              </label>
              <select
                value={workSetting}
                onChange={(e) =>
                  setWorkSetting(e.target.value as 'hospital' | 'health_center' | 'private_practice')
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
              >
                <option value="hospital">Νοσοκομείο</option>
                <option value="health_center">Κέντρο Υγείας</option>
                <option value="private_practice">Ιδιωτικό Ιατρείο</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Τύπος Πληθυσμού
              </label>
              <select
                value={setting}
                onChange={(e) => setSetting(e.target.value as 'urban' | 'rural')}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
              >
                <option value="urban">Αστικό</option>
                <option value="rural">Αγροτικό / Νησιωτικό</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Περιοχή (Περιφερειακή Ενότητα / Νομός)
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as GreekRegion)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
              >
                {sortedRegions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-editorial-muted mb-1.5">
                Πόλη / Δήμος *
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="π.χ. Αθήνα, Θεσσαλονίκη, Πάτρα"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-editorial-border focus:outline-none focus:border-editorial-text"
                required
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-editorial-muted leading-relaxed bg-editorial-light/50 p-3.5 border border-editorial-border/60">
          Τα στοιχεία του προφίλ προσαρμόζουν την επιδημιολογία των περιστατικών, τη δυσκολία των ερωτήσεων και τα κριτήρια της κλινικής αξιολόγησης, και αποθηκεύονται τοπικά στη συσκευή σας.
        </p>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-editorial-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2.5 border border-editorial-border text-editorial-muted hover:text-editorial-text hover:bg-editorial-light/50 text-xs font-semibold transition-colors"
          >
            Ακύρωση
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 bg-editorial-text hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            Αποθήκευση Προφίλ
          </button>
        </div>
      </form>
    </div>
  );
};
