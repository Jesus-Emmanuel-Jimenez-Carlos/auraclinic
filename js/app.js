/* AuraClinic Full-Stack Event Orchestrator and Router */

import { Database, todayLocal } from './db.js';
import { Scheduler } from './scheduler.js';
import { EHR } from './ehr.js';
import { Billing, CPT_CODES } from './billing.js';
import { Prescriptions, calculateWeightDosage } from './prescriptions.js';

// Elements Cache
const elements = {
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  viewTitle: document.getElementById('view-title'),
  viewDesc: document.getElementById('view-desc'),
  securityAlertBar: document.getElementById('security-alert-bar'),
  securityAlertMsg: document.getElementById('security-alert-msg'),

  // Lock screen
  lockScreen: document.getElementById('lock-screen'),
  lockTitle: document.getElementById('lock-title'),
  lockHint: document.getElementById('lock-hint'),
  formSetup: document.getElementById('form-setup'),
  setupPassword: document.getElementById('setup-password'),
  setupPasswordConfirm: document.getElementById('setup-password-confirm'),
  setupError: document.getElementById('setup-error'),
  formUnlock: document.getElementById('form-unlock'),
  unlockPassword: document.getElementById('unlock-password'),
  unlockError: document.getElementById('unlock-error'),

  // Navigation Links
  navLinks: document.querySelectorAll('.nav-list a'),
  viewPanels: document.querySelectorAll('.view-panel'),

  // Dashboard Metrics
  valTotalPatients: document.getElementById('val-total-patients'),
  valTodayAppts: document.getElementById('val-today-appts'),
  valMonthlyRev: document.getElementById('val-monthly-rev'),
  valPendingBilling: document.getElementById('val-pending-billing'),
  tableDashboardAppts: document.querySelector('#table-dashboard-appts tbody'),
  systemAuditLog: document.getElementById('system-audit-log'),

  // Scheduler View
  formBookAppt: document.getElementById('form-book-appt'),
  formApptError: document.getElementById('form-appt-error'),
  apptPatient: document.getElementById('appt-patient'),
  apptDoctor: document.getElementById('appt-doctor'),
  apptDate: document.getElementById('appt-date'),
  apptTime: document.getElementById('appt-time'),
  apptDuration: document.getElementById('appt-duration'),
  apptReason: document.getElementById('appt-reason'),
  filterApptDate: document.getElementById('filter-appt-date'),
  tableSchedulerCalendar: document.querySelector('#table-scheduler-calendar tbody'),

  // Quick Action Modal
  btnQuickAppt: document.getElementById('btn-quick-appointment'),
  modalSchedulerPopup: document.getElementById('modal-scheduler-popup'),
  btnCloseModal: document.getElementById('btn-close-modal'),
  modalFormBook: document.getElementById('modal-form-book'),
  mApptPatient: document.getElementById('m-appt-patient'),
  mApptDoctor: document.getElementById('m-appt-doctor'),
  mApptDuration: document.getElementById('m-appt-duration'),
  modalConflictWarning: document.getElementById('modal-conflict-warning'),

  // EHR View
  formNewPatient: document.getElementById('form-new-patient'),
  patName: document.getElementById('pat-name'),
  patDob: document.getElementById('pat-dob'),
  patGender: document.getElementById('pat-gender'),
  patEmail: document.getElementById('pat-email'),
  patPhone: document.getElementById('pat-phone'),
  patAllergies: document.getElementById('pat-allergies'),
  patBlood: document.getElementById('pat-blood'),
  searchPatients: document.getElementById('search-patients'),
  tableEhrPatients: document.querySelector('#table-ehr-patients tbody'),

  // Patient History Modal
  modalPatientHistory: document.getElementById('modal-patient-history'),
  btnCloseHistModal: document.getElementById('btn-close-hist-modal'),
  histModalTitle: document.getElementById('hist-modal-title'),
  histPatientId: document.getElementById('hist-patient-id'),
  histPatName: document.getElementById('hist-pat-name'),
  histPatDob: document.getElementById('hist-pat-dob'),
  histPatAllergies: document.getElementById('hist-pat-allergies'),
  histPatBlood: document.getElementById('hist-pat-blood'),
  formAddHistory: document.getElementById('form-add-history'),
  histDiagnostic: document.getElementById('hist-diagnostic'),
  histTreatment: document.getElementById('hist-treatment'),
  histNotes: document.getElementById('hist-notes'),
  patientTimelineList: document.getElementById('patient-timeline-list'),

  // Billing View
  formNewInvoice: document.getElementById('form-new-invoice'),
  formInvoiceError: document.getElementById('form-invoice-error'),
  invPatient: document.getElementById('inv-patient'),
  invCptContainer: document.getElementById('inv-cpt-container'),
  invInsurance: document.getElementById('inv-insurance'),
  lblInvSubtotal: document.getElementById('lbl-inv-subtotal'),
  lblInvInsurance: document.getElementById('lbl-inv-insurance'),
  lblInvCopay: document.getElementById('lbl-inv-copay'),
  filterInvoiceStatus: document.getElementById('filter-invoice-status'),
  tableBillingLedger: document.querySelector('#table-billing-ledger tbody'),
  btnViewAllSched: document.getElementById('btn-view-all-sched'),

  // Prescription View
  formNewRx: document.getElementById('form-new-rx'),
  rxPatient: document.getElementById('rx-patient'),
  rxDrug: document.getElementById('rx-drug'),
  rxWeight: document.getElementById('rx-weight'),
  rxAllergyAlert: document.getElementById('rx-allergy-alert'),
  rxAllergyAlertMsg: document.getElementById('rx-allergy-alert-msg'),
  rxDosageCalcCard: document.getElementById('rx-dosage-calc-card'),
  rxCalcFormula: document.getElementById('rx-calc-formula'),
  rxCalcSuggested: document.getElementById('rx-calc-suggested'),
  rxDuration: document.getElementById('rx-duration'),
  rxDoctor: document.getElementById('rx-doctor'),
  rxNotes: document.getElementById('rx-notes'),
  rxOverrideBox: document.getElementById('rx-override-box'),
  rxOverrideCheck: document.getElementById('rx-override-check'),
  rxOverrideBy: document.getElementById('rx-override-by'),
  rxOverrideReason: document.getElementById('rx-override-reason'),
  rxWarnings: document.getElementById('rx-warnings'),
  tableRxArchive: document.querySelector('#table-rx-archive tbody'),

  // Print preview elements
  rxPrintPreviewCard: document.getElementById('rx-print-preview-card'),
  prxPatientName: document.getElementById('prx-patient-name'),
  prxPatientWeight: document.getElementById('prx-patient-weight'),
  prxDate: document.getElementById('prx-date'),
  prxProvider: document.getElementById('prx-provider'),
  prxDrugTitle: document.getElementById('prx-drug-title'),
  prxDosageDesc: document.getElementById('prx-dosage-desc'),
  prxDurationDesc: document.getElementById('prx-duration-desc'),
  prxInstructions: document.getElementById('prx-instructions'),

  // Settings & Backup Modal Elements
  userProfileBtn: document.getElementById('user-profile-btn'),
  modalSettingsPopup: document.getElementById('modal-settings-popup'),
  btnCloseSettingsModal: document.getElementById('btn-close-settings-modal'),
  settingsForm: document.getElementById('settings-form'),
  setClinicName: document.getElementById('set-clinic-name'),
  setDocName: document.getElementById('set-doc-name'),
  setDocRole: document.getElementById('set-doc-role'),
  setClinicAddress: document.getElementById('set-clinic-address'),
  setClinicContact: document.getElementById('set-clinic-contact'),
  btnExportBackup: document.getElementById('btn-export-backup'),
  btnImportBackup: document.getElementById('btn-import-backup'),
  fileImportBackup: document.getElementById('file-import-backup'),
  importPassword: document.getElementById('import-password'),
  settingsBackupStatus: document.getElementById('settings-backup-status'),

  // Practitioners View
  formAddDoctor: document.getElementById('form-add-doctor'),
  docName: document.getElementById('doc-name'),
  docSpecialty: document.getElementById('doc-specialty'),
  docPhone: document.getElementById('doc-phone'),
  docEmail: document.getElementById('doc-email'),
  docCountBadge: document.getElementById('doc-count-badge'),
  tableDoctorsRoster: document.querySelector('#table-doctors-roster tbody')
};

