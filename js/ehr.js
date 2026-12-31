/* AuraClinic EHR (Electronic Health Records) Core Module */

import { Database, todayLocal } from './db.js';

// Calculate Body Mass Index (BMI) & categorize. Classifies on the exact BMI
// value and rounds only for display.
export function calculateBMI(weightKg, heightCm) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return { bmi: 0, category: 'N/A' };
  }
  const heightM = h / 100;
  const bmi = w / (heightM * heightM);
  const roundedBmi = Math.round(bmi * 10) / 10;

  let category = 'Normal';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi >= 25 && bmi < 30) category = 'Overweight';
  else if (bmi >= 30) category = 'Obese';

  return { bmi: roundedBmi, category };
}

// Allergy codes are normalized (lowercase, no "allergy" word, no extra
// spaces). Family map: codes that cross-react with each other.
const ALLERGY_FAMILIES = {
  penicillin: ['beta-lactam'],
  'beta-lactam': ['penicillin'],
  aspirin: ['nsaid'],
  nsaid: ['aspirin']
};

function normalizeAllergyCode(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/allergy/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function expandCode(code) {
  const out = new Set([code]);
  for (const rel of ALLERGY_FAMILIES[code] || []) out.add(rel);
  return out;
}

// Message for a matched conflict. One message per conflict, deduplicated.
function conflictMessage(allergy, drugName, code) {
  if (code === 'penicillin' && drugName.toLowerCase() === 'amoxicillin') {
    return 'Patient has Penicillin Allergy. Amoxicillin is a Beta-Lactam antibiotic and contraindicated.';
  }
  if (code === 'aspirin' && drugName.toLowerCase() === 'ibuprofen') {
    return 'Patient has Aspirin Allergy. Ibuprofen is an NSAID which may cross-react.';
  }
  return `Patient allergy "${allergy}" conflicts with ${drugName} (code: ${code}).`;
}

export const EHR = {
  /**
   * Evaluates if a drug has any allergy conflicts for a patient.
   * Matches by normalized allergy codes (not substrings). General
   * contraindications (e.g. pregnancy) are reported as non-blocking
   * warnings, not as allergies.
   * @param {string} patientId
   * @param {string} drugId
   * @returns {Object} { hasConflict: boolean, matches: string[], generalWarnings: string[] }
   */
  evaluateAllergies(patientId, drugId) {
    const patient = Database.getPatient(patientId);
    const drug = Database.getDrug(drugId);

    if (!patient || !drug) {
      return { hasConflict: false, matches: [], generalWarnings: [] };
    }

    const patientAllergies = patient.allergies || [];
    const drugCodes = drug.allergyCodes || [];
    const matches = new Set();

    for (const allergy of patientAllergies) {
      const code = normalizeAllergyCode(allergy);
      if (!code) continue;
      const expanded = expandCode(code);
      for (const drugCode of drugCodes) {
        if (expanded.has(drugCode) || expandCode(drugCode).has(code)) {
          matches.add(conflictMessage(allergy, drug.name, code));
        }
      }
    }

    const generalWarnings = (drug.generalContraindications || []).map(
      (c) => `General contraindication for ${drug.name}: ${c} — review before prescribing.`
    );

    return {
      hasConflict: matches.size > 0,
      matches: [...matches],
      generalWarnings
    };
  },

  /**
   * Appends a diagnostics clinical entry to patient file
   * @param {string} patientId
   * @param {Object} clinicalEntry - { diagnostic, treatment, notes }
   * @returns {Object|null} - Updated patient record
   */
  async addClinicalHistory(patientId, clinicalEntry) {
    const patient = Database.getPatient(patientId);
    if (!patient) return null;

    const entry = {
      date: todayLocal(),
      diagnostic: clinicalEntry.diagnostic,
      treatment: clinicalEntry.treatment,
      notes: clinicalEntry.notes || ''
    };

    const updatedHistory = [...(patient.history || []), entry];
    return Database.updatePatient(patientId, { history: updatedHistory });
  }
};
