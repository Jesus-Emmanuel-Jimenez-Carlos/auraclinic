/* AuraClinic Clinical Dosage & Prescription Builder Module */

import { Database, todayLocal } from './db.js';
import { EHR } from './ehr.js';

// Age in full years from a date of birth, using the local date.
function ageFromDob(dobStr) {
  if (!dobStr) return null;
  const birth = new Date(dobStr);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function round1(x) {
  return Math.round(x * 10) / 10;
}

function round2(x) {
  return Math.round(x * 100) / 100;
}

/**
 * Calculates a patient's recommended dosage based on weight, reading every
 * value from the drug catalog (the single source of truth). Doses are capped
 * at the catalog maximums and the cap is reported.
 * @param {number} weightKg
 * @param {string} drugId
 * @param {number|null} ageYears - patient age in years, when known
 * @returns {Object} Result metrics
 */
export function calculateWeightDosage(weightKg, drugId, ageYears = null) {
  const parsedWeight = parseFloat(weightKg);
  if (Number.isNaN(parsedWeight) || parsedWeight < 0.5 || parsedWeight > 300) {
    return { success: false, error: 'Valid body weight (0.5–300 kg) is required for clinical calculations.' };
  }

  const drug = Database.getDrug(drugId);
  if (!drug) {
    return { success: false, error: 'Medication not found in catalog.' };
  }

  // No weight-based formula (e.g. Metformin, Atorvastatin): adult schedule
  // only. Never give an adult dose to a minor.
  if (drug.weightFactorMgKg === null || drug.weightFactorMgKg === undefined) {
    if (ageYears !== null && ageYears < 18) {
      return { success: false, error: 'This medication has no defined pediatric dose; the prescriber sets the dose.' };
    }
    return {
      success: true,
      mgPerDay: 'Standard adult schedule',
      mgPerDose: drug.adultDosage,
      frequency: 'As written',
      formula: 'Standard adult dosage',
      text: drug.adultDosage,
      capped: false
    };
  }

  // The catalog factor is per-day for drugs marked weightFactorPerDay
  // (e.g. Amoxicillin 25mg/kg/day, split into doses) and per-dose otherwise
  // (e.g. Ibuprofen 10mg/kg per dose).
  const rawPerDay = drug.weightFactorPerDay
    ? parsedWeight * drug.weightFactorMgKg
    : parsedWeight * drug.weightFactorMgKg * drug.dosesPerDay;
  const rawPerDose = rawPerDay / drug.dosesPerDay;
  const mgPerDose = Math.min(round1(rawPerDose), drug.maxSingleMg);
  const mgPerDay = Math.min(round1(mgPerDose * drug.dosesPerDay), drug.maxDailyMg);
  const capped = rawPerDose > drug.maxSingleMg || rawPerDay > drug.maxDailyMg;
  const capNotice = capped
    ? `The calculated dose exceeds the catalog maximum and was adjusted to ${mgPerDose} mg per dose (${mgPerDay} mg/day).`
    : null;

  if (drugId === 'rx-001') { // Amoxicillin (25mg/kg/day, TID)
    return {
      success: true,
      mgPerDay,
      mgPerDose,
      rawMgPerDose: round1(rawPerDose),
      frequency: 'TID (3 times daily)',
      formula: '25mg/kg/day split into 3 doses',
      text: `${mgPerDose}mg taken 3 times daily (Total: ${mgPerDay.toFixed(1)}mg/day)`,
      capped,
      capNotice
    };
  }

  if (drugId === 'rx-002') { // Ibuprofen (10mg/kg every 6 hours)
    return {
      success: true,
      mgPerDay,
      mgPerDose,
      rawMgPerDose: round1(rawPerDose),
      frequency: 'Every 6 hours as needed',
      formula: '10mg/kg per dose, max 4 doses/day',
      text: `${mgPerDose}mg every 6 hours as needed for fever/pain (Max: ${mgPerDay}mg/day)`,
      capped,
      capNotice
    };
  }

  if (drugId === 'rx-003') { // Lisinopril (0.07mg/kg daily)
    const mgPerDay2 = Math.min(round2(parsedWeight * drug.weightFactorMgKg), drug.maxDailyMg);
    const capped3 = rawPerDose > drug.maxSingleMg || rawPerDay > drug.maxDailyMg;
    return {
      success: true,
      mgPerDay: mgPerDay2,
      mgPerDose: mgPerDay2,
      rawMgPerDose: round2(rawPerDose),
      frequency: 'QD (Once daily)',
      formula: '0.07mg/kg once daily',
      text: `${mgPerDay2}mg taken once daily`,
      capped: capped3,
      capNotice: capped3 ? `The calculated dose exceeds the catalog maximum and was adjusted to ${mgPerDay2} mg per day.` : null
    };
  }

  // Generic weight-based drug from the catalog.
  return {
    success: true,
    mgPerDay,
    mgPerDose,
    rawMgPerDose: round1(rawPerDose),
    frequency: `${drug.dosesPerDay} time(s) daily`,
    formula: `${drug.weightFactorMgKg}mg/kg`,
    text: `${mgPerDose}mg per dose`,
    capped,
    capNotice
  };
}

export const Prescriptions = {
  /**
   * Generates a printable prescription and runs safety checks.
   * An allergy conflict is a hard block: the prescription is NOT saved
   * unless the prescriber explicitly overrides it with their name and a
   * recorded reason.
   * @param {Object} rxData - { patientId, patientName, doctorName, drugId, weightKg, duration, notes, overrideConfirmed, overrideBy, overrideReason }
   * @returns {Object} - { success, prescription, warnings[], blocked, error }
   */
  async issuePrescription(rxData) {
    const drug = Database.getDrug(rxData.drugId);
    if (!drug) {
      return { success: false, error: 'Invalid drug selected.' };
    }

    const patient = Database.getPatient(rxData.patientId);

    // Safety check 1: allergy conflict is a hard block.
    const allergyAudit = EHR.evaluateAllergies(rxData.patientId, rxData.drugId);
    const warnings = [...(allergyAudit.generalWarnings || [])];

    if (allergyAudit.hasConflict && rxData.overrideConfirmed !== true) {
      return { success: false, blocked: true, warnings: allergyAudit.matches };
    }
    if (allergyAudit.hasConflict) {
      if (!rxData.overrideBy || !String(rxData.overrideBy).trim() ||
          !rxData.overrideReason || !String(rxData.overrideReason).trim()) {
        return { success: false, blocked: true, warnings: allergyAudit.matches, error: 'An allergy override requires the prescriber name and a recorded reason.' };
      }
    }

    // Safety check 2: dosage computation.
    let computedText = drug.adultDosage;
    let calculatedVal = drug.adultDosage;

    if (rxData.weightKg) {
      const ageYears = patient ? ageFromDob(patient.dob) : null;
      const calculation = calculateWeightDosage(rxData.weightKg, rxData.drugId, ageYears);
      if (!calculation.success) {
        return { success: false, error: calculation.error };
      }
      computedText = calculation.text;
      if (typeof calculation.mgPerDose === 'number') {
        calculatedVal = `${calculation.mgPerDose}mg`;
        if (calculation.capped && calculation.rawMgPerDose !== undefined) {
          calculatedVal += ` (capped from ${calculation.rawMgPerDose}mg)`;
        }
      } else {
        calculatedVal = calculation.mgPerDose;
      }
      if (calculation.capNotice) warnings.push(calculation.capNotice);
    }

    const prescription = {
      patientId: rxData.patientId,
      patientName: rxData.patientName,
      doctorName: rxData.doctorName || 'Dr. Evelyn Carter',
      date: todayLocal(),
      drugId: rxData.drugId,
      drugName: drug.name,
      dosage: computedText,
      duration: rxData.duration || '7 days',
      weightKg: rxData.weightKg || null,
      calculatedDosage: calculatedVal,
      notes: rxData.notes || 'Take as directed.'
    };

    if (allergyAudit.hasConflict) {
      prescription.overridden = true;
      prescription.overriddenBy = rxData.overrideBy;
      prescription.overrideReason = rxData.overrideReason;
      prescription.overriddenAt = todayLocal();
    }

    const saved = await Database.addPrescription(prescription);

    return {
      success: true,
      prescription: saved,
      warnings
    };
  }
};
