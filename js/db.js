/* AuraClinic Local Storage & Database Engine
 *
 * Data at rest is encrypted with a key derived from the user's password
 * (PBKDF2-SHA-256, 250,000 iterations + AES-GCM via WebCrypto). The database
 * stays locked until Database.init(password) succeeds. This is single-user
 * local protection for a static demo: there is no multi-user authentication,
 * no roles and no server-side access control, and the project is NOT
 * HIPAA/GDPR compliant. See README.md.
 */

let DB_KEY = 'auraclinic_db_v2';

// Test-only hook: point the database at an isolated storage key so the test
// suite never touches the real database keys.
export function __setDbKey(key) {
  DB_KEY = key;
}

// Local date as YYYY-MM-DD using the browser's local time (not UTC), so
// "today" is correct in the clinic's timezone.
export function todayLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Mock Drug Catalog for dosage calculator & conflict engine.
// Numeric fields are the single source of truth for the dosage engine
// (prescriptions.js reads them; no constants are duplicated there).
// Dosage values are demonstration values from the project's own reference
// notes; they do not replace clinical judgment or an official reference.
const DRUG_CATALOG = [
  { id: 'rx-001', name: 'Amoxicillin', type: 'Antibiotic', adultDosage: '500mg every 8 hours', childDosage: '25mg/kg/day split into 2-3 doses', weightFactorMgKg: 25, weightFactorPerDay: true, dosesPerDay: 3, maxSingleMg: 500, maxDailyMg: 1500, minAgeYears: 0, allergyCodes: ['penicillin', 'beta-lactam'], contraindications: ['Penicillin Allergy'], generalContraindications: [], notes: 'Take with food.' },
  { id: 'rx-002', name: 'Ibuprofen', type: 'NSAID / Analgesic', adultDosage: '400mg every 6 hours', childDosage: '10mg/kg every 6-8 hours', weightFactorMgKg: 10, dosesPerDay: 4, maxSingleMg: 800, maxDailyMg: 3200, minAgeYears: 0, allergyCodes: ['nsaid', 'aspirin'], contraindications: ['Aspirin Allergy'], generalContraindications: ['Active Peptic Ulcer'], notes: 'Do not exceed 3200mg/day.' },
  { id: 'rx-003', name: 'Lisinopril', type: 'ACE Inhibitor (Antihypertensive)', adultDosage: '10mg once daily', childDosage: '0.07mg/kg once daily', weightFactorMgKg: 0.07, dosesPerDay: 1, maxSingleMg: 5, maxDailyMg: 5, minAgeYears: 0, allergyCodes: [], contraindications: [], generalContraindications: ['Pregnancy', 'History of Angioedema'], notes: 'Monitor blood pressure.' },
  { id: 'rx-004', name: 'Metformin', type: 'Antidiabetic', adultDosage: '850mg twice daily', childDosage: '500mg twice daily', weightFactorMgKg: null, dosesPerDay: null, maxSingleMg: null, maxDailyMg: null, minAgeYears: 18, allergyCodes: [], contraindications: [], generalContraindications: ['Severe Renal Impairment', 'Metabolic Acidosis'], notes: 'Take with meals.' },
  { id: 'rx-005', name: 'Atorvastatin', type: 'Statin (Cholesterol-lowering)', adultDosage: '20mg once daily', childDosage: '10mg once daily', weightFactorMgKg: null, dosesPerDay: null, maxSingleMg: null, maxDailyMg: null, minAgeYears: 18, allergyCodes: [], contraindications: [], generalContraindications: ['Active Liver Disease', 'Pregnancy'], notes: 'Avoid grapefruit juice.' }
];

