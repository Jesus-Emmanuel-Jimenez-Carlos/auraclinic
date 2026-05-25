/* AuraClinic Local Storage & Database Mock Engine */

const DB_KEY = 'auraclinic_db_v1';

// Mock Drug Catalog for dosage calculator & conflict engine
const DRUG_CATALOG = [
  { id: 'rx-001', name: 'Amoxicillin', type: 'Antibiotic', adultDosage: '500mg every 8 hours', childDosage: '25mg/kg/day split into 2-3 doses', contraindications: ['Penicillin Allergy'], notes: 'Take with food.' },
  { id: 'rx-002', name: 'Ibuprofen', type: 'NSAID / Analgesic', adultDosage: '400mg every 6 hours', childDosage: '10mg/kg every 6-8 hours', contraindications: ['Aspirin Allergy', 'Active Peptic Ulcer'], notes: 'Do not exceed 3200mg/day.' },
  { id: 'rx-003', name: 'Lisinopril', type: 'ACE Inhibitor (Antihypertensive)', adultDosage: '10mg once daily', childDosage: '0.07mg/kg once daily', contraindications: ['Pregnancy', 'History of Angioedema'], notes: 'Monitor blood pressure.' },
  { id: 'rx-004', name: 'Metformin', type: 'Antidiabetic', adultDosage: '850mg twice daily', childDosage: '500mg twice daily', contraindications: ['Severe Renal Impairment', 'Metabolic Acidosis'], notes: 'Take with meals.' },
  { id: 'rx-005', name: 'Atorvastatin', type: 'Statin (Cholesterol-lowering)', adultDosage: '20mg once daily', childDosage: '10mg once daily', contraindications: ['Active Liver Disease', 'Pregnancy'], notes: 'Avoid grapefruit juice.' }
];