// --- DOM helpers (all user data is inserted via textContent, never innerHTML) ---
function el(tag, text, className) {
  const n = document.createElement(tag);
  if (text !== undefined && text !== null) n.textContent = text;
  if (className) n.className = className;
  return n;
}

function cell(text, strong = false) {
  const td = document.createElement('td');
  if (strong) {
    td.appendChild(el('strong', text));
  } else {
    td.textContent = text;
  }
  return td;
}

function emptyRow(colspan, message) {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = colspan;
  td.className = 'text-muted';
  td.style.textAlign = 'center';
  td.textContent = message;
  tr.appendChild(td);
  return tr;
}

function clearChildren(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

// Activity log (in-memory list of actions taken in this session)
let systemAudits = [];

// Logger Utility
function activityLog(actionMsg) {
  const time = new Date().toLocaleTimeString();
  const fullLog = `[${time}] ${actionMsg}`;
  systemAudits.unshift(fullLog);
  if (systemAudits.length > 25) systemAudits.pop();

  if (elements.systemAuditLog) {
    clearChildren(elements.systemAuditLog);
    for (const log of systemAudits) {
      elements.systemAuditLog.appendChild(el('div', log));
    }
  }
}

// Status banner (success or error, shown inline, no popups)
let alertTimer = null;
function showAlert(message, isError = false) {
  const bar = elements.securityAlertBar;
  if (!bar) return;
  elements.securityAlertMsg.textContent = message;
  bar.style.backgroundColor = isError ? 'var(--danger-bg)' : 'var(--success-bg)';
  bar.style.color = isError ? 'var(--danger-color)' : 'var(--success-color)';
  bar.style.display = 'flex';
  bar.style.opacity = '1';
  if (alertTimer) clearTimeout(alertTimer);
  alertTimer = setTimeout(() => {
    bar.style.opacity = '0';
    setTimeout(() => { bar.style.display = 'none'; }, 400);
  }, 5000);
}

function showSecurityAlert(message) {
  showAlert(message, false);
}

function showErrorAlert(message) {
  showAlert(message, true);
}

// Modal accessibility: Escape closes any open modal; focus moves into the
// modal when it opens.
function focusFirstInModal(overlay) {
  const target = overlay.querySelector('input, select, textarea, button:not(.btn-icon)') || overlay.querySelector('button');
  if (target) target.focus();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
  }
});

// Router Setup
elements.navLinks.forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const viewName = link.getAttribute('data-view');
    switchView(viewName);
  });
});

function switchView(viewName) {
  // Update nav highlight
  elements.navLinks.forEach(l => l.parentElement.classList.remove('active'));
  const activeLink = document.querySelector(`.nav-list a[data-view="${viewName}"]`);
  if (activeLink) activeLink.parentElement.classList.add('active');

  // Update view panel classes
  elements.viewPanels.forEach(p => p.classList.remove('active'));
  const activePanel = document.getElementById(`panel-${viewName}`);
  if (activePanel) activePanel.classList.add('active');

  // Update headers
  updateViewHeader(viewName);

  // Refresh UI data for that view
  refreshViewData(viewName);

  activityLog(`Accessed panel: ${viewName.toUpperCase()}`);
}

function updateViewHeader(viewName) {
  const headers = {
    dashboard: { title: 'Practice Dashboard', desc: 'Real-time practice analytics, metrics, and operations ledger.' },
    scheduler: { title: 'Smart Appointment Scheduler', desc: 'Secure practitioner appointment logs with instant conflict detection.' },
    ehr: { title: 'Electronic Health Records (EHR)', desc: 'Audit-ready medical histories, allergy lists, and clinical ledgers.' },
    billing: { title: 'Billing & Claims Center', desc: 'CPT billing code selectors, co-pay tracking, and invoice payments.' },
    prescriptions: { title: 'Prescription & Dosage Center', desc: 'Allergy checking, pediatric weight calculators, and print RX distribution.' },
    practitioners: { title: 'Practitioner Management', desc: 'Add, edit, and manage your clinic\'s medical professionals and specialists.' }
  };

  if (headers[viewName]) {
    elements.viewTitle.textContent = headers[viewName].title;
    elements.viewDesc.textContent = headers[viewName].desc;
  }
}