// Demonstration seed data. All records are fictional.
const SEED_DATA = {
  patients: [
    {
      id: 'pat-1',
      name: 'María López',
      dob: '1984-11-10',
      gender: 'Female',
      email: 'mlopez@example-clinic.local',
      phone: '555-0182',
      allergies: ['Penicillin Allergy'],
      bloodType: 'O-Negative',
      history: [
        { date: '2026-02-14', diagnostic: 'Chronic anxiety.', treatment: 'Cognitive behavioral counseling recommended.', notes: 'Follow-up scheduled.' }
      ]
    },
    {
      id: 'pat-2',
      name: 'Carlos Hernández',
      dob: '1979-04-17',
      gender: 'Male',
      email: 'chernandez@example-clinic.local',
      phone: '555-1939',
      allergies: ['Aspirin Allergy'],
      bloodType: 'AB-Positive',
      history: [
        { date: '2026-03-20', diagnostic: 'Multiple contusions and old fractures healing.', treatment: 'Physical therapy and minor analgesics.', notes: 'Advised to reduce high-impact sports.' },
        { date: '2026-05-10', diagnostic: 'Insomnia and mild fatigue.', treatment: 'Melatonin prescription and sleep hygiene guidelines.', notes: 'Patient reports irregular sleep cycles.' }
      ]
    },
    {
      id: 'pat-3',
      name: 'Ana Torres',
      dob: '2001-08-10',
      gender: 'Male',
      email: 'atorres@example-clinic.local',
      phone: '555-2002',
      allergies: [],
      bloodType: 'A-Positive',
      history: [
        { date: '2026-04-05', diagnostic: 'Accelerated metabolism, elevated heart rate.', treatment: 'Rest, high-protein nutrition, hydration.', notes: 'Vitals stable but above normal baselines.' }
      ]
    }
  ],
  appointments: [
    {
      id: 'apt-1',
      patientId: 'pat-1',
      patientName: 'María López',
      doctorId: 'doc-1',
      doctorName: 'Dr. Evelyn Carter (GP)',
      date: '2026-05-25',
      time: '09:00',
      duration: 30,
      reason: 'General check-up and counseling follow-up',
      status: 'Scheduled'
    },
    {
      id: 'apt-2',
      patientId: 'pat-2',
      patientName: 'Carlos Hernández',
      doctorId: 'doc-2',
      doctorName: 'Dr. Marcus Vance (Cardiologist)',
      date: '2026-05-25',
      time: '11:00',
      duration: 45,
      reason: 'Cardiac stress test review',
      status: 'Scheduled'
    },
    {
      id: 'apt-3',
      patientId: 'pat-3',
      patientName: 'Ana Torres',
      doctorId: 'doc-1',
      doctorName: 'Dr. Evelyn Carter (GP)',
      date: '2026-05-26',
      time: '14:30',
      duration: 30,
      reason: 'Annual routine health clearance',
      status: 'Scheduled'
    }
  ],
  billing: [
    {
      id: 'inv-1',
      patientId: 'pat-1',
      patientName: 'María López',
      date: '2026-05-20',
      services: [
        { code: '99213', description: 'Outpatient Clinic Visit (30m)', cost: 120.00 },
        { code: '90834', description: 'Psychotherapy (45m)', cost: 150.00 }
      ],
      subtotal: 270.00,
      insuranceCoverage: 200.00,
      coPay: 70.00,
      status: 'Paid',
      paymentMethod: 'Credit Card'
    },
    {
      id: 'inv-2',
      patientId: 'pat-2',
      patientName: 'Carlos Hernández',
      date: '2026-05-22',
      services: [
        { code: '93015', description: 'Cardiovascular Stress Test', cost: 450.00 },
        { code: '99214', description: 'Outpatient Clinic Visit (45m)', cost: 180.00 }
      ],
      subtotal: 630.00,
      insuranceCoverage: 0.00, // Self-pay
      coPay: 630.00,
      status: 'Pending',
      paymentMethod: 'Pending Invoice'
    }
  ],
  prescriptions: [
    {
      id: 'pres-1',
      patientId: 'pat-2',
      patientName: 'Carlos Hernández',
      doctorName: 'Dr. Evelyn Carter',
      date: '2026-05-10',
      drugId: 'rx-002',
      drugName: 'Ibuprofen',
      dosage: '800mg every 6 hours (capped: max 3200mg/day)',
      duration: '5 days',
      weightKg: 95,
      calculatedDosage: '800mg (capped from 950mg)',
      notes: 'Take after meals. Monitor for gastric upset.'
    }
  ],
  doctors: [
    { id: 'doc-1', name: 'Dr. Evelyn Carter', specialty: 'General Practitioner (GP)', phone: '555-0199', email: 'ecarter@auraclinic.com' },
    { id: 'doc-2', name: 'Dr. Marcus Vance', specialty: 'Cardiologist', phone: '555-0198', email: 'mvance@auraclinic.com' }
  ],
  settings: {
    clinicName: 'AuraClinic',
    doctorName: 'Dr. Evelyn Carter',
    doctorRole: 'Medical Admin',
    clinicAddress: '100 Medical Plaza, Suite 400',
    clinicContact: 'Tel: (555) 0199 | Fax: (555) 0198'
  }
};