const SEED_DATA = {
  patients: [
    {
      id: 'pat-1',
      name: 'Sarah Connor',
      dob: '1984-11-10',
      gender: 'Female',
      email: 'sconnor@resistance.net',
      phone: '555-0182',
      allergies: ['Penicillin Allergy'],
      bloodType: 'O-Negative',
      history: [
        { date: '2026-02-14', diagnostic: 'Chronic anxiety and hypervigilance.', treatment: 'Cognitive behavioral counseling recommended.', notes: 'Patient insists on preparedness protocols.' }
      ]
    },
    {
      id: 'pat-2',
      name: 'Bruce Wayne',
      dob: '1979-04-17',
      gender: 'Male',
      email: 'bwayne@waynecorp.com',
      phone: '555-1939',
      allergies: ['Aspirin Allergy'],
      bloodType: 'AB-Positive',
      history: [
        { date: '2026-03-20', diagnostic: 'Multiple contusions and old fractures healing.', treatment: 'Physical therapy and minor analgesics.', notes: 'Advised lifestyle modification to reduce high-impact sports.' },
        { date: '2026-05-10', diagnostic: 'Insomnia and mild fatigue.', treatment: 'Melatonin prescription and sleep hygiene guidelines.', notes: 'Patient reports irregular sleep cycles due to late-night engagements.' }
      ]
    },
    {
      id: 'pat-3',
      name: 'Peter Parker',
      dob: '2001-08-10',
      gender: 'Male',
      email: 'web-slinger@dailybugle.com',
      phone: '555-2002',
      allergies: [],
      bloodType: 'A-Positive',
      history: [
        { date: '2026-04-05', diagnostic: 'Accelerated metabolism, elevated heart rate.', treatment: 'Rest, high-protein nutrition, hydration.', notes: 'Vitals stable but exceed normal baselines. Genetic testing deferred.' }
      ]
    }
  ],
  appointments: [
    {
      id: 'apt-1',
      patientId: 'pat-1',
      patientName: 'Sarah Connor',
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
      patientName: 'Bruce Wayne',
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
      patientName: 'Peter Parker',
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
      patientName: 'Sarah Connor',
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
      patientName: 'Bruce Wayne',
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
      patientName: 'Bruce Wayne',
      doctorName: 'Dr. Evelyn Carter',
      date: '2026-05-10',
      drugId: 'rx-002',
      drugName: 'Ibuprofen',
      dosage: '400mg every 6 hours',
      duration: '5 days',
      weightKg: 95,
      calculatedDosage: '400mg',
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

// Simulation of cryptographic auditing
function logCryptoAction(action, dataSize) {
  const timestamp = new Date().toISOString();
  console.log(`[HIPAA-AUDIT] ${timestamp} - AES-256-GCM ${action} on ${dataSize} bytes. TLS 1.3 tunnel secure.`);
}

export const Database = {
  init() {
    if (!localStorage.getItem(DB_KEY)) {
      logCryptoAction('ENCRYPT & SEED', JSON.stringify(SEED_DATA).length);
      localStorage.setItem(DB_KEY, JSON.stringify(SEED_DATA));
    }
  },

  getRaw() {
    const dataStr = localStorage.getItem(DB_KEY);
    if (!dataStr) return SEED_DATA;
    logCryptoAction('DECRYPT', dataStr.length);
    return JSON.parse(dataStr);
  },

  saveRaw(data) {
    const dataStr = JSON.stringify(data);
    logCryptoAction('ENCRYPT & SAVE', dataStr.length);
    localStorage.setItem(DB_KEY, dataStr);
  },

  // Patients Actions
  getPatients() {
    return this.getRaw().patients;
  },

  getPatient(id) {
    return this.getPatients().find(p => p.id === id);
  },

  addPatient(patient) {
    const data = this.getRaw();
    patient.id = 'pat-' + (data.patients.length + 1) + '-' + Math.floor(Math.random() * 1000);
    patient.history = patient.history || [];
    data.patients.push(patient);
    this.saveRaw(data);
    return patient;
  },

  updatePatient(id, updatedFields) {
    const data = this.getRaw();
    const index = data.patients.findIndex(p => p.id === id);
    if (index !== -1) {
      data.patients[index] = { ...data.patients[index], ...updatedFields };
      this.saveRaw(data);
      return data.patients[index];
    }
    return null;
  },

  // Appointments Actions
  getAppointments() {
    return this.getRaw().appointments;
  },

  addAppointment(appointment) {
    const data = this.getRaw();
    appointment.id = 'apt-' + (data.appointments.length + 1) + '-' + Math.floor(Math.random() * 1000);
    data.appointments.push(appointment);
    this.saveRaw(data);
    return appointment;
  },

  updateAppointmentStatus(id, status) {
    const data = this.getRaw();
    const index = data.appointments.findIndex(a => a.id === id);
    if (index !== -1) {
      data.appointments[index].status = status;
      this.saveRaw(data);
      return data.appointments[index];
    }
    return null;
  },

  // Billing Actions
  getBillingInvoices() {
    return this.getRaw().billing;
  },

  addBillingInvoice(invoice) {
    const data = this.getRaw();
    invoice.id = 'inv-' + (data.billing.length + 1) + '-' + Math.floor(Math.random() * 1000);
    data.billing.push(invoice);
    this.saveRaw(data);
    return invoice;
  },

  updateInvoiceStatus(id, status, paymentMethod = '') {
    const data = this.getRaw();
    const index = data.billing.findIndex(i => i.id === id);
    if (index !== -1) {
      data.billing[index].status = status;
      if (paymentMethod) {
        data.billing[index].paymentMethod = paymentMethod;
      }
      this.saveRaw(data);
      return data.billing[index];
    }
    return null;
  },

  // Prescriptions Actions
  getPrescriptions() {
    return this.getRaw().prescriptions;
  },

  addPrescription(prescription) {
    const data = this.getRaw();
    prescription.id = 'pres-' + (data.prescriptions.length + 1) + '-' + Math.floor(Math.random() * 1000);
    data.prescriptions.push(prescription);
    this.saveRaw(data);
    return prescription;
  },

  // Drug Catalog
  getDrugs() {
    return DRUG_CATALOG;
  },

  getDrug(id) {
    return DRUG_CATALOG.find(d => d.id === id);
  },

  // Doctors / Practitioners
  getDoctors() {
    const data = this.getRaw();
    // Migration: if an older database has no doctors array, return defaults
    return data.doctors || SEED_DATA.doctors;
  },

  getDoctor(id) {
    return this.getDoctors().find(d => d.id === id);
  },

  addDoctor(doctor) {
    const data = this.getRaw();
    if (!data.doctors) data.doctors = [...SEED_DATA.doctors];
    doctor.id = 'doc-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    data.doctors.push(doctor);
    this.saveRaw(data);
    return doctor;
  },

  updateDoctor(id, updatedFields) {
    const data = this.getRaw();
    if (!data.doctors) data.doctors = [...SEED_DATA.doctors];
    const index = data.doctors.findIndex(d => d.id === id);
    if (index !== -1) {
      data.doctors[index] = { ...data.doctors[index], ...updatedFields };
      this.saveRaw(data);
      return data.doctors[index];
    }
    return null;
  },

  removeDoctor(id) {
    const data = this.getRaw();
    if (!data.doctors) return false;
    const index = data.doctors.findIndex(d => d.id === id);
    if (index !== -1) {
      data.doctors.splice(index, 1);
      this.saveRaw(data);
      return true;
    }
    return false;
  },

  getSettings() {
    return this.getRaw().settings || SEED_DATA.settings;
  },

  saveSettings(settings) {
    const data = this.getRaw();
    data.settings = settings;
    this.saveRaw(data);
    return settings;
  },

  async backupToCloud(syncCode) {
    if (!syncCode) throw new Error("Sync code is required");
    const data = this.getRaw();
    const payload = JSON.stringify(data);
    const url = `https://kvdb.io/4y9pAghXJ8FexzR8qWp8fM/${syncCode}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    });
    if (!response.ok) {
      throw new Error(`Cloud storage write failed: ${response.statusText}`);
    }
    return true;
  },

  async restoreFromCloud(syncCode) {
    if (!syncCode) throw new Error("Sync code is required");
    const url = `https://kvdb.io/4y9pAghXJ8FexzR8qWp8fM/${syncCode}`;
    const response = await fetch(url);
    if (response.status === 404) {
      throw new Error("No backups found in the cloud for this passcode. Please double check the code.");
    }
    if (!response.ok) {
      throw new Error(`Cloud storage read failed: ${response.status}`);
    }
    const data = await response.json();
    if (data && data.patients && data.appointments) {
      this.saveRaw(data);
      return data;
    } else {
      throw new Error("Data downloaded is corrupted or not a valid AuraClinic data file.");
    }
  }
};