// Refresh Data Routers
function refreshViewData(viewName) {
  // Always update dropdowns because patients/doctors list might change
  populatePatientDropdowns();
  populateDoctorDropdowns();

  switch (viewName) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'scheduler':
      renderScheduler();
      break;
    case 'ehr':
      renderEhr();
      break;
    case 'billing':
      renderBilling();
      break;
    case 'prescriptions':
      renderPrescriptions();
      break;
    case 'practitioners':
      renderPractitioners();
      break;
  }
}

// Populate Patient Dropdowns
function populatePatientDropdowns() {
  const patients = Database.getPatients();
  const dropdowns = [elements.apptPatient, elements.mApptPatient, elements.invPatient, elements.rxPatient];

  dropdowns.forEach(drop => {
    if (!drop) return;
    const currentVal = drop.value;
    clearChildren(drop);
    for (const p of patients) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.name} (DOB: ${p.dob})`;
      drop.appendChild(opt);
    }
    if (currentVal) drop.value = currentVal;
  });
}

// Populate Doctor Dropdowns dynamically from Database
function populateDoctorDropdowns() {
  const doctors = Database.getDoctors();
  const dropdowns = [elements.apptDoctor, elements.mApptDoctor];

  dropdowns.forEach(drop => {
    if (!drop) return;
    const currentVal = drop.value;
    clearChildren(drop);
    for (const d of doctors) {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = `${d.name} (${d.specialty})`;
      drop.appendChild(opt);
    }
    if (currentVal) drop.value = currentVal;
  });
}

/* =========================================
   DASHBOARD IMPLEMENTATION
   ========================================= */
function renderDashboard() {
  const patients = Database.getPatients();
  const appointments = Database.getAppointments();
  const invoices = Database.getBillingInvoices();

  // Counts
  elements.valTotalPatients.textContent = patients.length;

  const todayStr = todayLocal();
  const todayAppts = appointments.filter(a => a.date === todayStr && a.status !== 'Cancelled');
  elements.valTodayAppts.textContent = todayAppts.length;

  // Revenue collected this month (paid invoices dated this month only)
  const monthPrefix = todayStr.slice(0, 7);
  const monthlyRevenue = invoices
    .filter(i => i.status === 'Paid' && i.date.startsWith(monthPrefix))
    .reduce((sum, i) => sum + i.coPay + i.insuranceCoverage, 0);
  elements.valMonthlyRev.textContent = `$${monthlyRevenue.toFixed(2)}`;

  const pendingBilling = invoices
    .filter(i => i.status === 'Pending')
    .reduce((sum, i) => sum + i.coPay, 0);
  elements.valPendingBilling.textContent = `$${pendingBilling.toFixed(2)}`;

  // Dashboard Today's Appointment Table
  clearChildren(elements.tableDashboardAppts);
  if (todayAppts.length === 0) {
    elements.tableDashboardAppts.appendChild(emptyRow(5, 'No appointments scheduled for today.'));
  } else {
    for (const apt of todayAppts) {
      const tr = document.createElement('tr');
      tr.appendChild(cell(apt.time, true));
      tr.appendChild(cell(apt.patientName));
      tr.appendChild(cell(apt.doctorName));
      tr.appendChild(cell(apt.reason));
      const statusTd = document.createElement('td');
      statusTd.appendChild(el('span', apt.status, 'badge badge-success'));
      tr.appendChild(statusTd);
      elements.tableDashboardAppts.appendChild(tr);
    }
  }
}

/* =========================================
   SCHEDULER IMPLEMENTATION
   ========================================= */
function renderScheduler() {
  const appointments = Database.getAppointments();
  const filterDate = elements.filterApptDate.value;

  let filtered = appointments;
  if (filterDate) {
    filtered = appointments.filter(a => a.date === filterDate);
  }

  // Sort by time
  filtered.sort((a, b) => a.time.localeCompare(b.time));

  clearChildren(elements.tableSchedulerCalendar);
  if (filtered.length === 0) {
    elements.tableSchedulerCalendar.appendChild(emptyRow(6, 'No reservations registered for this date.'));
  } else {
    for (const apt of filtered) {
      const tr = document.createElement('tr');
      const when = document.createElement('td');
      when.appendChild(el('strong', apt.date));
      when.appendChild(document.createTextNode(` at ${apt.time}`));
      tr.appendChild(when);
      tr.appendChild(cell(apt.patientName));
      tr.appendChild(cell(apt.doctorName));
      tr.appendChild(cell(`${apt.duration} min`));
      tr.appendChild(cell(apt.reason));
      const actionTd = document.createElement('td');
      if (apt.status === 'Scheduled') {
        const btn = el('button', 'Cancel', 'btn btn-secondary btn-sm btn-cancel-appt');
        btn.style.padding = '4px 8px';
        btn.style.fontSize = '0.75rem';
        btn.setAttribute('data-id', apt.id);
        btn.addEventListener('click', async () => {
          await Database.updateAppointmentStatus(apt.id, 'Cancelled');
          activityLog(`Cancelled appointment slot: ${apt.id}`);
          showSecurityAlert('Appointment Cancelled successfully.');
          renderScheduler();
          renderDashboard();
        });
        actionTd.appendChild(btn);
      } else {
        const span = el('span', apt.status, 'text-muted');
        span.style.fontSize = '0.75rem';
        span.style.fontStyle = 'italic';
        actionTd.appendChild(span);
      }
      tr.appendChild(actionTd);
      elements.tableSchedulerCalendar.appendChild(tr);
    }
  }
}

// Handle Scheduler Form Bookings
elements.formBookAppt.addEventListener('submit', async (e) => {
  e.preventDefault();
  const patientId = elements.apptPatient.value;
  const patient = Database.getPatient(patientId);
  const docSelect = elements.apptDoctor;
  const docName = docSelect.options[docSelect.selectedIndex].text;

  const aptData = {
    patientId,
    patientName: patient.name,
    doctorId: docSelect.value,
    doctorName: docName,
    date: elements.apptDate.value,
    time: elements.apptTime.value,
    duration: parseInt(elements.apptDuration.value, 10),
    reason: elements.apptReason.value
  };

  const booking = await Scheduler.bookAppointment(aptData);
  if (booking.success) {
    elements.formApptError.style.display = 'none';
    activityLog(`Scheduled appointment for ${patient.name} on ${aptData.date} at ${aptData.time}`);
    showSecurityAlert('Appointment scheduled successfully.');
    elements.formBookAppt.reset();
    renderScheduler();
  } else {
    activityLog(`FAIL: Scheduling conflict for ${patient.name} with ${docName}`);
    elements.formApptError.textContent = booking.error;
    elements.formApptError.style.display = 'block';
  }
});

// Modal Actions
elements.btnQuickAppt.addEventListener('click', () => {
  elements.modalSchedulerPopup.classList.add('active');
  focusFirstInModal(elements.modalSchedulerPopup);
});

elements.btnCloseModal.addEventListener('click', () => {
  elements.modalSchedulerPopup.classList.remove('active');
  elements.modalConflictWarning.style.display = 'none';
});

// Modal booking submit
elements.modalFormBook.addEventListener('submit', async (e) => {
  e.preventDefault();
  const patientId = elements.mApptPatient.value;
  const patient = Database.getPatient(patientId);
  const docSelect = elements.mApptDoctor;

  const aptData = {
    patientId,
    patientName: patient.name,
    doctorId: docSelect.value,
    doctorName: docSelect.options[docSelect.selectedIndex].text,
    date: document.getElementById('m-appt-date').value,
    time: document.getElementById('m-appt-time').value,
    duration: parseInt(elements.mApptDuration.value, 10),
    reason: document.getElementById('m-appt-reason').value
  };

  const booking = await Scheduler.bookAppointment(aptData);
  if (booking.success) {
    activityLog(`Scheduled appt (Modal) for ${patient.name} on ${aptData.date} at ${aptData.time}`);
    showSecurityAlert('Appointment scheduled successfully.');
    elements.modalFormBook.reset();
    elements.modalSchedulerPopup.classList.remove('active');
    renderScheduler();
    renderDashboard();
  } else {
    elements.modalConflictWarning.textContent = booking.error;
    elements.modalConflictWarning.style.display = 'block';
  }
});

/* =========================================
   EHR RECORDS IMPLEMENTATION
   ========================================= */
function renderEhr() {
  const patients = Database.getPatients();
  const query = elements.searchPatients.value.toLowerCase().trim();

  let filtered = patients;
  if (query) {
    filtered = patients.filter(p =>
      p.name.toLowerCase().includes(query) ||
      (p.email || '').toLowerCase().includes(query) ||
      (p.allergies || []).some(a => a.toLowerCase().includes(query))
    );
  }

  clearChildren(elements.tableEhrPatients);
  if (filtered.length === 0) {
    elements.tableEhrPatients.appendChild(emptyRow(6, 'No matching patient records found.'));
  } else {
    for (const pat of filtered) {
      const tr = document.createElement('tr');
      tr.appendChild(cell(pat.id, true));
      tr.appendChild(cell(pat.name));
      tr.appendChild(cell(`${getAge(pat.dob)} / ${pat.gender}`));
      const allergyTd = document.createElement('td');
      if ((pat.allergies || []).length > 0) {
        for (const a of pat.allergies) {
          const badge = el('span', a, 'badge badge-danger');
          badge.style.marginRight = '2px';
          allergyTd.appendChild(badge);
        }
      } else {
        const none = el('span', 'None', 'text-muted');
        none.style.fontSize = '0.75rem';
        allergyTd.appendChild(none);
      }
      tr.appendChild(allergyTd);
      const bloodTd = document.createElement('td');
      bloodTd.appendChild(el('span', pat.bloodType, 'badge badge-info'));
      tr.appendChild(bloodTd);
      const actionTd = document.createElement('td');
      const btn = el('button', 'View File', 'btn btn-secondary btn-sm btn-view-history');
      btn.style.padding = '4px 8px';
      btn.style.fontSize = '0.75rem';
      btn.setAttribute('data-id', pat.id);
      btn.addEventListener('click', () => openHistoryModal(pat.id));
      actionTd.appendChild(btn);
      tr.appendChild(actionTd);
      elements.tableEhrPatients.appendChild(tr);
    }
  }
}

function getAge(dobStr) {
  const birth = new Date(dobStr);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// Add New Patient Form
elements.formNewPatient.addEventListener('submit', async (e) => {
  e.preventDefault();
  const allergiesArray = elements.patAllergies.value
    .split(',')
    .map(a => a.trim())
    .filter(a => a.length > 0);

  const patient = {
    name: elements.patName.value,
    dob: elements.patDob.value,
    gender: elements.patGender.value,
    email: elements.patEmail.value,
    phone: elements.patPhone.value,
    allergies: allergiesArray,
    bloodType: elements.patBlood.value,
    history: []
  };

  const saved = await Database.addPatient(patient);
  activityLog(`Created new patient chart: ${saved.name} (Code: ${saved.id})`);
  showSecurityAlert('New EHR Patient Chart registered.');
  elements.formNewPatient.reset();
  renderEhr();
  populatePatientDropdowns();
});

// Patient History Modal Operations
function openHistoryModal(patientId) {
  const patient = Database.getPatient(patientId);
  if (!patient) return;

  elements.histPatientId.value = patient.id;
  elements.histPatName.textContent = patient.name;
  elements.histPatDob.textContent = `${patient.dob} (Age ${getAge(patient.dob)})`;
  elements.histPatBlood.textContent = patient.bloodType;

  clearChildren(elements.histPatAllergies);
  if ((patient.allergies || []).length > 0) {
    for (const a of patient.allergies) {
      elements.histPatAllergies.appendChild(el('span', a, 'badge badge-danger'));
      elements.histPatAllergies.appendChild(document.createTextNode(' '));
    }
  } else {
    elements.histPatAllergies.appendChild(el('span', 'No Known Drug Allergies', 'text-muted'));
  }

  renderHistoryTimeline(patient);
  elements.modalPatientHistory.classList.add('active');
  focusFirstInModal(elements.modalPatientHistory);
}

elements.btnCloseHistModal.addEventListener('click', () => {
  elements.modalPatientHistory.classList.remove('active');
  elements.formAddHistory.reset();
});

function renderHistoryTimeline(patient) {
  const history = patient.history || [];

  clearChildren(elements.patientTimelineList);
  if (history.length === 0) {
    const msg = el('div', 'No past clinical entries registered.', 'text-muted');
    msg.style.fontSize = '0.8125rem';
    msg.style.fontStyle = 'italic';
    elements.patientTimelineList.appendChild(msg);
  } else {
    // Sort timeline descending by date
    const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
    for (const h of sorted) {
      const entry = document.createElement('div');
      entry.style.borderLeft = '3px solid var(--primary)';
      entry.style.paddingLeft = '12px';
      entry.style.marginBottom = '8px';
      entry.style.fontSize = '0.8125rem';

      const header = document.createElement('div');
      header.style.fontWeight = 'var(--weight-semibold)';
      header.style.color = 'var(--text-primary)';
      header.style.display = 'flex';
      header.style.justifyContent = 'space-between';
      header.appendChild(el('span', h.diagnostic));
      const dateSpan = el('span', h.date);
      dateSpan.style.fontWeight = 'normal';
      dateSpan.style.color = 'var(--text-muted)';
      dateSpan.style.fontSize = '0.75rem';
      header.appendChild(dateSpan);
      entry.appendChild(header);

      const tx = document.createElement('div');
      tx.style.color = 'var(--text-secondary)';
      tx.style.marginTop = '2px';
      tx.appendChild(el('strong', 'Tx Plan: '));
      tx.appendChild(document.createTextNode(h.treatment));
      entry.appendChild(tx);

      if (h.notes) {
        const notes = document.createElement('div');
        notes.className = 'text-muted';
        notes.style.marginTop = '2px';
        notes.style.fontSize = '0.75rem';
        notes.appendChild(el('strong', 'Notes: '));
        notes.appendChild(document.createTextNode(h.notes));
        entry.appendChild(notes);
      }

      elements.patientTimelineList.appendChild(entry);
    }
  }
}

// Append History Entry Form
elements.formAddHistory.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = elements.histPatientId.value;
  const entry = {
    diagnostic: elements.histDiagnostic.value,
    treatment: elements.histTreatment.value,
    notes: elements.histNotes.value
  };

  const updated = await EHR.addClinicalHistory(id, entry);
  if (updated) {
    activityLog(`Appended Consultation diagnosis for: ${updated.name}`);
    showSecurityAlert('Clinical entry appended successfully.');
    elements.formAddHistory.reset();
    renderHistoryTimeline(updated);
  }
});

// Search Patient Live Trigger
elements.searchPatients.addEventListener('input', renderEhr);

/* =========================================
   BILLING IMPLEMENTATION
   ========================================= */
// Populate check list in invoice creator
function initBillingFormCPT() {
  const codes = Billing.getCptCatalog();
  clearChildren(elements.invCptContainer);
  for (const key of Object.keys(codes)) {
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '8px';
    label.style.fontSize = '0.8125rem';
    label.style.cursor = 'pointer';
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.name = 'cpt-codes';
    chk.value = key;
    chk.className = 'billing-cpt-check';
    chk.addEventListener('change', updateInvoiceCalculationPreview);
    label.appendChild(chk);
    const span = document.createElement('span');
    span.appendChild(el('strong', key));
    span.appendChild(document.createTextNode(` - ${codes[key].description} ($${codes[key].cost.toFixed(2)})`));
    label.appendChild(span);
    elements.invCptContainer.appendChild(label);
  }

  elements.invInsurance.addEventListener('input', updateInvoiceCalculationPreview);
}

function updateInvoiceCalculationPreview() {
  const selectedCpt = Array.from(document.querySelectorAll('.billing-cpt-check:checked')).map(c => c.value);
  const insValue = parseFloat(elements.invInsurance.value) || 0;

  const codes = Billing.getCptCatalog();
  const services = selectedCpt.map(key => codes[key]);

  const subtotal = services.reduce((sum, s) => sum + s.cost, 0);
  const copay = Math.max(0, subtotal - insValue);

  elements.lblInvSubtotal.textContent = `$${subtotal.toFixed(2)}`;
  elements.lblInvInsurance.textContent = `-$${insValue.toFixed(2)}`;
  elements.lblInvCopay.textContent = `$${copay.toFixed(2)}`;
}

const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Bank Transfer', 'Insurance'];

function renderBilling() {
  const invoices = Database.getBillingInvoices();
  const statusFilter = elements.filterInvoiceStatus.value;

  let filtered = invoices;
  if (statusFilter !== 'All') {
    filtered = invoices.filter(i => i.status === statusFilter);
  }

  clearChildren(elements.tableBillingLedger);
  if (filtered.length === 0) {
    elements.tableBillingLedger.appendChild(emptyRow(8, 'No transaction statements listed.'));
  } else {
    for (const inv of filtered) {
      const tr = document.createElement('tr');
      tr.appendChild(cell(inv.id, true));
      tr.appendChild(cell(inv.patientName));
      tr.appendChild(cell(inv.date));
      tr.appendChild(cell(`$${inv.subtotal.toFixed(2)}`));
      tr.appendChild(cell(`$${inv.insuranceCoverage.toFixed(2)}`));
      tr.appendChild(cell(`$${inv.coPay.toFixed(2)}`, true));
      const statusTd = document.createElement('td');
      statusTd.appendChild(el('span', inv.status, `badge ${inv.status === 'Paid' ? 'badge-success' : 'badge-warning'}`));
      tr.appendChild(statusTd);
      const actionTd = document.createElement('td');
      if (inv.status === 'Pending') {
        const btn = el('button', 'Settle', 'btn btn-primary btn-sm btn-settle-invoice');
        btn.style.padding = '4px 8px';
        btn.style.fontSize = '0.75rem';
        btn.setAttribute('data-id', inv.id);
        btn.addEventListener('click', () => {
          // Ask for the payment method inline (never assume one).
          clearChildren(actionTd);
          const select = document.createElement('select');
          select.className = 'form-select';
          select.style.fontSize = '0.75rem';
          select.style.padding = '4px';
          for (const m of PAYMENT_METHODS) {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            select.appendChild(opt);
          }
          const confirmBtn = el('button', 'Confirm', 'btn btn-primary btn-sm');
          confirmBtn.style.padding = '4px 8px';
          confirmBtn.style.fontSize = '0.75rem';
          confirmBtn.style.marginLeft = '4px';
          confirmBtn.addEventListener('click', async () => {
            await Billing.processPayment(inv.id, select.value);
            activityLog(`Settled pending invoice: ${inv.id} (${select.value})`);
            showSecurityAlert('Invoice settled successfully.');
            renderBilling();
            renderDashboard();
          });
          actionTd.appendChild(select);
          actionTd.appendChild(confirmBtn);
        });
        actionTd.appendChild(btn);
      } else {
        const span = el('span', inv.paymentMethod, 'text-muted');
        span.style.fontSize = '0.75rem';
        span.style.fontStyle = 'italic';
        actionTd.appendChild(span);
      }
      tr.appendChild(actionTd);
      elements.tableBillingLedger.appendChild(tr);
    }
  }
}

// Generate Invoice Form submit
elements.formNewInvoice.addEventListener('submit', async (e) => {
  e.preventDefault();
  const patientId = elements.invPatient.value;
  const patient = Database.getPatient(patientId);
  const selectedCpt = Array.from(document.querySelectorAll('.billing-cpt-check:checked')).map(c => c.value);
  const insuranceCover = parseFloat(elements.invInsurance.value) || 0;

  if (selectedCpt.length === 0) {
    elements.formInvoiceError.textContent = 'Please select at least one treatment code.';
    elements.formInvoiceError.style.display = 'block';
    return;
  }

  elements.formInvoiceError.style.display = 'none';
  const saved = await Billing.createInvoice(patientId, patient.name, selectedCpt, insuranceCover);
  activityLog(`Generated Invoice ${saved.id} for ${patient.name} (Co-Pay: $${saved.coPay.toFixed(2)})`);
  showSecurityAlert('Patient billing statement created.');

  elements.formNewInvoice.reset();
  document.querySelectorAll('.billing-cpt-check').forEach(chk => { chk.checked = false; });
  updateInvoiceCalculationPreview();
  renderBilling();
  renderDashboard();
});

// View Full Scheduler Redirect
elements.btnViewAllSched.addEventListener('click', () => {
  switchView('scheduler');
});

/* =========================================
   PRESCRIPTIONS IMPLEMENTATION
   ========================================= */
function initPrescriptionForm() {
  const drugs = Database.getDrugs();
  clearChildren(elements.rxDrug);
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = '-- Choose Medication --';
  elements.rxDrug.appendChild(placeholder);
  for (const d of drugs) {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.name} (${d.type})`;
    elements.rxDrug.appendChild(opt);
  }

  // Live update checks
  elements.rxDrug.addEventListener('change', checkLivePrescriptionSafety);
  elements.rxPatient.addEventListener('change', checkLivePrescriptionSafety);
  elements.rxWeight.addEventListener('input', checkLivePrescriptionSafety);
}

