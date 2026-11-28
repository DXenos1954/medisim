/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DemoQuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  year?: number;
}

export interface DemoDiseaseScenario {
  id: string;
  name: string;
  category: string;
  description: string;
  icd10Code: string;
  isCommon: boolean;
  certificationRequirements: string[];
  clinicalFindings: string[];
  labResults: string[];
  suggestedProcedures: string[];
  basicSciencesQuiz: DemoQuizQuestion[];
  recentDevelopmentsQuiz: DemoQuizQuestion[];
  patientPersona: {
    id: string;
    name: string;
    age: number;
    gender: "Άνδρας" | "Γυναίκα";
    occupation: string;
  };
  symptomReplies: {
    onset: string;
    associated: string;
    history: string;
    meds: string;
    defaultReplies: string[];
  };
  examOutcomes: Record<
    string,
    { outcome: string; pathologicalFinding: string; normalDistractor: string }
  >;
}

const CARDIOLOGY_DEMO: DemoDiseaseScenario = {
  id: "demo-afib-2026",
  name: "Κολπική Μαρμαρυγή με Ταχεία Κοιλιακή Ανταπόκριση (Atrial Fibrillation with RVR)",
  category: "Καρδιολογία",
  description:
    "Οξεία εμφάνιση παροξυσμικής Κολπικής Μαρμαρυγής (Paroxysmal Atrial Fibrillation) με ταχεία κοιλιακή ανταπόκριση, αιμοδυναμικά σταθερή, σε ασθενή με αρτηριακή υπέρταση (Hypertension) βάσει κατευθυντήριων οδηγιών ESC 2024.",
  icd10Code: "I48.0",
  isCommon: true,
  certificationRequirements: [
    "Διαγνωστική Ικανότητα (Κλινική & Εργαστηριακή)",
    "Θεραπευτική Προσέγγιση (Έλεγχος Συχνότητας/Ρυθμού & Αντιπηξία)",
    "Εκτίμηση Θρομβοεμβολικού Κινδύνου (CHA2DS2-VA)",
    "Επικοινωνία & Ενσυναίσθηση (Ελληνικό Πλαίσιο)",
  ],
  clinicalFindings: [
    "Αρρυθμικός, άρρυθμος σφυγμός (Irregularly irregular pulse) ~128/λεπτό",
    "Αρτηριακή Πίεση (Blood Pressure) 142/86 mmHg, SpO2 97% στον αέρα δωματίου",
    "Απουσία πνευμονικών ρόγχων (Clear lung fields bilaterally), ήπιο αίσθημα παλμών",
  ],
  labResults: [
    "12-πολικό ΗΚΓ (12-lead ECG): Απουσία κυμάτων P, ακανόνιστα διαστήματα R-R, στενά QRS, συχνότητα 130/λεπτό",
    "Τροπονίνη υψηλής ευαισθησίας (hs-cTnI): 11 ng/L (εντός φυσιολογικών ορίων)",
    "TSH: 1.8 mIU/L (φυσιολογική), Κάλιο (K+): 4.1 mEq/L, eGFR: 78 mL/min/1.73m²",
  ],
  suggestedProcedures: [
    "12-πολικό Ηλεκτροκαρδιογράφημα (12-lead ECG)",
    "Αιματολογικός & Βιοχημικός Έλεγχος με Ηλεκτρολύτες, TSH και Τροπονίνη (Labs + hs-cTn)",
    "Διαθωρακικό Υπερηχοκαρδιογράφημα (Transthoracic Echocardiogram - TTE)",
    "Χορήγηση Β-αποκλειστή ενδοφλεβίως ή από του στόματος (Beta-blocker Rate Control)",
    "Υπολογισμός CHA2DS2-VA & Έναρξη Αντιπηκτικής Αγωγής (DOAC Anticoagulation)",
  ],
  basicSciencesQuiz: [
    {
      id: "bs-1",
      text: "Ποια είναι η κύρια ανατομική εστία εκτόπων εκφορτίσεων που πυροδοτεί την παροξυσμική Κολπική Μαρμαρυγή (Paroxysmal Atrial Fibrillation);",
      options: [
        "Ο κολποκοιλιακός κόμβος (AV node)",
        "Τα μυοκαρδιακά περιβλήματα των πνευμονικών φλεβών (Pulmonary vein sleeves)",
        "Το δεμάτιο του His (Bundle of His)",
        "Η κορυφή της αριστερής κοιλίας (Left ventricular apex)",
      ],
      correctAnswer: 1,
      explanation:
        "Πάνω από το 90% των εκτόπων εστιών που πυροδοτούν παροξυσμική Κολπική Μαρμαρυγή προέρχονται από τα μυοκαρδιακά περιβλήματα των πνευμονικών φλεβών στον αριστερό κόλπο (Left atrium).",
      year: 2021,
    },
    {
      id: "bs-2",
      text: "Ποιο ηλεκτροκαρδιογραφικό εύρημα είναι παθογνωμονικό της Κολπικής Μαρμαρυγής (Atrial Fibrillation);",
      options: [
        "Πριονωτά κύματα πτερυγισμού (Sawtooth flutter waves) με σταθερό R-R",
        "Παράταση διαστήματος PR > 200 ms",
        "Απουσία διακριτών κυμάτων P με απολύτως ακανόνιστα διαστήματα R-R (Irregularly irregular R-R)",
        "Ανάσπαση ST στις απαγωγές V1–V4",
      ],
      correctAnswer: 2,
      explanation:
        "Η Κολπική Μαρμαρυγή χαρακτηρίζεται από χαοτική κολπική ηλεκτρική δραστηριότητα (κύματα f), απουσία διακριτών κυμάτων P και απολύτως ακανόνιστα διαστήματα R-R.",
      year: 2020,
    },
    {
      id: "bs-3",
      text: "Ποιος είναι ο μηχανισμός δράσης της Απιξαμπάνης (Apixaban) στην πρόληψη αγγειακού εγκεφαλικού επεισοδίου;",
      options: [
        "Άμεση αναστολή της θρομβίνης (Direct Factor IIa inhibitor)",
        "Αναστολή της αναγωγάσης της βιταμίνης K (Vitamin K epoxide reductase)",
        "Μη αναστρέψιμη αναστολή της COX-1 των αιμοπεταλίων",
        "Άμεση εκλεκτική αναστολή του παράγοντα Xa (Direct Factor Xa inhibitor)",
      ],
      correctAnswer: 3,
      explanation:
        "Η Απιξαμπάνη (Apixaban) είναι άμεσος εκλεκτικός αναστολέας του παράγοντα Xa (Factor Xa), μειώνοντας τη μετατροπή της προθρομβίνης σε θρομβίνη.",
      year: 2022,
    },
    {
      id: "bs-4",
      text: "Γιατί οι μη-διυδροπυριδινικοί αναστολείς διαύλων ασβεστίου (Verapamil, Diltiazem) αντενδείκνυνται στην Κολπική Μαρμαρυγή με μειωμένο κλάσμα εξώθησης (HFrEF);",
      options: [
        "Έχουν αρνητική ινότροπο δράση (Negative inotropic effect) που επιδεινώνει την καρδιακή ανεπάρκεια",
        "Προκαλούν σοβαρή υπερκαλιαιμία",
        "Επιταχύνουν την αγωγή στον κολποκοιλιακό κόμβο",
        "Αδρανοποιούν τα από του στόματος αντιπηκτικά (DOACs)",
      ],
      correctAnswer: 0,
      explanation:
        "Η βεραπαμίλη (Verapamil) και η διλτιαζέμη (Diltiazem) ασκούν σημαντική αρνητική ινότροπο δράση και αντενδείκνυνται όταν το LVEF < 40%.",
      year: 2021,
    },
    {
      id: "bs-5",
      text: "Ποια αιμοδυναμική συνέπεια της Κολπικής Μαρμαρυγής εξηγεί την επιδείνωση δύσπνοιας σε ασθενείς με διαστολική δυσλειτουργία;",
      options: [
        "Απώλεια της κολπικής συστολής (Loss of atrial kick), που συμβάλλει έως 20–30% στην κοιλιακή πλήρωση",
        "Άμεση αύξηση της συστηματικής αγγειακής αντίστασης",
        "Μείωση του κορεσμού οξυγόνου λόγω δεξιοαριστερής διαφυγής",
        "Βραδυκαρδία με παράταση του διαστολικού χρόνου",
      ],
      correctAnswer: 0,
      explanation:
        "Η απώλεια της συντονισμένης κολπικής συστολής (atrial kick) σε συνδυασμό με τη βράχυνση της διαστολής λόγω ταχυκαρδίας μειώνει απότομα την κοιλιακή πλήρωση και την καρδιακή παροχή.",
      year: 2023,
    },
  ],
  recentDevelopmentsQuiz: [
    {
      id: "rd-1",
      text: "Τι άλλαξε το 2024 στις κατευθυντήριες οδηγίες της Ευρωπαϊκής Καρδιολογικής Εταιρείας (ESC 2024) σχετικά με το σκορ εκτίμησης θρομβοεμβολικού κινδύνου;",
      options: [
        "Καταργήθηκε η ηλικία ως παράγοντας κινδύνου",
        "Υιοθετήθηκε το CHA2DS2-VA (χωρίς το φύλο ως ξεχωριστό κριτήριο) για απλούστερη λήψη απόφασης αντιπηξίας",
        "Η ασπιρίνη επανήλθε ως πρώτη γραμμή για σκορ 1",
        "Η αντιπηξία ξεκινά μόνο εφόσον το σκορ είναι ≥ 4",
      ],
      correctAnswer: 1,
      explanation:
        "Οι οδηγίες ESC 2024 εισήγαγαν το CHA2DS2-VA (αφαιρώντας το γυναικείο φύλο ως ανεξάρτητο παράγοντα), με ισχυρή ένδειξη (Class I) αντιπηξίας σε CHA2DS2-VA ≥ 2.",
      year: 2024,
    },
    {
      id: "rd-2",
      text: "Ποιο νέο πλαίσιο ολοκληρωμένης διαχείρισης της Κολπικής Μαρμαρυγής προτείνουν οι οδηγίες ESC 2024 (αντικαθιστώντας το παλαιότερο ABC);",
      options: [
        "AF-CARE (Comorbidities, Avoid stroke, Reduce symptoms, Evaluation)",
        "MONA-B",
        "FAST-HUG",
        "CURB-65",
      ],
      correctAnswer: 0,
      explanation:
        "Το πλαίσιο AF-CARE των οδηγιών ESC 2024 δίνει έμφαση στη διαχείριση συννοσηροτήτων (C), πρόληψη εγκεφαλικού (A), έλεγχο συμπτωμάτων/ρυθμού (R) και δυναμική επαναξιολόγηση (E).",
      year: 2024,
    },
    {
      id: "rd-3",
      text: "Τι κατέδειξε η κλινική μελέτη EAST-AFNET 4 για τη στρατηγική πρώιμου ελέγχου ρυθμού (Early Rhythm Control) σε πρόσφατα διαγνωσθείσα Κολπική Μαρμαρυγή;",
      options: [
        "Αύξηση θνητότητας σε σχέση με τον έλεγχο συχνότητας",
        "Καμία διαφορά σε καρδιαγγειακά συμβάματα",
        "Σημαντική μείωση καρδιαγγειακού θανάτου, εγκεφαλικού και νοσηλειών για καρδιακή ανεπάρκεια",
        "Όφελος μόνο σε ασθενείς κάτω των 40 ετών",
      ],
      correctAnswer: 2,
      explanation:
        "Η μελέτη EAST-AFNET 4 έδειξε ότι ο πρώιμος έλεγχος ρυθμού εντός του πρώτου έτους από τη διάγνωση μειώνει σημαντικά τα μείζονα καρδιαγγειακά συμβάματα.",
      year: 2020,
    },
    {
      id: "rd-4",
      text: "Ποια νεότερη μη-θερμική τεχνική κατάλυσης (Ablation) κερδίζει έδαφος την περίοδο 2023–2025 λόγω μειωμένου κινδύνου βλάβης οισοφάγου και φρενικού νεύρου;",
      options: [
        "Κατάλυση παλμικού πεδίου (Pulsed Field Ablation - PFA)",
        "Χειρουργική περικαρδιεκτομή",
        "Εμφύτευση βηματοδότη χωρίς ηλεκτρόδια",
        "Υπερηχογραφική λιθοτριψία",
      ],
      correctAnswer: 0,
      explanation:
        "Η κατάλυση παλμικού πεδίου (Pulsed Field Ablation - PFA) χρησιμοποιεί μη-θερμική ηλεκτροπόρωση με υψηλή ιστική εκλεκτικότητα για το μυοκάρδιο, προστατεύοντας παρακείμενες δομές.",
      year: 2024,
    },
    {
      id: "rd-5",
      text: "Σύμφωνα με τις σύγχρονες οδηγίες (ESC 2024), ποια κατηγορία αντιπηκτικών προτιμάται έναντι των ανταγωνιστών βιταμίνης Κ (VKAs) στους περισσότερους ασθενείς με μη βαλβιδική Κολπική Μαρμαρυγή;",
      options: [
        "Ηπαρίνη χαμηλού μοριακού βάρους εφ' όρου ζωής",
        "Διπλή αντιαιμοπεταλιακή αγωγή (DAPT)",
        "Άμεσα από του στόματος αντιπηκτικά (DOACs: Apixaban, Rivaroxaban, Dabigatran, Edoxaban)",
        "Κλοπιδογρέλη σε μονοθεραπεία",
      ],
      correctAnswer: 2,
      explanation:
        "Τα DOACs αποτελούν σύσταση Class I έναντι των VKAs (εκτός από μέτρια-σοβαρή στένωση μιτροειδούς ή μηχανικές βαλβίδες) λόγω καλύτερου προφίλ ασφάλειας έναντι ενδοκράνιας αιμορραγίας.",
      year: 2024,
    },
  ],
  patientPersona: {
    id: "demo-patient-1",
    name: "Γεώργιος Νικολάου",
    age: 64,
    gender: "Άνδρας",
    occupation: "Συνταξιούχος Μηχανικός",
  },
  symptomReplies: {
    onset:
      "Ξεκίνησε χθες το βράδυ ξαφνικά ενώ έβλεπα τηλεόραση. Ένιωσα την καρδιά μου να χτυπάει πολύ γρήγορα και ακανόνιστα, σαν φτερούγισμα στο στήθος, και δεν έχει περάσει από τότε.",
    associated:
      "Έχω μια ελαφριά ζάλη όταν σηκώνομαι και λαχανιάζω λίγο στις σκάλες, αλλά δεν έχω οξύ πόνο στο στήθος ούτε έχω λιποθυμήσει. Πυρετό δεν έχω.",
    history:
      "Έχω αυξημένη πίεση εδώ και 8 χρόνια. Δεν έχω περάσει έμφραγμα ούτε εγκεφαλικό. Πίνω 2 καφέδες τη μέρα και δεν καπνίζω εδώ και 10 χρόνια.",
    meds:
      "Παίρνω αμλοδιπίνη 5 mg κάθε πρωί για την πίεση. Δεν έχω γνωστές αλλεργίες σε φάρμακα και δεν παίρνω κάποιο αντιπηκτικό.",
    defaultReplies: [
      "Νιώθω κυρίως αυτό το έντονο φτερούγισμα και μια ανησυχία στο στήθος, γιατρέ. Θα χρειαστεί να μείνω στο νοσοκομείο;",
      "Όταν κάθομαι ήρεμα είμαι κάπως καλύτερα, αλλά νιώθω ακόμα τους παλμούς μου πολύ γρήγορους και μπερδεμένους.",
      "Παλαιότερα μου είχε συμβεί άλλη μία φορά για δέκα λεπτά πριν λίγους μήνες, αλλά πέρασε μόνο του και δεν το έψαξα.",
    ],
  },
  examOutcomes: {
    vital: {
      outcome:
        "Ζωτικά Σημεία (Vital Signs): Αρτηριακή Πίεση 142/86 mmHg, Καρδιακή Συχνότητα 128 σφύξεις/λεπτό με έντονη αρρυθμία, Αναπνευστική Συχνότητα 18/λεπτό, Θερμοκρασία 36.6°C, SpO2 97% στον αέρα δωματίου.",
      pathologicalFinding:
        "Ταχυκαρδία 128/λεπτό με αρρυθμικό σφυγμό (Irregularly irregular tachycardia), αιμοδυναμικά σταθερός.",
      normalDistractor:
        "Φυσιολογική φλεβοκομβική βραδυκαρδία 56/λεπτό με υπόταση 85/55 mmHg.",
    },
    cardio: {
      outcome:
        "Ακρόαση Καρδιάς & Πνευμόνων (Cardiopulmonary Auscultation): Καρδιακοί τόνοι απολύτως άρρυθμοι σε ρυθμό και ένταση (Irregularly irregular rhythm), ταχυκαρδία ~130/λεπτό, χωρίς σαφές παθολογικό φύσημα ή καλπασμό S3. Αναπνευστικό ψιθύρισμα καθαρό άμφω χωρίς ρόγχους.",
      pathologicalFinding:
        "Απολύτως άρρυθμος καρδιακός ρυθμός (Irregularly irregular) με έλλειμμα σφυγμού και καθαρά πνευμονικά πεδία.",
      normalDistractor:
        "Ευκρινείς ρυθμικοί καρδιακοί τόνοι με εκτεταμένους υγρούς τρίζοντες ρόγχους άμφω έως τα μέσα πνευμονικά πεδία.",
    },
    defaultExam: {
      outcome:
        "Η κλινική εξέταση δεν ανέδειξε πρόσθετα εστιακά παθολογικά ευρήματα: κοιλία μαλακή και ανώδυνη, χωρίς περιφερικά οιδήματα ή νευρολογικά ελλείμματα, δέρμα θερμό και καλά αιματούμενο.",
      pathologicalFinding:
        "Χωρίς σημεία καρδιακής απορρύθμισης, οιδήματος ή εστιακού νευρολογικού ελλείμματος (Relevant negative finding).",
      normalDistractor:
        "Έντονος ασκίτης, σκληρή ηπατομεγαλία 4 εκ. υπό το πλευρικό τόξο και αμφοτερόπλευρο σφυροειδές οίδημα.",
    },
  },
};

