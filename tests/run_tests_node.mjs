// AuraClinic — Node test runner. Tests the real JS modules (no reimplementation).
// Usage: node tests/run_tests_node.mjs   (Node >= 20)
import { test } from 'node:test';
import assert from 'node:assert/strict';

// In-memory localStorage shim (the app modules only use getItem/setItem/removeItem).
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const { Database, __setDbKey, todayLocal } = await import('../js/db.js');
const { Scheduler, timeToMinutes, isOverlapping } = await import('../js/scheduler.js');
const { EHR, calculateBMI } = await import('../js/ehr.js');
const { Billing, calculateInvoiceTotals } = await import('../js/billing.js');
const { Prescriptions, calculateWeightDosage } = await import('../js/prescriptions.js');

const TEST_PASSWORD = 'test-password-123';

// Fresh isolated test database before every test.
async function freshDb() {
  store.clear();
  __setDbKey('auraclinic_db_test');
  await Database.init(TEST_PASSWORD);
}

// --- Clinical formulas ---

test('BMI categories (underweight / normal / overweight / obese)', () => {
  assert.equal(calculateBMI(50, 180).bmi, 15.4);
  assert.equal(calculateBMI(70, 175).category, 'Normal');
  assert.equal(calculateBMI(80, 170).bmi, 27.7);
  assert.equal(calculateBMI(100, 170).category, 'Obese');
});

test('BMI: negative weight returns N/A; exact 24.96 classifies Normal', () => {
  assert.deepEqual(calculateBMI(-50, 175), { bmi: 0, category: 'N/A' });
  assert.deepEqual(calculateBMI(70, -10), { bmi: 0, category: 'N/A' });
  // 72.13 kg / 170 cm = 24.96 exact (rounds to 25.0 for display) -> Normal.
  const r = calculateBMI(72.13, 170);
  assert.equal(r.bmi, 25.0);
  assert.equal(r.category, 'Normal');
});

test('Amoxicillin 20 kg: 166.7 mg per dose, total 500.1 mg/day', () => {
  const r = calculateWeightDosage(20, 'rx-001');
  assert.equal(r.success, true);
  assert.equal(r.mgPerDose, 166.7);
  assert.equal(r.mgPerDay, 500.1);
  assert.equal(r.text.includes('500.1'), true);
});

test('Amoxicillin 100 kg is capped at 500 mg per dose / 1500 mg per day', () => {
  const r = calculateWeightDosage(100, 'rx-001');
  assert.equal(r.mgPerDose, 500);
  assert.equal(r.mgPerDay, 1500);
  assert.equal(r.capped, true);
});

test('Ibuprofen 15 kg: 150 mg per dose, 600 mg per day', () => {
  const r = calculateWeightDosage(15, 'rx-002');
  assert.equal(r.success, true);
  assert.equal(r.mgPerDose, 150);
  assert.equal(r.mgPerDay, 600);
});

test('Ibuprofen 95 kg is capped at 800 mg per dose / 3200 mg per day', () => {
  const r = calculateWeightDosage(95, 'rx-002');
  assert.equal(r.mgPerDose, 800);
  assert.equal(r.mgPerDay, 3200);
  assert.equal(r.capped, true);
});

test('Lisinopril 50 kg uses the catalog value 0.07 mg/kg', () => {
  const r = calculateWeightDosage(50, 'rx-003');
  assert.equal(r.mgPerDose, 3.5);
  assert.equal(r.formula, '0.07mg/kg once daily');
});

test('Dosage rejects invalid patient weight values', () => {
  assert.equal(calculateWeightDosage(-12, 'rx-001').success, false);
  assert.equal(calculateWeightDosage(350, 'rx-001').success, false);
  assert.equal(calculateWeightDosage(0, 'rx-001').success, false);
});

test('Adult fallback: Atorvastatin returns the standard adult schedule', () => {
  const r = calculateWeightDosage(75, 'rx-005');
  assert.equal(r.success, true);
  assert.equal(r.mgPerDose, '20mg once daily');
});

test('Metformin / Atorvastatin have no pediatric dose for minors', async () => {
  assert.equal(calculateWeightDosage(30, 'rx-004', 10).success, false);
  assert.equal(calculateWeightDosage(40, 'rx-005', 16).success, false);
  assert.equal(calculateWeightDosage(70, 'rx-004', 30).success, true);
  // Via the prescription flow with a minor patient.
  await freshDb();
  const minor = await Database.addPatient({ name: 'Menor Prueba', dob: '2015-06-01', gender: 'Female', email: 'menor@example-clinic.local', phone: '555-0100', allergies: [], bloodType: 'O-Positive', history: [] });
  const res = await Prescriptions.issuePrescription({
    patientId: minor.id, patientName: minor.name, drugId: 'rx-004', weightKg: 30, duration: '7 days',
  });
  assert.equal(res.success, false);
});