function checkLivePrescriptionSafety() {
  const drugId = elements.rxDrug.value;
  const patientId = elements.rxPatient.value;
  const weight = elements.rxWeight.value;

  if (!drugId || !patientId) {
    elements.rxAllergyAlert.style.display = 'none';
    elements.rxDosageCalcCard.style.display = 'none';
    return;
  }

  // 1. Evaluate allergy safety
  const audit = EHR.evaluateAllergies(patientId, drugId);
  if (audit.hasConflict) {
    clearChildren(elements.rxAllergyAlertMsg);
    for (const m of audit.matches) {
      elements.rxAllergyAlertMsg.appendChild(el('div', m));
    }
    elements.rxAllergyAlert.style.display = 'flex';
  } else {
    elements.rxAllergyAlert.style.display = 'none';
  }

  // 2. Perform live clinical dosage guidance
  if (weight) {
    const patient = Database.getPatient(patientId);
    const ageYears = patient ? getAge(patient.dob) : null;
    const calc = calculateWeightDosage(weight, drugId, ageYears);
    if (calc.success) {
      elements.rxCalcFormula.textContent = calc.formula;
      elements.rxCalcSuggested.textContent = calc.text;
      elements.rxDosageCalcCard.style.display = 'block';
    } else {
      elements.rxDosageCalcCard.style.display = 'none';
    }
  } else {
    elements.rxDosageCalcCard.style.display = 'none';
  }
}