// --- Encryption helpers (WebCrypto; works in browsers and Node >= 20) ---

function bufToB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

function b64ToBuf(b64) {
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

async function deriveKey(password, saltBuf) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBuf, iterations: 250000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function decryptBlob(blob, password) {
  const key = await deriveKey(password, b64ToBuf(blob.salt));
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBuf(blob.iv) },
    key,
    b64ToBuf(blob.ct)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

// Full schema validation for imported/restored data. Rejects anything that
// is not a complete AuraClinic database of the expected shape.
export function isValidData(data) {
  if (!data || typeof data !== 'object') return false;
  const cols = ['patients', 'appointments', 'billing', 'prescriptions', 'doctors'];
  for (const c of cols) {
    if (!Array.isArray(data[c])) return false;
  }
  if (!data.settings || typeof data.settings !== 'object') return false;
  if (typeof data.settings.clinicName !== 'string') return false;
  for (const p of data.patients) {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') return false;
  }
  for (const a of data.appointments) {
    if (!a || typeof a.id !== 'string' || typeof a.patientId !== 'string' ||
        typeof a.doctorId !== 'string' || typeof a.date !== 'string' ||
        typeof a.time !== 'string') return false;
  }
  for (const inv of data.billing) {
    if (!inv || typeof inv.id !== 'string' || typeof inv.patientId !== 'string' ||
        typeof inv.subtotal !== 'number' || typeof inv.coPay !== 'number') return false;
  }
  for (const rx of data.prescriptions) {
    if (!rx || typeof rx.id !== 'string' || typeof rx.patientId !== 'string' ||
        typeof rx.drugId !== 'string') return false;
  }
  for (const d of data.doctors) {
    if (!d || typeof d.id !== 'string' || typeof d.name !== 'string') return false;
  }
  return true;
}

function deepCopy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function newId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

// In-memory state. The decrypted data only ever lives here; localStorage
// holds the encrypted blob.
let _cache = null;
let _cryptoKey = null;
let _saltB64 = null;

export const Database = {
  lastLoadError: null,

  isUnlocked() {
    return _cryptoKey !== null;
  },

  // True when unencrypted data from the old version (auraclinic_db_v1) is
  // still present in this browser. It is never read or migrated silently.
  hasLegacyData() {
    try {
      return localStorage.getItem('auraclinic_db_v1') !== null;
    } catch {
      return false;
    }
  },

  discardLegacyData() {
    try {
      localStorage.removeItem('auraclinic_db_v1');
    } catch {
      // Storage unavailable; nothing to discard.
    }
  },

  async init(password) {
    if (typeof password !== 'string' || password.length === 0) {
      throw new Error('A password is required to unlock the database.');
    }
    this.lastLoadError = null;
    const stored = localStorage.getItem(DB_KEY);

    // First use: seed a fresh encrypted database.
    if (!stored) {
      _cache = deepCopy(SEED_DATA);
      _saltB64 = bufToB64(crypto.getRandomValues(new Uint8Array(16)));
      _cryptoKey = await deriveKey(password, b64ToBuf(_saltB64));
      await this._persist();
      return _cache;
    }

    let blob = null;
    try {
      blob = JSON.parse(stored);
    } catch {
      blob = null;
    }

    // Unreadable or wrong-shaped blob: recover to seed data and flag it.
    if (!blob || blob.v !== 2 || typeof blob.salt !== 'string' ||
        typeof blob.iv !== 'string' || typeof blob.ct !== 'string') {
      this.lastLoadError = 'corrupt';
      _cache = deepCopy(SEED_DATA);
      _saltB64 = bufToB64(crypto.getRandomValues(new Uint8Array(16)));
      _cryptoKey = await deriveKey(password, b64ToBuf(_saltB64));
      await this._persist();
      return _cache;
    }

    let data;
    try {
      data = await decryptBlob(blob, password);
    } catch {
      // Decryption failed: wrong password (or tampered ciphertext).
      throw new Error('WRONG_PASSWORD');
    }

    if (!isValidData(data)) {
      this.lastLoadError = 'corrupt';
      _cache = deepCopy(SEED_DATA);
      _saltB64 = blob.salt;
      _cryptoKey = await deriveKey(password, b64ToBuf(_saltB64));
      await this._persist();
      return _cache;
    }

    _saltB64 = blob.salt;
    _cryptoKey = await deriveKey(password, b64ToBuf(_saltB64));
    _cache = data;
    return _cache;
  },

  async _persist() {
    if (!_cryptoKey) throw new Error('Database is locked.');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      _cryptoKey,
      new TextEncoder().encode(JSON.stringify(_cache))
    );
    const blob = JSON.stringify({ v: 2, salt: _saltB64, iv: bufToB64(iv), ct: bufToB64(ct) });
    try {
      localStorage.setItem(DB_KEY, blob);
    } catch {
      throw new Error('Could not save data: storage is full or unavailable.');
    }
  },

  // Synchronous read of the in-memory cache. Always returns a deep copy so
  // callers can never mutate the live cache by accident.
  getRaw() {
    if (!_cache) return deepCopy(SEED_DATA);
    return deepCopy(_cache);
  },

  async saveRaw(data) {
    _cache = deepCopy(data);
    await this._persist();
  },

  // --- Encrypted local backup (file only; no cloud, no external service) ---

  exportBackup() {
    const blob = localStorage.getItem(DB_KEY);
    if (!blob) throw new Error('No backup available — unlock the database first.');
    return blob;
  },

  async importBackup(fileText, password) {
    let blob;
    try {
      blob = JSON.parse(fileText);
    } catch {
      throw new Error('Invalid backup file.');
    }
    if (!blob || typeof blob !== 'object') throw new Error('Invalid backup file.');
    if (blob.v !== undefined && blob.v !== 2) throw new Error('Unsupported backup version.');
    if (typeof blob.salt !== 'string' || typeof blob.iv !== 'string' || typeof blob.ct !== 'string') {
      throw new Error('Invalid backup file.');
    }
    let data;
    try {
      data = await decryptBlob(blob, password);
    } catch {
      throw new Error('Incorrect password for this backup file.');
    }
    if (!isValidData(data)) throw new Error('Invalid backup file.');
    _saltB64 = blob.salt;
    _cryptoKey = await deriveKey(password, b64ToBuf(_saltB64));
    _cache = data;
    localStorage.setItem(DB_KEY, fileText);
    return data;
  },

  // --- Patients ---

  getPatients() {
    return this.getRaw().patients;
  },

  getPatient(id) {
    return this.getPatients().find(p => p.id === id);
  },

  async addPatient(patient) {
    const data = this.getRaw();
    patient.id = newId('pat');
    patient.history = patient.history || [];
    data.patients.push(patient);
    await this.saveRaw(data);
    return patient;
  },

  async updatePatient(id, updatedFields) {
    const data = this.getRaw();
    const index = data.patients.findIndex(p => p.id === id);
    if (index === -1) return null;
    const fields = { ...updatedFields };
    delete fields.id; // The identifier can never be overwritten.
    const oldName = data.patients[index].name;
    data.patients[index] = { ...data.patients[index], ...fields };
    // Propagate a name change to the denormalized copies.
    if (fields.name && fields.name !== oldName) {
      for (const a of data.appointments) {
        if (a.patientId === id) a.patientName = fields.name;
      }
      for (const inv of data.billing) {
        if (inv.patientId === id) inv.patientName = fields.name;
      }
      for (const rx of data.prescriptions) {
        if (rx.patientId === id) rx.patientName = fields.name;
      }
    }
    await this.saveRaw(data);
    return data.patients[index];
  },

  async removePatient(id) {
    const data = this.getRaw();
    const linkedAppts = data.appointments.filter(a => a.patientId === id && a.status !== 'Cancelled').length;
    const linkedInv = data.billing.filter(i => i.patientId === id).length;
    const linkedRx = data.prescriptions.filter(r => r.patientId === id).length;
    if (linkedAppts > 0 || linkedInv > 0 || linkedRx > 0) {
      return { success: false, error: `Cannot remove this patient: ${linkedAppts} appointment(s), ${linkedInv} invoice(s) and ${linkedRx} prescription(s) still reference this file. Resolve them first.` };
    }
    const index = data.patients.findIndex(p => p.id === id);
    if (index === -1) return { success: false, error: 'Patient not found.' };
    data.patients.splice(index, 1);
    await this.saveRaw(data);
    return { success: true };
  },

  // --- Appointments ---

  getAppointments() {
    return this.getRaw().appointments;
  },

  async addAppointment(appointment) {
    const data = this.getRaw();
    appointment.id = newId('apt');
    data.appointments.push(appointment);
    await this.saveRaw(data);
    return appointment;
  },

  async updateAppointment(id, fields) {
    const data = this.getRaw();
    const index = data.appointments.findIndex(a => a.id === id);
    if (index === -1) return { success: false, error: 'Appointment not found.' };
    const clean = { ...fields };
    delete clean.id;
    const candidate = { ...data.appointments[index], ...clean };
    // Re-validate the conflict, excluding the appointment itself.
    const { Scheduler } = await import('./scheduler.js');
    const conflict = Scheduler.checkConflict(candidate);
    if (conflict) {
      if (conflict.error) return { success: false, error: conflict.error };
      return { success: false, error: `Schedule Conflict: Dr. is already booked with ${conflict.patientName} at ${conflict.time} (${conflict.duration} min).` };
    }
    data.appointments[index] = candidate;
    await this.saveRaw(data);
    return { success: true, appointment: data.appointments[index] };
  },

  async updateAppointmentStatus(id, status) {
    const data = this.getRaw();
    const index = data.appointments.findIndex(a => a.id === id);
    if (index === -1) return null;
    data.appointments[index].status = status;
    await this.saveRaw(data);
    return data.appointments[index];
  },

  async removeAppointment(id) {
    const data = this.getRaw();
    const index = data.appointments.findIndex(a => a.id === id);
    if (index === -1) return { success: false, error: 'Appointment not found.' };
    data.appointments.splice(index, 1);
    await this.saveRaw(data);
    return { success: true };
  },

  // --- Billing ---

  getBillingInvoices() {
    return this.getRaw().billing;
  },

  async addBillingInvoice(invoice) {
    const data = this.getRaw();
    invoice.id = newId('inv');
    data.billing.push(invoice);
    await this.saveRaw(data);
    return invoice;
  },

  async updateInvoice(id, fields) {
    const data = this.getRaw();
    const index = data.billing.findIndex(i => i.id === id);
    if (index === -1) return { success: false, error: 'Invoice not found.' };
    const clean = { ...fields };
    delete clean.id;
    const updated = { ...data.billing[index], ...clean };
    // Totals are always recomputed from the services and coverage.
    const { calculateInvoiceTotals } = await import('./billing.js');
    const totals = calculateInvoiceTotals(updated.services || [], updated.insuranceCoverage || 0);
    updated.subtotal = totals.subtotal;
    updated.insuranceCoverage = totals.insuranceCoverage;
    updated.coPay = totals.coPay;
    data.billing[index] = updated;
    await this.saveRaw(data);
    return { success: true, invoice: updated };
  },

  async updateInvoiceStatus(id, status, paymentMethod = '') {
    const data = this.getRaw();
    const index = data.billing.findIndex(i => i.id === id);
    if (index === -1) return null;
    data.billing[index].status = status;
    if (paymentMethod) {
      data.billing[index].paymentMethod = paymentMethod;
    }
    await this.saveRaw(data);
    return data.billing[index];
  },

  async removeInvoice(id) {
    const data = this.getRaw();
    const index = data.billing.findIndex(i => i.id === id);
    if (index === -1) return { success: false, error: 'Invoice not found.' };
    data.billing.splice(index, 1);
    await this.saveRaw(data);
    return { success: true };
  },

  // --- Prescriptions ---

  getPrescriptions() {
    return this.getRaw().prescriptions;
  },

  async addPrescription(prescription) {
    const data = this.getRaw();
    prescription.id = newId('pres');
    data.prescriptions.push(prescription);
    await this.saveRaw(data);
    return prescription;
  },

  // --- Drug Catalog ---

  getDrugs() {
    return DRUG_CATALOG;
  },

  getDrug(id) {
    return DRUG_CATALOG.find(d => d.id === id);
  },

  // --- Doctors / Practitioners ---

  getDoctors() {
    const data = this.getRaw();
    // Migration: if an older database has no doctors array, return defaults.
    return data.doctors || SEED_DATA.doctors;
  },

  getDoctor(id) {
    return this.getDoctors().find(d => d.id === id);
  },

  async addDoctor(doctor) {
    const data = this.getRaw();
    if (!data.doctors) data.doctors = [...SEED_DATA.doctors];
    doctor.id = newId('doc');
    data.doctors.push(doctor);
    await this.saveRaw(data);
    return doctor;
  },

  async updateDoctor(id, updatedFields) {
    const data = this.getRaw();
    if (!data.doctors) data.doctors = [...SEED_DATA.doctors];
    const index = data.doctors.findIndex(d => d.id === id);
    if (index === -1) return null;
    const fields = { ...updatedFields };
    delete fields.id; // The identifier can never be overwritten.
    const oldName = data.doctors[index].name;
    data.doctors[index] = { ...data.doctors[index], ...fields };
    // Propagate a name change to the denormalized copies.
    if (fields.name && fields.name !== oldName) {
      for (const a of data.appointments) {
        if (a.doctorId === id && typeof a.doctorName === 'string' && a.doctorName.startsWith(oldName)) {
          a.doctorName = fields.name + a.doctorName.slice(oldName.length);
        }
      }
      for (const rx of data.prescriptions) {
        if (rx.doctorName === oldName) rx.doctorName = fields.name;
      }
    }
    await this.saveRaw(data);
    return data.doctors[index];
  },

  async removeDoctor(id) {
    const data = this.getRaw();
    if (!data.doctors) return { success: false, error: 'No practitioners registered.' };
    const linked = data.appointments.filter(a => a.doctorId === id && a.status !== 'Cancelled').length;
    if (linked > 0) {
      return { success: false, error: `Cannot remove this practitioner: ${linked} appointment(s) still reference this doctor. Reassign or cancel them first.` };
    }
    const index = data.doctors.findIndex(d => d.id === id);
    if (index === -1) return { success: false, error: 'Practitioner not found.' };
    data.doctors.splice(index, 1);
    await this.saveRaw(data);
    return { success: true };
  },

  // --- Settings ---

  getSettings() {
    return this.getRaw().settings || SEED_DATA.settings;
  },

  async saveSettings(settings) {
    const data = this.getRaw();
    data.settings = settings;
    await this.saveRaw(data);
    return settings;
  }
};
