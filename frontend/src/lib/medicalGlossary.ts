export interface MedicalTermEntry {
  term: string
  aliases: string[]
  plainLanguage: string
}

export const MEDICAL_GLOSSARY: MedicalTermEntry[] = [
  {
    term: 'Hypertension',
    aliases: ['hypertension', 'elevated bp', 'high blood pressure'],
    plainLanguage:
      'Persistently elevated blood pressure in the arteries, managed through lifestyle changes and/or medication.',
  },
  {
    term: 'Hypotension',
    aliases: ['hypotension', 'low blood pressure'],
    plainLanguage: 'Abnormally low blood pressure that can cause dizziness or fainting.',
  },
  {
    term: 'Tachycardia',
    aliases: ['tachycardia', 'elevated heart rate'],
    plainLanguage: 'A resting heart rate faster than normal (typically above 100 beats per minute).',
  },
  {
    term: 'Bradycardia',
    aliases: ['bradycardia', 'slow heart rate'],
    plainLanguage: 'A slower than normal resting heart rate (typically below 60 beats per minute).',
  },
  {
    term: 'HbA1c',
    aliases: ['hba1c', 'a1c', 'glycated hemoglobin'],
    plainLanguage:
      'A blood test measuring average blood sugar levels over the past 2 to 3 months.',
  },
  {
    term: 'CBC (Complete Blood Count)',
    aliases: ['cbc', 'complete blood count', 'hemogram'],
    plainLanguage:
      'A routine blood panel measuring red blood cells, white blood cells, hemoglobin, and platelets.',
  },
  {
    term: 'Lipid Panel',
    aliases: ['lipid panel', 'cholesterol', 'ldl', 'hdl', 'triglycerides'],
    plainLanguage:
      'Blood measurements of LDL ("bad") cholesterol, HDL ("good") cholesterol, and triglycerides.',
  },
  {
    term: 'ECG / EKG',
    aliases: ['ecg', 'ekg', 'electrocardiogram'],
    plainLanguage:
      'A quick, non-invasive recording of the electrical signals of the heart.',
  },
  {
    term: 'Pyrexia',
    aliases: ['pyrexia', 'febrile', 'fever'],
    plainLanguage: 'An elevated body temperature above the normal baseline (fever).',
  },
  {
    term: 'Dyspnea',
    aliases: ['dyspnea', 'shortness of breath'],
    plainLanguage: 'Labored or uncomfortable breathing (shortness of breath).',
  },
  {
    term: 'Edema',
    aliases: ['edema', 'swelling'],
    plainLanguage: 'Fluid accumulation in body tissues causing noticeable swelling.',
  },
  {
    term: 'Analgesic',
    aliases: ['analgesic', 'pain reliever'],
    plainLanguage: 'A medication used to reduce or relieve pain.',
  },
  {
    term: 'Antipyretic',
    aliases: ['antipyretic'],
    plainLanguage: 'A medication that lowers fever.',
  },
  {
    term: 'Antibiotic / Amoxicillin',
    aliases: ['antibiotic', 'amoxicillin', 'azithromycin', 'ciprofloxacin'],
    plainLanguage:
      'Medication that treats bacterial infections. Complete the full prescribed duration.',
  },
  {
    term: 'Antihypertensive',
    aliases: ['antihypertensive', 'amlodipine', 'lisinopril', 'losartan'],
    plainLanguage: 'Medication prescribed to keep blood pressure within a safe target range.',
  },
]

export function explainMedicalText(text: string): MedicalTermEntry[] {
  const lower = text.toLowerCase()
  return MEDICAL_GLOSSARY.filter((entry) =>
    entry.aliases.some((alias) => lower.includes(alias))
  )
}

export interface HospitalFaqItem {
  id: string
  question: string
  answer: string
  category: 'Appointments' | 'Records' | 'Billing' | 'Access'
}

export const HOSPITAL_FAQS: HospitalFaqItem[] = [
  {
    id: 'slot-duration',
    category: 'Appointments',
    question: 'How long is a standard consultation appointment?',
    answer:
      'Every scheduled appointment reserves a 30-minute consultation window. The scheduling engine blocks overlapping bookings for both the doctor and the patient.',
  },
  {
    id: 'cancel-policy',
    category: 'Appointments',
    question: 'Who can cancel or complete an appointment?',
    answer:
      'Patients can cancel their own scheduled visits. Doctors can mark their scheduled visits as completed. Receptionists and administrators can complete or cancel scheduled appointments.',
  },
  {
    id: 'record-access',
    category: 'Records',
    question: 'Who is allowed to view or edit medical records and prescriptions?',
    answer:
      'Patients can read only their own records and prescriptions. Doctors can create, update, and view clinical records they authored. Administrators have oversight access; receptionists cannot view clinical notes.',
  },
  {
    id: 'record-link',
    category: 'Records',
    question: 'When can a medical record be linked to an appointment?',
    answer:
      'Medical records and prescriptions can only be linked to appointments that are marked Completed and belong to the same patient and physician.',
  },
  {
    id: 'billing-basis',
    category: 'Billing',
    question: 'How are consultation fees calculated on invoices?',
    answer:
      'Consultation charges come directly from each doctor’s registered consultation fee in the Doctors directory. Cancelled appointments are excluded from billable totals.',
  },
  {
    id: 'staff-onboarding',
    category: 'Access',
    question: 'How are doctor and staff accounts created?',
    answer:
      'Self-registration creates Patient accounts only. Administrators provision Doctor, Receptionist, and Admin accounts in Staff & Access, and then link Doctor or Patient clinical profiles.',
  },
]