export function createDemoDisease(category: string, customTopic?: string): DemoDiseaseScenario {
  if (category === "Καρδιολογία" && !customTopic) {
    return CARDIOLOGY_DEMO;
  }

  const topicLabel = customTopic?.trim()
    ? customTopic.trim()
    : `Κλινικό Περιστατικό Επίδειξης — ${category} (Demo Case)`;

  return {
    ...CARDIOLOGY_DEMO,
    id: `demo-${Date.now()}`,
    name: customTopic?.trim()
      ? `${topicLabel} [Λειτουργία Επίδειξης]`
      : `${CARDIOLOGY_DEMO.name} (${category} — Demo)`,
    category,
    description: `Περιστατικό επίδειξης για την ειδικότητα ${category}. Για δυναμική παραγωγή εξατομικευμένων περιστατικών ανά ειδικότητα και πάθηση, ρυθμίστε το GEMINI_API_KEY στο αρχείο .env.local.`,
  };
}

export function generateDemoPatientReply(
  messageHistory: { role: string; text: string }[],
  userMessage: string
): string {
  const q = userMessage.toLowerCase();
  const s = CARDIOLOGY_DEMO.symptomReplies;
  if (q.includes("πότε") || q.includes("ξεκίν") || q.includes("ενόχλ") || q.includes("ενοχλ") || q.includes("σήμερα")) {
    return s.onset;
  }
  if (q.includes("συνοδ") || q.includes("πυρετ") || q.includes("δύσπν") || q.includes("δυσπν") || q.includes("πόνο") || q.includes("πονο") || q.includes("ζάλ")) {
    return s.associated;
  }
  if (q.includes("φάρμακ") || q.includes("φαρμακ") || q.includes("αλλεργ") || q.includes("αγωγ")) {
    return s.meds;
  }
  if (q.includes("ιστορικ") || q.includes("πίεση") || q.includes("πιεση") || q.includes("καπν") || q.includes("οικογεν")) {
    return s.history;
  }
  const idx = messageHistory.length % s.defaultReplies.length;
  return s.defaultReplies[idx];
}

