// AuraClinic QA Test Suite (browser)
// Tests the real JS modules (no reimplementation) against an isolated
// database key (auraclinic_db_test). The real database keys are never
// touched by the suite.
import { Database, __setDbKey, todayLocal } from '../js/db.js';
import { Scheduler, timeToMinutes, isOverlapping } from '../js/scheduler.js';
import { EHR, calculateBMI } from '../js/ehr.js';
import { Billing, calculateInvoiceTotals } from '../js/billing.js';
import { Prescriptions, calculateWeightDosage } from '../js/prescriptions.js';

const TEST_PASSWORD = 'test-password-123';
const TEST_KEY = 'auraclinic_db_test';

// Fresh isolated test database before every test.
async function freshDb() {
  localStorage.removeItem(TEST_KEY);
  __setDbKey(TEST_KEY);
  await Database.init(TEST_PASSWORD);
}

export class TestReporter {
  constructor() {
    this.tests = [];
    this.passedCount = 0;
    this.failedCount = 0;
    this.startTime = null;
    this.endTime = null;
  }

  add(name, group, testFn) {
    this.tests.push({ name, group, testFn });
  }

  async run(onCompleteStep) {
    this.startTime = performance.now();
    for (const test of this.tests) {
      try {
        await freshDb();
        await test.testFn();
        this.passedCount++;
        if (onCompleteStep) {
          onCompleteStep({ name: test.name, group: test.group, success: true });
        }
      } catch (error) {
        this.failedCount++;
        if (onCompleteStep) {
          onCompleteStep({ name: test.name, group: test.group, success: false, error: error.message });
        }
        console.error(`FAIL: [${test.group}] ${test.name}`, error);
      }
    }
    this.endTime = performance.now();
    return {
      passed: this.passedCount,
      failed: this.failedCount,
      total: this.tests.length,
      duration: Math.round(this.endTime - this.startTime) / 1000,
    };
  }
}