function renderPrescriptions() {
  const rxs = Database.getPrescriptions();

  clearChildren(elements.tableRxArchive);
  if (rxs.length === 0) {
    elements.tableRxArchive.appendChild(emptyRow(5, 'No prescription forms issued.'));
  } else {
    for (const rx of rxs) {
      const tr = document.createElement('tr');
      tr.appendChild(cell(rx.date, true));
      tr.appendChild(cell(rx.patientName));
      tr.appendChild(cell(rx.drugName));
      tr.appendChild(cell(rx.dosage));
      const actionTd = document.createElement('td');
      const btn = el('button', 'Load Rx Form', 'btn btn-secondary btn-sm btn-print-rx');
      btn.style.padding = '4px 8px';
      btn.style.fontSize = '0.75rem';
      btn.setAttribute('data-id', rx.id);
      btn.addEventListener('click', () => loadPrintRxForm(rx.id));
      actionTd.appendChild(btn);
      tr.appendChild(actionTd);
      elements.tableRxArchive.appendChild(tr);
    }
  }
}

function loadPrintRxForm(rxId) {
  const rxs = Database.getPrescriptions();
  const rx = rxs.find(r => r.id === rxId);
  if (!rx) return;

  elements.prxPatientName.textContent = rx.patientName;
  elements.prxPatientWeight.textContent = rx.weightKg ? `${rx.weightKg} kg` : 'N/A';
  elements.prxDate.textContent = rx.date;
  elements.prxProvider.textContent = rx.doctorName;
  elements.prxDrugTitle.textContent = rx.drugName;
  elements.prxDosageDesc.textContent = rx.dosage;
  elements.prxDurationDesc.textContent = rx.duration;
  elements.prxInstructions.textContent = rx.notes;

  elements.rxPrintPreviewCard.style.display = 'block';
  elements.rxPrintPreviewCard.scrollIntoView({ behavior: 'smooth' });
  activityLog(`Loaded print preview form for: RX ${rxId}`);
}