// --- Allergy hard block ---

test('Allergy conflict hard-blocks the prescription (no override, nothing saved)', async () => {
  await freshDb();
  const before = Database.getPrescriptions().length;
  const res = await Prescriptions.issuePrescription({
    patientId: 'pat-1', patientName: 'María López',
    drugId: 'rx-001', weightKg: 60, duration: '7 days',
  });
  assert.equal(res.success, false);
  assert.equal(res.blocked, true);
  assert.equal(Database.getPrescriptions().length, before);
});

test('Allergy conflict with recorded override is saved with the override data', async () => {
  await freshDb();
  const res = await Prescriptions.issuePrescription({
    patientId: 'pat-1', patientName: 'María López',
    drugId: 'rx-001', weightKg: 60, duration: '7 days',
    overrideConfirmed: true, overrideBy: 'Dr. Evelyn Carter',
    overrideReason: 'No alternative available; patient monitored.',
  });
  assert.equal(res.success, true);
  assert.equal(res.prescription.overridden, true);
  assert.equal(res.prescription.overriddenBy, 'Dr. Evelyn Carter');
});

test('Allergy evaluation returns a single deduplicated message per conflict', async () => {
  await freshDb();
  const a = EHR.evaluateAllergies('pat-1', 'rx-001');
  assert.equal(a.hasConflict, true);
  assert.equal(new Set(a.matches).size, a.matches.length);
  assert.equal(a.matches[0].includes('Penicillin Allergy'), true);
});

test('Allergy evaluation is clear for a patient without allergies', async () => {
  await freshDb();
  const a = EHR.evaluateAllergies('pat-3', 'rx-001');
  assert.equal(a.hasConflict, false);
});

// --- Database isolation, corruption, encryption ---

test('Running the suite never touches the real database keys', () => {
  assert.equal(store.has('auraclinic_db_v1'), false);
  assert.equal(store.has('auraclinic_db_v2'), false);
  assert.equal(store.has('auraclinic_db_test'), true);
});

test('Corrupt stored data recovers to seed data with a load error flag', async () => {
  store.clear();
  __setDbKey('auraclinic_db_test');
  store.set('auraclinic_db_test', '{not valid json');
  await Database.init(TEST_PASSWORD);
  assert.equal(Database.lastLoadError, 'corrupt');
  assert.equal(Database.getPatients().length, 3);
});

test('Generated IDs are unique', async () => {
  await freshDb();
  const ids = new Set();
  for (let i = 0; i < 100; i++) {
    const p = await Database.addPatient({ name: `T${i}`, dob: '2000-01-01' });
    ids.add(p.id);
  }
  assert.equal(ids.size, 100);
});

test('Encryption round-trip: same password reopens the data, wrong password fails', async () => {
  await freshDb();
  await Database.addPatient({ name: 'Prueba Cifrado', dob: '1990-01-01' });
  let threw = false;
  try { await Database.init('wrong-password'); } catch { threw = true; }
  assert.equal(threw, true);
  await Database.init(TEST_PASSWORD);
  assert.equal(Database.getPatient('pat-1').name, 'María López');
});

test('Exported backup contains no URLs or keys; invalid imports are rejected', async () => {
  await freshDb();
  const blob = Database.exportBackup();
  assert.equal(blob.includes('http'), false);
  assert.equal(blob.includes('kvdb'), false);
  assert.equal(blob.includes('4y9pAghXJ8FexzR8qWp8fM'), false);
  await assert.rejects(Database.importBackup('{"v":2,"salt":"x"}', TEST_PASSWORD));
  await assert.rejects(Database.importBackup(blob, 'wrong-password'));
  const data = await Database.importBackup(blob, TEST_PASSWORD);
  assert.equal(data.patients.length, 3);
});

test('Seed prescription for Carlos Hernández uses the capped dose', async () => {
  await freshDb();
  const rx = Database.getPrescriptions().find((r) => r.id === 'pres-1');
  assert.equal(rx.patientName, 'Carlos Hernández');
  assert.equal(rx.dosage, '800mg every 6 hours (capped: max 3200mg/day)');
  assert.equal(rx.calculatedDosage, '800mg (capped from 950mg)');
});

