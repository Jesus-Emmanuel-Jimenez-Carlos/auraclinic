/* AuraClinic EHR (Electronic Health Records) Core Module */

import { Database } from './db.js';

// Calculate Body Mass Index (BMI) & categorize
export function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm || heightCm <= 0) return { bmi: 0, category: 'N/A' };
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const roundedBmi = Math.round(bmi * 10) / 10;

  let category = 'Normal';
  if (roundedBmi < 18.5) category = 'Underweight';
  else if (roundedBmi >= 25 && roundedBmi < 30) category = 'Overweight';
  else if (roundedBmi >= 30) category = 'Obese';

  return { bmi: roundedBmi, category };
}

export const EHR = {
  /**
   * Evaluates if a drug has any allergy conflicts for a patient
   * @param {string} patientId 
   * @param {string} drugId 
   * @returns {Object} { hasConflict: boolean, matches: string[] }
   */
  evaluateAllergies(patientId, drugId) {
    const patient = Database.getPatient(patientId);
    const drug = Database.getDrug(drugId);

    if (!patient || !drug) {
      return { hasConflict: false, matches: [] };
    }

    const patientAllergies = patient.allergies || [];
    const drugContraindications = drug.contraindications || [];

    // Check if any patient allergy matches contraindications of the drug, 
    // or if the drug name itself matches the allergy string (e.g., "Penicillin Allergy" vs "Amoxicillin" matching "Penicillin")
    const matches = [];

    for (const allergy of patientAllergies) {
      const allergyLower = allergy.toLowerCase();
      
      // Direct contraindication match
      for (const contra of drugContraindications) {
        if (contra.toLowerCase().includes(allergyLower) || allergyLower.includes(contra.toLowerCase())) {
          matches.push(`Patient Allergy "${allergy}" conflicts with Drug Contraindication "${contra}"`);
        }
      }

      // Check drug family overlap (e.g., patient allergic to Penicillin, drug is Amoxicillin)
      if (allergyLower.includes('penicillin') && drug.name.toLowerCase() === 'amoxicillin') {
        matches.push(`Patient has Penicillin Allergy. Amoxicillin is a Beta-Lactam antibiotic and contraindicated.`);
      }
      
      if (allergyLower.includes('aspirin') && drug.name.toLowerCase() === 'ibuprofen') {
        matches.push(`Patient has Aspirin Allergy. Ibuprofen is an NSAID which may cross-react.`);
      }
    }

    return {
      hasConflict: matches.length > 0,
      matches
    };
  },

  /**
   * Appends a diagnostics clinical entry to patient file
   * @param {string} patientId 
   * @param {Object} clinicalEntry - { diagnostic, treatment, notes }
   * @returns {Object|null} - Updated patient record
   */
  addClinicalHistory(patientId, clinicalEntry) {
    const patient = Database.getPatient(patientId);
    if (!patient) return null;

    const entry = {
      date: new Date().toISOString().split('T')[0],
      diagnostic: clinicalEntry.diagnostic,
      treatment: clinicalEntry.treatment,
      notes: clinicalEntry.notes || ''
    };

    const updatedHistory = [...(patient.history || []), entry];
    return Database.updatePatient(patientId, { history: updatedHistory });
  }
};