function showRxWarnings(warnings) {
  clearChildren(elements.rxWarnings);
  if (!warnings || warnings.length === 0) {
    elements.rxWarnings.style.display = 'none';
    return;
  }
  for (const w of warnings) {
    const div = el('div', w);
    div.style.marginTop = '4px';
    elements.rxWarnings.appendChild(div);
  }
  elements.rxWarnings.style.display = 'block';
}

elements.formNewRx.addEventListener('submit', async (e) => {
  e.preventDefault();
  const patientId = elements.rxPatient.value;
  const patient = Database.getPatient(patientId);
  const drugId = elements.rxDrug.value;
  const weight = elements.rxWeight.value ? parseFloat(elements.rxWeight.value) : null;

  const rxData = {
    patientId,
    patientName: patient.name,
    doctorName: elements.rxDoctor.value,
    drugId,
    weightKg: weight,
    duration: elements.rxDuration.value,
    notes: elements.rxNotes.value
  };

  // If the prescriber confirmed an allergy override, attach the record.
  if (elements.rxOverrideCheck.checked) {
    rxData.overrideConfirmed = true;
    rxData.overrideBy = elements.rxOverrideBy.value.trim();
    rxData.overrideReason = elements.rxOverrideReason.value.trim();
  }

  const issue = await Prescriptions.issuePrescription(rxData);
  if (issue.success) {
    activityLog(`Issued prescription for ${patient.name}: ${issue.prescription.drugName}`);
    showSecurityAlert('Prescription issued to EHR.');
    showRxWarnings(issue.warnings);

    elements.formNewRx.reset();
    elements.rxAllergyAlert.style.display = 'none';
    elements.rxDosageCalcCard.style.display = 'none';
    elements.rxOverrideBox.style.display = 'none';
    elements.rxOverrideCheck.checked = false;

    renderPrescriptions();
    loadPrintRxForm(issue.prescription.id);
  } else if (issue.blocked) {
    // Allergy conflict is a hard block: show the override form.
    activityLog(`BLOCKED prescription for ${patient.name}: allergy conflict`);
    clearChildren(elements.rxAllergyAlertMsg);
    for (const m of issue.warnings || []) {
      elements.rxAllergyAlertMsg.appendChild(el('div', m));
    }
    elements.rxAllergyAlert.style.display = 'flex';
    elements.rxOverrideBox.style.display = 'block';
    showErrorAlert('Allergy conflict: this prescription is blocked. A recorded override by the prescriber is required.');
  } else {
    showErrorAlert(`Error: ${issue.error}`);
  }
});

