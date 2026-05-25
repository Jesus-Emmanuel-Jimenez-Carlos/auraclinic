/* AuraClinic Clinical Dosage & Prescription Builder Module */

import { Database } from './db.js';
import { EHR } from './ehr.js';

/**
 * Calculates a patient's recommended dosage based on weight
 * @param {number} weightKg 
 * @param {string} drugId 
 * @returns {Object} Result metrics
 */
export function calculateWeightDosage(weightKg, drugId) {
  const parsedWeight = parseFloat(weightKg);
  if (isNaN(parsedWeight) || parsedWeight <= 0) {
    return { success: false, error: 'Valid body weight (kg) is required for clinical calculations.' };
  }

  const drug = Database.getDrug(drugId);
  if (!drug) {
    return { success: false, error: 'Medication not found in catalog.' };
  }

  // Clinical calculation logic based on drug guidelines
  if (drugId === 'rx-001') { // Amoxicillin (25mg/kg/day, TID)
    const mgPerDay = parsedWeight * 25;
    const mgPerDose = Math.round((mgPerDay / 3) * 10) / 10;
    return {
      success: true,
      mgPerDay: Math.round(mgPerDay * 10) / 10,
      mgPerDose,
      frequency: 'TID (3 times daily)',
      formula: '25mg/kg/day split into 3 doses',
      text: `${mgPerDose}mg taken 3 times daily (Total: ${Math.round(mgPerDay)}mg/day)`
    };
  } 
  
  if (drugId === 'rx-002') { // Ibuprofen (10mg/kg every 6 hours)
    const mgPerDose = Math.round((parsedWeight * 10) * 10) / 10;
    return {
      success: true,
      mgPerDay: Math.round((mgPerDose * 4) * 10) / 10,
      mgPerDose,
      frequency: 'Every 6 hours as needed',
      formula: '10mg/kg per dose, max 4 doses/day',
      text: `${mgPerDose}mg every 6 hours as needed for fever/pain (Max: ${Math.round(mgPerDose * 4)}mg/day)`
    };
  }

  if (drugId === 'rx-003') { // Lisinopril (0.08mg/kg daily)
    const mgPerDay = Math.round((parsedWeight * 0.08) * 100) / 100;
    return {
      success: true,
      mgPerDay,
      mgPerDose: mgPerDay,
      frequency: 'QD (Once daily)',
      formula: '0.08mg/kg once daily',
      text: `${mgPerDay}mg taken once daily`
    };
  }

  // Fallback for non-weight-calculated medications (standard adult dose)
  return {
    success: true,
    mgPerDay: 'Standard adult schedule',
    mgPerDose: drug.adultDosage,
    frequency: 'As written',
    formula: 'Standard adult dosage',
    text: drug.adultDosage
  };
}

export const Prescriptions = {
  /**
   * Generates a printable prescription and runs safety audits
   * @param {Object} rxData - { patientId, patientName, doctorName, drugId, weightKg }
   * @returns {Object} - { success, prescription, warnings[], error }
   */
  issuePrescription(rxData) {
    const drug = Database.getDrug(rxData.drugId);
    if (!drug) {
      return { success: false, error: 'Invalid drug selected.' };
    }

    // Safety Audit 1: Allergy checks
    const allergyAudit = EHR.evaluateAllergies(rxData.patientId, rxData.drugId);
    const warnings = allergyAudit.hasConflict ? allergyAudit.matches : [];

    // Safety Audit 2: Dosage computation
    let computedText = drug.adultDosage;
    let calculatedVal = drug.adultDosage;
    
    if (rxData.weightKg) {
      const calculation = calculateWeightDosage(rxData.weightKg, rxData.drugId);
      if (calculation.success) {
        computedText = calculation.text;
        calculatedVal = `${calculation.mgPerDose}mg`;
      }
    }

    const prescription = {
      patientId: rxData.patientId,
      patientName: rxData.patientName,
      doctorName: rxData.doctorName || 'Dr. Evelyn Carter',
      date: new Date().toISOString().split('T')[0],
      drugId: rxData.drugId,
      drugName: drug.name,
      dosage: computedText,
      duration: rxData.duration || '7 days',
      weightKg: rxData.weightKg || null,
      calculatedDosage: calculatedVal,
      notes: rxData.notes || 'Take as directed.'
    };

    // Save if no hard blocker (warnings can coexist as alerts)
    const saved = Database.addPrescription(prescription);

    return {
      success: true,
      prescription: saved,
      warnings
    };
  }
};