export function generateDemoIntervention(interventionName: string, isPhysicalExam: boolean) {
  const name = interventionName.toLowerCase();
  if (isPhysicalExam) {
    if (name.includes("ζωτικ") || name.includes("vital")) {
      return CARDIOLOGY_DEMO.examOutcomes.vital;
    }
    if (name.includes("ακρόασ") || name.includes("ακροασ") || name.includes("καρδ")) {
      return CARDIOLOGY_DEMO.examOutcomes.cardio;
    }
    return CARDIOLOGY_DEMO.examOutcomes.defaultExam;
  }

  if (name.includes("ηκγ") || name.includes("ecg") || name.includes("ηλεκτροκαρδ")) {
    return {
      outcome:
        "12-πολικό ΗΚΓ (12-lead ECG): Κολπική μαρμαρυγή με ταχεία κοιλιακή ανταπόκριση (AFib with RVR) ~130/λεπτό, απουσία κυμάτων P, απολύτως ακανόνιστα διαστήματα R-R, στενά συμπλέγματα QRS (88 ms), χωρίς οξείες ισχαιμικές αλλοιώσεις ST-T.",
    };
  }
  if (name.includes("εργαστηρ") || name.includes("αιματ") || name.includes("tsh") || name.includes("τροπον")) {
    return {
      outcome:
        "Εργαστηριακός Έλεγχος (Lab Panel): Hb 14.1 g/dL, WBC 7.400/μL, PLT 235.000/μL, Κάλιο (K+) 4.1 mEq/L, Νάτριο (Na+) 139 mEq/L, Κρεατινίνη 0.95 mg/dL (eGFR 78), TSH 1.8 mIU/L (ευθυρεοειδικός), hs-cTnI 11 ng/L (αρνητική).",
    };
  }
  if (name.includes("υπερηχ") || name.includes("tte") || name.includes("echo")) {
    return {
      outcome:
        "Διαθωρακικό Υπερηχοκαρδιογράφημα (TTE): Διατηρημένο κλάσμα εξώθησης αριστερής κοιλίας (LVEF ~60%), ήπια υπερτροφία αριστερής κοιλίας (LVH), ήπια διάταση αριστερού κόλπου (LAVI 36 mL/m²), χωρίς σημαντική βαλβιδοπάθεια ή περικαρδιακή συλλογή.",
    };
  }
  return {
    outcome: `Η πράξη «${interventionName}» εκτελέστηκε επιτυχώς (Λειτουργία Επίδειξης): Ο ασθενής παραμένει αιμοδυναμικά σταθερός (ΑΠ 132/80 mmHg, SpO2 98%) με προοδευτική ύφεση της ταχυκαρδίας (HR 96/λεπτό).`,
  };
}