/* =========================================
   THEME SWITCHER IMPLEMENTATION
   ========================================= */
const currentTheme = localStorage.getItem('auraclinic_theme') || 'light';
document.documentElement.setAttribute('data-theme', currentTheme);

elements.themeToggleBtn.addEventListener('click', () => {
  const theme = document.documentElement.getAttribute('data-theme');
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', nextTheme);
  localStorage.setItem('auraclinic_theme', nextTheme);
  activityLog(`Switched UI theme to ${nextTheme.toUpperCase()}`);
});

/* =========================================
   CLINIC PROFILE SETTINGS & LOCAL BACKUP
   ========================================= */
function applySettings() {
  const settings = Database.getSettings();

  const profileName = document.getElementById('profile-user-name');
  const profileRole = document.getElementById('profile-user-role');
  const avatarInitials = document.getElementById('avatar-initials');
  const brandName = document.getElementById('brand-name');
  const brandLogo = document.getElementById('brand-logo');

  const prxClinicName = document.getElementById('prx-clinic-name');
  const prxClinicAddress = document.getElementById('prx-clinic-address');
  const prxClinicContact = document.getElementById('prx-clinic-contact');

  if (profileName) profileName.textContent = settings.doctorName;
  if (profileRole) profileRole.textContent = settings.doctorRole;
  if (brandName) brandName.textContent = settings.clinicName;

  if (avatarInitials) {
    const initials = settings.doctorName.split(' ').map(n => n[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
    avatarInitials.textContent = initials || 'AC';
  }
  if (brandLogo) {
    brandLogo.textContent = settings.clinicName[0].toUpperCase();
  }

  if (prxClinicName) prxClinicName.textContent = settings.clinicName.toUpperCase();
  if (prxClinicAddress) prxClinicAddress.textContent = settings.clinicAddress;
  if (prxClinicContact) prxClinicContact.textContent = settings.clinicContact;

  const defaultRxDoctor = document.getElementById('rx-doctor');
  if (defaultRxDoctor) defaultRxDoctor.value = settings.doctorName;
}

// Open Settings
if (elements.userProfileBtn) {
  elements.userProfileBtn.addEventListener('click', () => {
    const settings = Database.getSettings();
    elements.setClinicName.value = settings.clinicName;
    elements.setDocName.value = settings.doctorName;
    elements.setDocRole.value = settings.doctorRole;
    elements.setClinicAddress.value = settings.clinicAddress;
    elements.setClinicContact.value = settings.clinicContact;

    elements.settingsBackupStatus.style.display = 'none';
    elements.modalSettingsPopup.classList.add('active');
    focusFirstInModal(elements.modalSettingsPopup);
  });
}

// Close Settings
if (elements.btnCloseSettingsModal) {
  elements.btnCloseSettingsModal.addEventListener('click', () => {
    elements.modalSettingsPopup.classList.remove('active');
  });
}

// Save Settings Form
if (elements.settingsForm) {
  elements.settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const settings = {
      clinicName: elements.setClinicName.value,
      doctorName: elements.setDocName.value,
      doctorRole: elements.setDocRole.value,
      clinicAddress: elements.setClinicAddress.value,
      clinicContact: elements.setClinicContact.value
    };

    await Database.saveSettings(settings);
    applySettings();

    activityLog('Updated clinic profile customization details.');
    showSecurityAlert('Clinic profile updated successfully.');
    elements.modalSettingsPopup.classList.remove('active');
  });
}

function setBackupStatus(message, isError = false) {
  const status = elements.settingsBackupStatus;
  status.className = isError ? 'alert alert-danger' : 'alert alert-success';
  status.style.backgroundColor = isError ? 'var(--danger-bg)' : 'var(--success-bg)';
  status.style.color = isError ? 'var(--danger-color)' : 'var(--success-color)';
  status.textContent = message;
  status.style.display = 'block';
}