function buildSuite(reporter) {
  // Clinical formulas (BMI, dosage)
  reporter.add('BMI: Categories', 'Clinical', () => {
    if (calculateBMI(50, 180).bmi !== 15.4) throw new Error('BMI 15.4 expected for 50kg/180cm');
    if (calculateBMI(70, 175).category !== 'Normal') throw new Error('Expected Normal BMI');
    if (calculateBMI(80, 170).bmi !== 27.7) throw new Error('BMI 27.7 expected for 80kg/170cm');
    if (calculateBMI(100, 170).category !== 'Obese') throw new Error('Expected Obese category');
  });

  reporter.add('BMI: Negative weight is N/A; exact 24.96 is Normal', 'Clinical', () => {
    const r1 = calculateBMI(-50, 175);
    if (r1.bmi !== 0 || r1.category !== 'N/A') throw new Error('Negative weight should be N/A');
    // 72.13 kg / 170 cm = 24.96 exact (rounds to 25.0 for display) -> Normal.
    const r2 = calculateBMI(72.13, 170);
    if (r2.bmi !== 25.0) throw new Error('Expected rounded BMI 25.0');
    if (r2.category !== 'Normal') throw new Error('Exact BMI 24.96 must be Normal');
  });

  reporter.add('Dosage: Amoxicillin 20 kg = 166.7 mg per dose (500.1 mg/day)', 'Clinical', () => {
    const r = calculateWeightDosage(20, 'rx-001');
    if (r.success !== true || r.mgPerDose !== 166.7 || r.mgPerDay !== 500.1) {
      throw new Error(`Expected 166.7/500.1, got ${r.mgPerDose}/${r.mgPerDay}`);
    }
    if (!r.text.includes('500.1')) throw new Error('Expected 500.1 in text');
  });

  reporter.add('Dosage: Amoxicillin 100 kg capped at 500/1500', 'Clinical', () => {
    const r = calculateWeightDosage(100, 'rx-001');
    if (r.mgPerDose !== 500 || r.mgPerDay !== 1500 || r.capped !== true) {
      throw new Error('Expected capped 500/1500');
    }
  });

  reporter.add('Dosage: Ibuprofen 15 kg = 150 mg per dose (600 mg/day)', 'Clinical', () => {
    const r = calculateWeightDosage(15, 'rx-002');
    if (r.success !== true || r.mgPerDose !== 150 || r.mgPerDay !== 600) {
      throw new Error(`Expected 150/600, got ${r.mgPerDose}/${r.mgPerDay}`);
    }
  });

  reporter.add('Dosage: Ibuprofen 95 kg capped at 800/3200', 'Clinical', () => {
    const r = calculateWeightDosage(95, 'rx-002');
    if (r.mgPerDose !== 800 || r.mgPerDay !== 3200 || r.capped !== true) {
      throw new Error('Expected capped 800/3200');
    }
  });

  reporter.add('Dosage: Lisinopril 50 kg uses catalog 0.07 mg/kg', 'Clinical', () => {
    const r = calculateWeightDosage(50, 'rx-003');
    if (r.mgPerDose !== 3.5 || r.formula !== '0.07mg/kg once daily') {
      throw new Error(`Expected 3.5 mg, got ${r.mgPerDose}`);
    }
  });

  reporter.add('Dosage: Invalid weight values are rejected', 'Clinical', () => {
    if (calculateWeightDosage(-12, 'rx-001').success !== false) throw new Error('Negative weight must fail');
    if (calculateWeightDosage(350, 'rx-001').success !== false) throw new Error('350 kg must fail');
    if (calculateWeightDosage(0, 'rx-001').success !== false) throw new Error('0 kg must fail');
  });

  reporter.add('Dosage: Adult fallback (Atorvastatin)', 'Clinical', () => {
    const r = calculateWeightDosage(75, 'rx-005');
    if (r.success !== true || r.mgPerDose !== '20mg once daily') {
      throw new Error('Expected adult schedule for Atorvastatin');
    }
  });

  reporter.add('Dosage: Metformin/Atorvastatin have no pediatric dose for minors', 'Clinical', async () => {
    if (calculateWeightDosage(30, 'rx-004', 10).success !== false) throw new Error('Metformin for a minor must fail');
    if (calculateWeightDosage(40, 'rx-005', 16).success !== false) throw new Error('Atorvastatin for a minor must fail');
    if (calculateWeightDosage(70, 'rx-004', 30).success !== true) throw new Error('Metformin for an adult must succeed');
    const minor = await Database.addPatient({ name: 'Menor Prueba', dob: '2015-06-01', gender: 'Female', email: 'menor@example-clinic.local', phone: '555-0100', allergies: [], bloodType: 'O-Positive', history: [] });
    const res = await Prescriptions.issuePrescription({
      patientId: minor.id, patientName: minor.name, drugId: 'rx-004', weightKg: 30, duration: '7 days',
    });
    if (res.success !== false) throw new Error('Prescribing Metformin to a minor must fail');
  });

  // Allergies
  reporter.add('Allergy: Conflict hard-blocks the prescription (nothing saved)', 'Allergies', async () => {
    const before = Database.getPrescriptions().length;
    const res = await Prescriptions.issuePrescription({
      patientId: 'pat-1', patientName: 'María López',
      drugId: 'rx-001', weightKg: 60, duration: '7 days',
    });
    if (res.success !== false || res.blocked !== true) throw new Error('Allergy conflict must block');
    if (Database.getPrescriptions().length !== before) throw new Error('Blocked prescription must not be saved');
  });

  reporter.add('Allergy: Conflict with recorded override is saved', 'Allergies', async () => {
    const res = await Prescriptions.issuePrescription({
      patientId: 'pat-1', patientName: 'María López',
      drugId: 'rx-001', weightKg: 60, duration: '7 days',
      overrideConfirmed: true, overrideBy: 'Dr. Evelyn Carter',
      overrideReason: 'No alternative available; patient monitored.',
    });
    if (res.success !== true) throw new Error('Override should succeed');
    if (res.prescription.overridden !== true) throw new Error('Override must be recorded');
    if (res.prescription.overriddenBy !== 'Dr. Evelyn Carter') throw new Error('Override prescriber must be recorded');
  });

  reporter.add('Allergy: Evaluation returns a single deduplicated message', 'Allergies', () => {
    const a = EHR.evaluateAllergies('pat-1', 'rx-001');
    if (a.hasConflict !== true) throw new Error('Expected conflict');
    if (new Set(a.matches).size !== a.matches.length) throw new Error('Matches must be deduplicated');
    if (!a.matches[0].includes('Penicillin Allergy')) throw new Error('Expected penicillin message');
  });

  reporter.add('Allergy: Clear for a patient without allergies', 'Allergies', () => {
    const a = EHR.evaluateAllergies('pat-3', 'rx-001');
    if (a.hasConflict !== false) throw new Error('Expected no conflict');
  });

  // Database: isolation, corruption, encryption, integrity
  reporter.add('Database: Suite never touches the real database keys', 'Database', async () => {
    // Add a probe patient to the test database, then verify it never
    // appears in the real keys (if they exist).
    await Database.addPatient({ name: 'IsolationProbe', dob: '2000-01-01' });
    for (const key of ['auraclinic_db_v1', 'auraclinic_db_v2']) {
      const blob = localStorage.getItem(key);
      if (blob && blob.includes('IsolationProbe')) {
        throw new Error(`Test data leaked into ${key}`);
      }
    }
    if (localStorage.getItem('auraclinic_db_test') === null) {
      throw new Error('Test key must exist after the suite runs');
    }
  });

  reporter.add('Database: Corrupt stored data recovers with a load error flag', 'Database', async () => {
    localStorage.setItem(TEST_KEY, '{not valid json');
    await Database.init(TEST_PASSWORD);
    if (Database.lastLoadError !== 'corrupt') throw new Error('Expected corrupt load error');
    if (Database.getPatients().length !== 3) throw new Error('Expected seed patients after recovery');
  });

  reporter.add('Database: Generated IDs are unique', 'Database', async () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      const p = await Database.addPatient({ name: `T${i}`, dob: '2000-01-01' });
      ids.add(p.id);
    }
    if (ids.size !== 100) throw new Error('IDs must be unique');
  });

  reporter.add('Database: Encryption round-trip (wrong password fails)', 'Database', async () => {
    await Database.addPatient({ name: 'Prueba Cifrado', dob: '1990-01-01' });
    let threw = false;
    try { await Database.init('wrong-password'); } catch { threw = true; }
    if (!threw) throw new Error('Wrong password must fail');
    await Database.init(TEST_PASSWORD);
    if (Database.getPatient('pat-1').name !== 'María López') {
      throw new Error('Same password must reopen the data');
    }
  });

  reporter.add('Database: Export has no URLs or keys; invalid imports rejected', 'Database', async () => {
    const blob = Database.exportBackup();
    if (blob.includes('http') || blob.includes('kvdb') || blob.includes('4y9pAghXJ8FexzR8qWp8fM')) {
      throw new Error('Backup must not contain URLs or keys');
    }
    let rejected = false;
    try { await Database.importBackup('{"v":2,"salt":"x"}', TEST_PASSWORD); } catch { rejected = true; }
    if (!rejected) throw new Error('Invalid backup schema must be rejected');
    rejected = false;
    try { await Database.importBackup(blob, 'wrong-password'); } catch { rejected = true; }
    if (!rejected) throw new Error('Backup with wrong password must be rejected');
    const data = await Database.importBackup(blob, TEST_PASSWORD);
    if (data.patients.length !== 3) throw new Error('Import must restore 3 patients');
  });

  reporter.add('Database: Seed prescription uses the capped dose', 'Database', () => {
    const rx = Database.getPrescriptions().find((r) => r.id === 'pres-1');
    if (!rx || rx.patientName !== 'Carlos Hernández') throw new Error('Seed prescription patient mismatch');
    if (rx.dosage !== '800mg every 6 hours (capped: max 3200mg/day)') throw new Error('Seed dosage mismatch');
    if (rx.calculatedDosage !== '800mg (capped from 950mg)') throw new Error('Seed calculated dosage mismatch');
  });

  reporter.add('Database: todayLocal matches the local date', 'Database', () => {
    const d = new Date();
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (todayLocal() !== expected) throw new Error('todayLocal mismatch');
  });

  // Scheduler
  reporter.add('Scheduler: time string to minutes', 'Scheduler', () => {
    if (timeToMinutes('00:00') !== 0) throw new Error('Expected 0');
    if (timeToMinutes('09:30') !== 570) throw new Error('Expected 570');
    if (timeToMinutes('23:59') !== 1439) throw new Error('Expected 1439');
  });

  reporter.add('Scheduler: overlapping intervals detection', 'Scheduler', () => {
    if (isOverlapping(540, 30, 555, 30) !== true) throw new Error('Expected overlap');
    if (isOverlapping(540, 30, 570, 30) !== false) throw new Error('Adjacent must not overlap');
    if (isOverlapping(540, 30, 600, 30) !== false) throw new Error('Expected no overlap');
  });

  reporter.add('Scheduler: Validation (duration 0, past date, out of hours)', 'Scheduler', () => {
    const base = { patientId: 'pat-1', doctorId: 'doc-1', date: '2099-01-01', time: '09:00', duration: 30 };
    if (Scheduler.checkConflict({ ...base, duration: 0 }).error === undefined) throw new Error('Duration 0 must fail');
    if (Scheduler.checkConflict({ ...base, date: '2020-01-01' }).error === undefined) throw new Error('Past date must fail');
    if (Scheduler.checkConflict({ ...base, time: '22:00' }).error === undefined) throw new Error('Out-of-hours must fail');
    if (Scheduler.checkConflict(base) !== null) throw new Error('Valid slot must be clear');
  });

  reporter.add('Scheduler: Blocks booking overlapping slots (same provider)', 'Scheduler', async () => {
    const first = await Scheduler.bookAppointment({
      patientId: 'pat-1', patientName: 'María López', doctorId: 'doc-1',
      doctorName: 'Dr. Evelyn Carter', date: '2099-06-01', time: '09:00', duration: 30, reason: 'Check-up',
    });
    if (first.success !== true) throw new Error('First booking should succeed');
    const res = await Scheduler.bookAppointment({
      patientId: 'pat-2', patientName: 'Carlos Hernández', doctorId: 'doc-1',
      doctorName: 'Dr. Evelyn Carter', date: '2099-06-01', time: '09:15', duration: 30, reason: 'Urgent consult',
    });
    if (res.success !== false) throw new Error('Overlapping booking should fail');
    if (!res.error.includes('Schedule Conflict')) throw new Error('Expected Schedule Conflict error');
  });

  reporter.add('Scheduler: Allows same time slot for different provider', 'Scheduler', async () => {
    const first = await Scheduler.bookAppointment({
      patientId: 'pat-1', patientName: 'María López', doctorId: 'doc-1',
      doctorName: 'Dr. Evelyn Carter', date: '2099-06-01', time: '09:00', duration: 30, reason: 'Check-up',
    });
    if (first.success !== true) throw new Error('First booking should succeed');
    const res = await Scheduler.bookAppointment({
      patientId: 'pat-2', patientName: 'Carlos Hernández', doctorId: 'doc-2',
      doctorName: 'Dr. Marcus Vance', date: '2099-06-01', time: '09:00', duration: 30, reason: 'Urgent consult',
    });
    if (res.success !== true || res.appointment.id === undefined) throw new Error('Different provider should succeed');
  });

  // Database integrity
  reporter.add('Database: Removing doctor with appointments is blocked', 'Database', async () => {
    const res = await Database.removeDoctor('doc-1');
    if (res.success !== false) throw new Error('Doctor with appointments must not be removed');
  });

  reporter.add('Database: updatePatient cannot overwrite the id', 'Database', async () => {
    const updated = await Database.updatePatient('pat-1', { id: 'hacked', name: 'María López García' });
    if (updated.id !== 'pat-1') throw new Error('ID must not be overwritten');
    const apt = Database.getAppointments().find((a) => a.patientId === 'pat-1');
    if (apt.patientName !== 'María López García') throw new Error('Appointment name must propagate');
  });

  // Billing
  reporter.add('Billing: 99213 + 90834, insurance 200, copay 70', 'Billing', () => {
    const t = calculateInvoiceTotals(
      [{ code: '99213', cost: 120 }, { code: '90834', cost: 150 }], 200,
    );
    if (t.subtotal !== 270 || t.insuranceCoverage !== 200 || t.coPay !== 70) {
      throw new Error(`Expected 270/200/70, got ${t.subtotal}/${t.insuranceCoverage}/${t.coPay}`);
    }
  });

  reporter.add('Billing: Copay bottoms out at 0 with overcoverage', 'Billing', () => {
    const services = [{ code: '99213', cost: 120 }, { code: '90834', cost: 150 }];
    if (calculateInvoiceTotals(services, 0).coPay !== 270) throw new Error('Expected 270 copay with no coverage');
    if (calculateInvoiceTotals(services, 300).coPay !== 0) throw new Error('Expected 0 copay with overcoverage');
  });

  reporter.add('Billing: Settlement records the payment method given', 'Billing', async () => {
    const updated = await Billing.processPayment('inv-2', 'Bank Transfer');
    if (updated === null) throw new Error('Invoice must exist');
    if (updated.status !== 'Paid' || updated.paymentMethod !== 'Bank Transfer') {
      throw new Error('Settlement must record status and method');
    }
  });
}

export { buildSuite };