export function generateDemoEvaluation(
  userDiagnosis: string,
  performedActions: { name: string; outcome: string }[]
) {
  const text = userDiagnosis.toLowerCase();
  const hasAfib =
    text.includes("μαρμαρυγ") || text.includes("fibrillation") || text.includes("afib") || text.includes("κολπικ");
  const hasAnticoag =
    text.includes("αντιπηκ") || text.includes("doac") || text.includes("apixaban") || text.includes("cha2ds2") || text.includes("ελιξ") || text.includes("β-αποκλ") || text.includes("beta");

  let score = 68;
  if (hasAfib) score += 16;
  if (hasAnticoag) score += 8;
  if (performedActions.length >= 2) score += 5;
  score = Math.min(96, score);

  const certificationStatus =
    score >= 85
      ? "Πλήρης Πιστοποίηση - Κατάλληλος για Νοσοκομειακό & Ιδιωτικό έργο."
      : score >= 70
        ? "Περιορισμένη Πιστοποίηση - Κατάλληλος για ιδιωτικό ιατρείο. Προτείνεται περαιτέρω παρακολούθηση."
        : "Ανεπαρκής - Απαιτείται επανεκπαίδευση.";

  return {
    score,
    certificationStatus,
    summary: hasAfib
      ? "Αναγνωρίσατε σωστά την Κολπική Μαρμαρυγή (Atrial Fibrillation) και τεκμηριώσατε συστηματικά την κλινική σας προσέγγιση. (Αξιολόγηση Λειτουργίας Επίδειξης — συνδέστε το GEMINI_API_KEY για πλήρη εξατομικευμένη αξιολόγηση AI.)"
      : "Η τελική διάγνωση δεν ανέφερε ρητά την Κολπική Μαρμαρυγή (Atrial Fibrillation), η οποία αποτελεί την κύρια διάγνωση βάσει κλινικής εικόνας και ΗΚΓ. (Αξιολόγηση Λειτουργίας Επίδειξης.)",
    strengths: [
      performedActions.length > 0
        ? `Διενεργήσατε ${performedActions.length} στοχευμένες κλινικές/διαγνωστικές πράξεις πριν τη διάγνωση.`
        : "Ολοκληρώσατε τη δομημένη κατάθεση κλινικού φακέλου.",
      hasAfib
        ? "Ακριβής ταυτοποίηση της υποκείμενης αρρυθμίας (Atrial Fibrillation)."
        : "Εντοπισμός της ανάγκης περαιτέρω καρδιολογικής διερεύνησης.",
    ],
    improvements: [
      !hasAnticoag
        ? "Συμπεριλάβετε ρητά τον υπολογισμό CHA2DS2-VA και την απόφαση έναρξης αντιπηκτικής αγωγής (DOAC) καθώς και τον έλεγχο συχνότητας/ρυθμού."
        : "Ενισχύστε την καταγραφή σχεδίου επαναξιολόγησης (Evaluation) κατά το πλαίσιο AF-CARE.",
      "Για εξατομικευμένη κριτική σε όλα τα ιατρικά πεδία, προσθέστε το GEMINI_API_KEY στο .env.local.",
    ],
    guidelineReferences: [
      "2024 ESC Guidelines for the management of atrial fibrillation (AF-CARE pathway & CHA2DS2-VA score)",
      "Ελληνική Καρδιολογική Εταιρεία (ΕΚΕ) — Κατευθυντήριες Οδηγίες Διαχείρισης Αρρυθμιών",
    ],
    clinicalLogicAnalysis: hasAfib
      ? "Η διαγνωστική συλλογιστική σας συνέδεσε ορθά το αίσθημα παλμών, τον άρρυθμο σφυγμό και την ηλεκτροκαρδιογραφική εικόνα με την Κολπική Μαρμαρυγή (Atrial Fibrillation)."
      : "Τα συμπτώματα (αιφνίδιο αίσθημα παλμών, άρρυθμος σφυγμός ~128/λεπτό) κατευθύνουν πρωτίστως σε Κολπική Μαρμαρυγή (Atrial Fibrillation), η οποία επιβεβαιώνεται με 12-πολικό ΗΚΓ.",
    actionAnalysis:
      performedActions.length > 0
        ? `Εκτελέστηκαν ${performedActions.length} πράξεις (${performedActions.map((a) => a.name).join(", ")}), ενισχύοντας την αντικειμενική τεκμηρίωση.`
        : "Συνιστάται η διενέργεια 12-πολικού ΗΚΓ, βασικού εργαστηριακού ελέγχου (TSH, ηλεκτρολύτες, τροπονίνη) και υπερηχοκαρδιογραφήματος πριν την οριστικοποίηση της αγωγής.",
    diseaseProgression:
      "Με άμεσο έλεγχο καρδιακής συχνότητας (β-αποκλειστής), ρύθμιση της αρτηριακής υπέρτασης και κατάλληλη αντιπηκτική προστασία (DOAC εφόσον CHA2DS2-VA ≥ 2), η πρόγνωση του ασθενούς είναι εξαιρετική.",
    professionalCritique:
      "Καλή δομή σκέψης. Μόλις ενεργοποιήσετε το GEMINI_API_KEY στο .env.local, η μηχανή εξεταστή θα παρέχει βαθιά εξατομικευμένη κριτική σε κάθε ειδικότητα και δυσκολία.",
  };
}