// Export encrypted local backup file
if (elements.btnExportBackup) {
  elements.btnExportBackup.addEventListener('click', () => {
    try {
      const blobText = Database.exportBackup();
      const blob = new Blob([blobText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `auraclinic-backup-${todayLocal()}.aura`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      activityLog('Exported encrypted local backup file.');
      setBackupStatus('Backup downloaded. Keep this file safe: it is encrypted with your password and is the only copy outside this browser.');
    } catch (err) {
      activityLog(`Backup export FAIL: ${err.message}`);
      setBackupStatus(`Export failed: ${err.message}`, true);
    }
  });
}

// Import encrypted local backup file
if (elements.btnImportBackup) {
  elements.btnImportBackup.addEventListener('click', () => {
    elements.fileImportBackup.click();
  });
}

if (elements.fileImportBackup) {
  elements.fileImportBackup.addEventListener('change', async () => {
    const file = elements.fileImportBackup.files[0];
    if (!file) return;
    const password = elements.importPassword.value;
    if (!password) {
      setBackupStatus('Enter the password of the backup file to import it.', true);
      return;
    }
    setBackupStatus('Importing backup...', false);
    try {
      const text = await file.text();
      await Database.importBackup(text, password);
      applySettings();
      refreshViewData('dashboard');
      activityLog('Imported encrypted local backup file.');
      setBackupStatus('Backup imported successfully. Local data was replaced by the backup.');
      showSecurityAlert('Backup imported successfully.');
    } catch (err) {
      activityLog(`Backup import FAIL: ${err.message}`);
      setBackupStatus(`Import failed: ${err.message}`, true);
    } finally {
      elements.fileImportBackup.value = '';
    }
  });
}

/* =========================================
   PRACTITIONERS MANAGEMENT IMPLEMENTATION
   ========================================= */
function renderPractitioners() {
  const doctors = Database.getDoctors();

  elements.docCountBadge.textContent = `${doctors.length} practitioner${doctors.length !== 1 ? 's' : ''}`;

  clearChildren(elements.tableDoctorsRoster);
  if (doctors.length === 0) {
    elements.tableDoctorsRoster.appendChild(emptyRow(6, 'No practitioners registered. Use the form to add your first doctor.'));
  } else {
    for (const doc of doctors) {
      const tr = document.createElement('tr');
      tr.appendChild(cell(doc.id, true));
      tr.appendChild(cell(doc.name));
      tr.appendChild(cell(doc.specialty));
      tr.appendChild(cell(doc.phone || '—'));
      tr.appendChild(cell(doc.email || '—'));
      const actionTd = document.createElement('td');
      const btn = el('button', 'Remove', 'btn btn-secondary btn-sm btn-remove-doc');
      btn.style.padding = '4px 8px';
      btn.style.fontSize = '0.75rem';
      btn.setAttribute('data-id', doc.id);
      btn.addEventListener('click', async () => {
        // Two-step inline confirmation (no popup dialogs).
        if (btn.getAttribute('data-armed') !== 'true') {
          btn.setAttribute('data-armed', 'true');
          btn.textContent = 'Click again to confirm';
          setTimeout(() => {
            btn.setAttribute('data-armed', 'false');
            btn.textContent = 'Remove';
          }, 5000);
          return;
        }
        const res = await Database.removeDoctor(doc.id);
        if (res.success) {
          activityLog(`Removed practitioner: ${doc.name}`);
          showSecurityAlert('Practitioner removed from roster.');
          renderPractitioners();
          populateDoctorDropdowns();
        } else {
          activityLog(`FAIL: Could not remove practitioner ${doc.name}: ${res.error}`);
          showErrorAlert(res.error);
          renderPractitioners();
        }
      });
      actionTd.appendChild(btn);
      tr.appendChild(actionTd);
      elements.tableDoctorsRoster.appendChild(tr);
    }
  }
}

// Add Doctor Form
if (elements.formAddDoctor) {
  elements.formAddDoctor.addEventListener('submit', async (e) => {
    e.preventDefault();
    const doctor = {
      name: elements.docName.value,
      specialty: elements.docSpecialty.value,
      phone: elements.docPhone.value,
      email: elements.docEmail.value
    };

    const saved = await Database.addDoctor(doctor);
    activityLog(`Registered new practitioner: ${saved.name} (${saved.specialty})`);
    showSecurityAlert(`Practitioner ${saved.name} added to roster.`);
    elements.formAddDoctor.reset();
    renderPractitioners();
    populateDoctorDropdowns();
  });
}

/* =========================================
   LOCK SCREEN & INITIALIZATION
   ========================================= */
function initializeApp() {
  applySettings();
  populatePatientDropdowns();
  populateDoctorDropdowns();
  initBillingFormCPT();
  initPrescriptionForm();
  refreshViewData('dashboard');
  activityLog('AuraClinic started.');
  if (Database.lastLoadError === 'corrupt') {
    showErrorAlert('The stored data was damaged and was restored from the built-in demo data. Please re-enter any records that are missing.');
  }
}

async function unlockWithPassword(password, errorEl) {
  try {
    await Database.init(password);
    elements.lockScreen.style.display = 'none';
    initializeApp();
    return true;
  } catch (err) {
    errorEl.textContent = err.message === 'Incorrect password.'
      ? 'Incorrect password. Please try again.'
      : `Could not open the database: ${err.message}`;
    errorEl.style.display = 'block';
    return false;
  }
}

function boot() {
  const hasData = Database.hasStoredData();
  elements.lockScreen.style.display = 'flex';
  if (hasData) {
    elements.lockTitle.textContent = 'Welcome back to AuraClinic';
    elements.lockHint.textContent = 'Enter your password to unlock the clinic database.';
    elements.formSetup.style.display = 'none';
    elements.formUnlock.style.display = 'block';
    elements.unlockPassword.focus();
  } else {
    elements.lockTitle.textContent = 'Set up AuraClinic';
    elements.lockHint.textContent = 'This is the first use on this browser. Create a password to encrypt the clinic database. Keep it safe: without it, the data cannot be recovered.';
    elements.formSetup.style.display = 'block';
    elements.formUnlock.style.display = 'none';
    elements.setupPassword.focus();
  }
}

elements.formSetup.addEventListener('submit', async (e) => {
  e.preventDefault();
  const pw = elements.setupPassword.value;
  const confirmPw = elements.setupPasswordConfirm.value;
  if (pw.length < 8) {
    elements.setupError.textContent = 'The password must be at least 8 characters long.';
    elements.setupError.style.display = 'block';
    return;
  }
  if (pw !== confirmPw) {
    elements.setupError.textContent = 'The passwords do not match.';
    elements.setupError.style.display = 'block';
    return;
  }
  elements.setupError.style.display = 'none';
  await unlockWithPassword(pw, elements.setupError);
});

elements.formUnlock.addEventListener('submit', async (e) => {
  e.preventDefault();
  elements.unlockError.style.display = 'none';
  const ok = await unlockWithPassword(elements.unlockPassword.value, elements.unlockError);
  if (!ok) elements.unlockPassword.value = '';
});

boot();