test('todayLocal matches the local date', () => {
  const d = new Date();
  const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  assert.equal(todayLocal(), expected);
});

// --- Scheduler ---

test('Scheduler: time string to minutes', () => {
  assert.equal(timeToMinutes('00:00'), 0);
  assert.equal(timeToMinutes('09:30'), 570);
  assert.equal(timeToMinutes('23:59'), 1439);
});

test('Scheduler: overlapping intervals detection', () => {
  assert.equal(isOverlapping(540, 30, 555, 30), true);
  assert.equal(isOverlapping(540, 30, 570, 30), false);
  assert.equal(isOverlapping(540, 30, 600, 30), false);
});

test('Scheduler validation rejects duration 0, past dates and out-of-hours', async () => {
  await freshDb();
  const base = { patientId: 'pat-1', doctorId: 'doc-1', date: '2099-01-01', time: '09:00', duration: 30 };
  assert.equal(Scheduler.checkConflict({ ...base, duration: 0 }).error !== undefined, true);
  assert.equal(Scheduler.checkConflict({ ...base, date: '2020-01-01' }).error !== undefined, true);
  assert.equal(Scheduler.checkConflict({ ...base, time: '22:00' }).error !== undefined, true);
  assert.equal(Scheduler.checkConflict(base), null);
});

test('Scheduler blocks booking overlapping slots for the same provider', async () => {
  await freshDb();
  const first = await Scheduler.bookAppointment({
    patientId: 'pat-1', patientName: 'María López', doctorId: 'doc-1',
    doctorName: 'Dr. Evelyn Carter', date: '2099-06-01', time: '09:00', duration: 30, reason: 'Check-up',
  });
  assert.equal(first.success, true);
  const res = await Scheduler.bookAppointment({
    patientId: 'pat-2', patientName: 'Carlos Hernández', doctorId: 'doc-1',
    doctorName: 'Dr. Evelyn Carter', date: '2099-06-01', time: '09:15', duration: 30, reason: 'Urgent consult',
  });
  assert.equal(res.success, false);
  assert.equal(res.error.includes('Schedule Conflict'), true);
});

test('Scheduler allows the same time slot with a different provider', async () => {
  await freshDb();
  const first = await Scheduler.bookAppointment({
    patientId: 'pat-1', patientName: 'María López', doctorId: 'doc-1',
    doctorName: 'Dr. Evelyn Carter', date: '2099-06-01', time: '09:00', duration: 30, reason: 'Check-up',
  });
  assert.equal(first.success, true);
  const res = await Scheduler.bookAppointment({
    patientId: 'pat-2', patientName: 'Carlos Hernández', doctorId: 'doc-2',
    doctorName: 'Dr. Marcus Vance', date: '2099-06-01', time: '09:00', duration: 30, reason: 'Urgent consult',
  });
  assert.equal(res.success, true);
  assert.notEqual(res.appointment.id, undefined);
});

// --- Database integrity ---

test('Removing a doctor with appointments is blocked', async () => {
  await freshDb();
  const res = await Database.removeDoctor('doc-1');
  assert.equal(res.success, false);
});

test('updatePatient cannot overwrite the id and propagates name changes', async () => {
  await freshDb();
  const updated = await Database.updatePatient('pat-1', { id: 'hacked', name: 'María López García' });
  assert.equal(updated.id, 'pat-1');
  assert.equal(Database.getAppointments().find((a) => a.patientId === 'pat-1').patientName, 'María López García');
});

// --- Billing ---

test('Billing totals: 99213 + 90834, insurance 200, copay 70', () => {
  const t = calculateInvoiceTotals(
    [{ code: '99213', cost: 120 }, { code: '90834', cost: 150 }], 200,
  );
  assert.deepEqual(t, { subtotal: 270, insuranceCoverage: 200, coPay: 70 });
});

test('Billing: copay bottoms out at 0 with overcoverage', () => {
  const services = [{ code: '99213', cost: 120 }, { code: '90834', cost: 150 }];
  assert.equal(calculateInvoiceTotals(services, 0).coPay, 270);
  assert.equal(calculateInvoiceTotals(services, 300).coPay, 0);
});

test('Billing: settlement records the payment method given', async () => {
  await freshDb();
  const updated = await Billing.processPayment('inv-2', 'Bank Transfer');
  assert.notEqual(updated, null);
  assert.equal(updated.status, 'Paid');
  assert.equal(updated.paymentMethod, 'Bank Transfer');
});
