/* AuraClinic Full-Stack Event Orchestrator and Router */

import { Database } from './db.js';
import { Scheduler } from './scheduler.js';
import { EHR, calculateBMI } from './ehr.js';
import { Billing, CPT_CODES } from './billing.js';
import { Prescriptions, calculateWeightDosage } from './prescriptions.js';

// Elements Cache
const elements = {
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  viewTitle: document.getElementById('view-title'),
  viewDesc: document.getElementById('view-desc'),
  securityAlertBar: document.getElementById('security-alert-bar'),
  securityAlertMsg: document.getElementById('security-alert-msg'),
  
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

  // Settings & Sync Modal Elements
  userProfileBtn: document.getElementById('user-profile-btn'),
  modalSettingsPopup: document.getElementById('modal-settings-popup'),
  btnCloseSettingsModal: document.getElementById('btn-close-settings-modal'),
  settingsForm: document.getElementById('settings-form'),
  setClinicName: document.getElementById('set-clinic-name'),
  setDocName: document.getElementById('set-doc-name'),
  setDocRole: document.getElementById('set-doc-role'),
  setClinicAddress: document.getElementById('set-clinic-address'),
  setClinicContact: document.getElementById('set-clinic-contact'),
  setSyncCode: document.getElementById('set-sync-code'),
  btnCloudRestore: document.getElementById('btn-cloud-restore'),
  btnCloudBackup: document.getElementById('btn-cloud-backup'),
  settingsSyncStatus: document.getElementById('settings-sync-status'),

  // Practitioners View
  formAddDoctor: document.getElementById('form-add-doctor'),
  docName: document.getElementById('doc-name'),
  docSpecialty: document.getElementById('doc-specialty'),
  docPhone: document.getElementById('doc-phone'),
  docEmail: document.getElementById('doc-email'),
  docCountBadge: document.getElementById('doc-count-badge'),
  tableDoctorsRoster: document.querySelector('#table-doctors-roster tbody')
};

// Global audit list
let systemAudits = [];

// Init Database
Database.init();

// Logger Utility
function auditLog(actionMsg) {
  const time = new Date().toLocaleTimeString();
  const fullLog = `[${time}] ${actionMsg}`;
  systemAudits.unshift(fullLog);
  if (systemAudits.length > 25) systemAudits.pop();
  
  if (elements.systemAuditLog) {
    elements.systemAuditLog.innerHTML = systemAudits.map(log => `<div>${log}</div>`).join('');
  }
}

// Security Audit Alerts
function showSecurityAlert(message) {
  elements.securityAlertMsg.textContent = message;
  elements.securityAlertBar.style.display = 'flex';
  setTimeout(() => {
    elements.securityAlertBar.style.opacity = '1';
  }, 10);
  
  setTimeout(() => {
    elements.securityAlertBar.style.opacity = '0';
    setTimeout(() => {
      elements.securityAlertBar.style.display = 'none';
    }, 400);
  }, 5000);
}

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
  
  auditLog(`Accessed panel: ${viewName.toUpperCase()}`);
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

  switch(viewName) {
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
    drop.innerHTML = patients.map(p => `<option value="${p.id}">${p.name} (DOB: ${p.dob})</option>`).join('');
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
    drop.innerHTML = doctors.map(d => `<option value="${d.id}">${d.name} (${d.specialty})</option>`).join('');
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
  
  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppts = appointments.filter(a => a.date === todayStr && a.status !== 'Cancelled');
  elements.valTodayAppts.textContent = todayAppts.length;
  
  const monthlyRevenue = invoices
    .filter(i => i.status === 'Paid')
    .reduce((sum, i) => sum + i.coPay + i.insuranceCoverage, 0);
  elements.valMonthlyRev.textContent = `$${monthlyRevenue.toFixed(2)}`;
  
  const pendingBilling = invoices
    .filter(i => i.status === 'Pending')
    .reduce((sum, i) => sum + i.coPay, 0);
  elements.valPendingBilling.textContent = `$${pendingBilling.toFixed(2)}`;
  
  // Dashboard Today's Appointment Table
  if (todayAppts.length === 0) {
    elements.tableDashboardAppts.innerHTML = `<tr><td colspan="5" class="text-muted" style="text-align:center;">No appointments scheduled for today.</td></tr>`;
  } else {
    elements.tableDashboardAppts.innerHTML = todayAppts.map(apt => `
      <tr>
        <td><strong>${apt.time}</strong></td>
        <td>${apt.patientName}</td>
        <td>${apt.doctorName}</td>
        <td>${apt.reason}</td>
        <td><span class="badge badge-success">${apt.status}</span></td>
      </tr>
    `).join('');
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
  filtered.sort((a,b) => a.time.localeCompare(b.time));
  
  if (filtered.length === 0) {
    elements.tableSchedulerCalendar.innerHTML = `<tr><td colspan="6" class="text-muted" style="text-align:center;">No reservations registered for this date.</td></tr>`;
  } else {
    elements.tableSchedulerCalendar.innerHTML = filtered.map(apt => `
      <tr>
        <td><strong>${apt.date}</strong> at ${apt.time}</td>
        <td>${apt.patientName}</td>
        <td>${apt.doctorName}</td>
        <td>${apt.duration} min</td>
        <td>${apt.reason}</td>
        <td>
          ${apt.status === 'Scheduled' ? `
            <button class="btn btn-secondary btn-sm btn-cancel-appt" data-id="${apt.id}" style="padding:4px 8px; font-size:0.75rem;">Cancel</button>
          ` : `<span class="text-muted" style="font-size:0.75rem; font-style:italic;">${apt.status}</span>`}
        </td>
      </tr>
    `).join('');
    
    // Add Event Listeners for Cancel
    document.querySelectorAll('.btn-cancel-appt').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        Database.updateAppointmentStatus(id, 'Cancelled');
        auditLog(`Cancelled appointment slot: ${id}`);
        showSecurityAlert("Appointment Cancelled successfully.");
        renderScheduler();
        renderDashboard();
      });
    });
  }
}

// Handle Scheduler Form Bookings
elements.formBookAppt.addEventListener('submit', (e) => {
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
    duration: parseInt(elements.apptDuration.value),
    reason: elements.apptReason.value
  };

  const booking = Scheduler.bookAppointment(aptData);
  if (booking.success) {
    auditLog(`Scheduled appointment for ${patient.name} on ${aptData.date} at ${aptData.time}`);
    showSecurityAlert(`Appointment scheduled successfully.`);
    elements.formBookAppt.reset();
    renderScheduler();
  } else {
    auditLog(`FAIL: Scheduling conflict for ${patient.name} with ${docName}`);
    alert(booking.error);
  }
});

// Modal Actions
elements.btnQuickAppt.addEventListener('click', () => {
  elements.modalSchedulerPopup.classList.add('active');
});

elements.btnCloseModal.addEventListener('click', () => {
  elements.modalSchedulerPopup.classList.remove('active');
  elements.modalConflictWarning.style.display = 'none';
});

// Modal booking submit
elements.modalFormBook.addEventListener('submit', (e) => {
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
    duration: parseInt(elements.mApptDuration.value),
    reason: document.getElementById('m-appt-reason').value
  };

  const booking = Scheduler.bookAppointment(aptData);
  if (booking.success) {
    auditLog(`Scheduled appt (Modal) for ${patient.name} on ${aptData.date} at ${aptData.time}`);
    showSecurityAlert(`Appointment scheduled successfully.`);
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
      p.email.toLowerCase().includes(query) ||
      p.allergies.some(a => a.toLowerCase().includes(query))
    );
  }
  
  if (filtered.length === 0) {
    elements.tableEhrPatients.innerHTML = `<tr><td colspan="6" class="text-muted" style="text-align:center;">No matching patient records found.</td></tr>`;
  } else {
    elements.tableEhrPatients.innerHTML = filtered.map(pat => `
      <tr>
        <td><strong>${pat.id}</strong></td>
        <td>${pat.name}</td>
        <td>${getAge(pat.dob)} / ${pat.gender}</td>
        <td>${pat.allergies.length > 0 ? pat.allergies.map(a => `<span class="badge badge-danger" style="margin-right:2px;">${a}</span>`).join('') : '<span class="text-muted" style="font-size:0.75rem;">None</span>'}</td>
        <td><span class="badge badge-info">${pat.bloodType}</span></td>
        <td>
          <button class="btn btn-secondary btn-sm btn-view-history" data-id="${pat.id}" style="padding:4px 8px; font-size:0.75rem;">View File</button>
        </td>
      </tr>
    `).join('');
    
    // Add Event Listeners for details file drawer
    document.querySelectorAll('.btn-view-history').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        openHistoryModal(id);
      });
    });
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
elements.formNewPatient.addEventListener('submit', (e) => {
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

  const saved = Database.addPatient(patient);
  auditLog(`Created new patient chart: ${saved.name} (Code: ${saved.id})`);
  showSecurityAlert("New EHR Patient Chart registered.");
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
  
  elements.histPatAllergies.innerHTML = patient.allergies.length > 0 
    ? patient.allergies.map(a => `<span class="badge badge-danger">${a}</span>`).join(' ')
    : '<span class="text-muted">No Known Drug Allergies</span>';
    
  renderHistoryTimeline(patient);
  elements.modalPatientHistory.classList.add('active');
}

elements.btnCloseHistModal.addEventListener('click', () => {
  elements.modalPatientHistory.classList.remove('active');
  elements.formAddHistory.reset();
});

function renderHistoryTimeline(patient) {
  const history = patient.history || [];
  
  if (history.length === 0) {
    elements.patientTimelineList.innerHTML = `<div class="text-muted" style="font-size:0.8125rem; font-style:italic;">No past clinical entries registered.</div>`;
  } else {
    // Sort timeline descending by date
    const sorted = [...history].sort((a,b) => b.date.localeCompare(a.date));
    elements.patientTimelineList.innerHTML = sorted.map(h => `
      <div style="border-left: 3px solid var(--primary); padding-left:12px; margin-bottom:8px; font-size:0.8125rem;">
        <div style="font-weight:var(--weight-semibold); color:var(--text-primary); display:flex; justify-content:space-between;">
          <span>${h.diagnostic}</span>
          <span style="font-weight:normal; color:var(--text-muted); font-size:0.75rem;">${h.date}</span>
        </div>
        <div style="color:var(--text-secondary); margin-top:2px;"><strong>Tx Plan:</strong> ${h.treatment}</div>
        ${h.notes ? `<div class="text-muted" style="margin-top:2px; font-size:0.75rem;"><strong>Notes:</strong> ${h.notes}</div>` : ''}
      </div>
    `).join('');
  }
}

// Append History Entry Form
elements.formAddHistory.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = elements.histPatientId.value;
  const entry = {
    diagnostic: elements.histDiagnostic.value,
    treatment: elements.histTreatment.value,
    notes: elements.histNotes.value
  };
  
  const updated = EHR.addClinicalHistory(id, entry);
  if (updated) {
    auditLog(`Appended Consultation diagnosis for: ${updated.name}`);
    showSecurityAlert("Clinical entry appended successfully.");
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
  elements.invCptContainer.innerHTML = Object.keys(codes).map(key => `
    <label style="display:flex; align-items:center; gap:8px; font-size:0.8125rem; cursor:pointer;">
      <input type="checkbox" name="cpt-codes" value="${key}" class="billing-cpt-check">
      <span><strong>${key}</strong> - ${codes[key].description} ($${codes[key].cost.toFixed(2)})</span>
    </label>
  `).join('');
  
  // Calculate preview on click
  document.querySelectorAll('.billing-cpt-check').forEach(chk => {
    chk.addEventListener('change', updateInvoiceCalculationPreview);
  });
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

function renderBilling() {
  const invoices = Database.getBillingInvoices();
  const statusFilter = elements.filterInvoiceStatus.value;
  
  let filtered = invoices;
  if (statusFilter !== 'All') {
    filtered = invoices.filter(i => i.status === statusFilter);
  }
  
  if (filtered.length === 0) {
    elements.tableBillingLedger.innerHTML = `<tr><td colspan="8" class="text-muted" style="text-align:center;">No transaction statements listed.</td></tr>`;
  } else {
    elements.tableBillingLedger.innerHTML = filtered.map(inv => `
      <tr>
        <td><strong>${inv.id}</strong></td>
        <td>${inv.patientName}</td>
        <td>${inv.date}</td>
        <td>$${inv.subtotal.toFixed(2)}</td>
        <td>$${inv.insuranceCoverage.toFixed(2)}</td>
        <td><strong>$${inv.coPay.toFixed(2)}</strong></td>
        <td>
          <span class="badge ${inv.status === 'Paid' ? 'badge-success' : 'badge-warning'}">${inv.status}</span>
        </td>
        <td>
          ${inv.status === 'Pending' ? `
            <button class="btn btn-primary btn-sm btn-settle-invoice" data-id="${inv.id}" style="padding:4px 8px; font-size:0.75rem;">Settle</button>
          ` : `<span class="text-muted" style="font-size:0.75rem; font-style:italic;">${inv.paymentMethod}</span>`}
        </td>
      </tr>
    `).join('');
    
    // Settle Click
    document.querySelectorAll('.btn-settle-invoice').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        Billing.processPayment(id, 'Credit Card');
        auditLog(`Settled pending invoice: ${id}`);
        showSecurityAlert("Invoice settled successfully.");
        renderBilling();
        renderDashboard();
      });
    });
  }
}

// Generate Invoice Form submit
elements.formNewInvoice.addEventListener('submit', (e) => {
  e.preventDefault();
  const patientId = elements.invPatient.value;
  const patient = Database.getPatient(patientId);
  const selectedCpt = Array.from(document.querySelectorAll('.billing-cpt-check:checked')).map(c => c.value);
  const insuranceCover = parseFloat(elements.invInsurance.value) || 0;
  
  if (selectedCpt.length === 0) {
    alert("Please select at least one treatment code.");
    return;
  }
  
  const saved = Billing.createInvoice(patientId, patient.name, selectedCpt, insuranceCover);
  auditLog(`Generated Invoice ${saved.id} for ${patient.name} (Co-Pay: $${saved.coPay.toFixed(2)})`);
  showSecurityAlert("Patient billing statement created.");
  
  elements.formNewInvoice.reset();
  document.querySelectorAll('.billing-cpt-check').forEach(chk => chk.checked = false);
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
  elements.rxDrug.innerHTML = `<option value="">-- Choose Medication --</option>` + 
    drugs.map(d => `<option value="${d.id}">${d.name} (${d.type})</option>`).join('');
    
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
    elements.rxAllergyAlertMsg.innerHTML = audit.matches.map(m => `<div>${m}</div>`).join('');
    elements.rxAllergyAlert.style.display = 'flex';
  } else {
    elements.rxAllergyAlert.style.display = 'none';
  }

  // 2. Perform live clinical dosage guidance
  if (weight) {
    const calc = calculateWeightDosage(weight, drugId);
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
  
  if (rxs.length === 0) {
    elements.tableRxArchive.innerHTML = `<tr><td colspan="5" class="text-muted" style="text-align:center;">No prescription forms issued.</td></tr>`;
  } else {
    elements.tableRxArchive.innerHTML = rxs.map(rx => `
      <tr>
        <td><strong>${rx.date}</strong></td>
        <td>${rx.patientName}</td>
        <td>${rx.drugName}</td>
        <td>${rx.dosage}</td>
        <td>
          <button class="btn btn-secondary btn-sm btn-print-rx" data-id="${rx.id}" style="padding:4px 8px; font-size:0.75rem;">Load Rx Form</button>
        </td>
      </tr>
    `).join('');
    
    // Add print trigger
    document.querySelectorAll('.btn-print-rx').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        loadPrintRxForm(id);
      });
    });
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
  auditLog(`Loaded print preview form for: RX ${rxId}`);
}

elements.formNewRx.addEventListener('submit', (e) => {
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

  // Perform issue actions
  const issue = Prescriptions.issuePrescription(rxData);
  if (issue.success) {
    auditLog(`Issued prescription for ${patient.name}: ${issue.prescription.drugName}`);
    showSecurityAlert("Prescription issued to EHR.");
    
    if (issue.warnings.length > 0) {
      alert(`⚠️ PRESCRIPTION WARN:\n${issue.warnings.join('\n')}`);
    }
    
    elements.formNewRx.reset();
    elements.rxAllergyAlert.style.display = 'none';
    elements.rxDosageCalcCard.style.display = 'none';
    
    renderPrescriptions();
    loadPrintRxForm(issue.prescription.id);
  } else {
    alert(`Error: ${issue.error}`);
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
  auditLog(`Switched UI theme to ${nextTheme.toUpperCase()}`);
});

/* =========================================
   CLINIC PROFILE SETTINGS & CLOUD SYNC IMPLEMENTATION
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
    
    const savedSync = localStorage.getItem('auraclinic_sync_code') || '';
    elements.setSyncCode.value = savedSync;
    
    elements.settingsSyncStatus.style.display = 'none';
    elements.modalSettingsPopup.classList.add('active');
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
  elements.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const settings = {
      clinicName: elements.setClinicName.value,
      doctorName: elements.setDocName.value,
      doctorRole: elements.setDocRole.value,
      clinicAddress: elements.setClinicAddress.value,
      clinicContact: elements.setClinicContact.value
    };
    
    Database.saveSettings(settings);
    applySettings();
    
    const code = elements.setSyncCode.value.trim();
    if (code) {
      localStorage.setItem('auraclinic_sync_code', code);
    }
    
    auditLog("Updated clinic profile customization details.");
    showSecurityAlert("Clinic profile updated successfully.");
    elements.modalSettingsPopup.classList.remove('active');
  });
}

// Cloud Backup Click
if (elements.btnCloudBackup) {
  elements.btnCloudBackup.addEventListener('click', async () => {
    const code = elements.setSyncCode.value.trim();
    if (!code) {
      alert("Please specify a clinic sync passcode first.");
      return;
    }
    
    elements.settingsSyncStatus.className = "alert alert-warning";
    elements.settingsSyncStatus.textContent = "Uploading database backup to secure cloud...";
    elements.settingsSyncStatus.style.display = 'block';
    
    try {
      await Database.backupToCloud(code);
      localStorage.setItem('auraclinic_sync_code', code);
      auditLog(`Cloud sync: Uploaded database backup under passcode '${code}'`);
      elements.settingsSyncStatus.className = "alert alert-success";
      elements.settingsSyncStatus.style.backgroundColor = "var(--success-bg)";
      elements.settingsSyncStatus.style.color = "var(--success-color)";
      elements.settingsSyncStatus.textContent = "Backup uploaded successfully! You can now sync other devices.";
      showSecurityAlert("Cloud sync backup completed.");
    } catch (err) {
      auditLog(`Cloud sync FAIL: ${err.message}`);
      elements.settingsSyncStatus.className = "alert alert-danger";
      elements.settingsSyncStatus.style.backgroundColor = "var(--danger-bg)";
      elements.settingsSyncStatus.style.color = "var(--danger-color)";
      elements.settingsSyncStatus.textContent = `Upload failed: ${err.message}`;
    }
  });
}

// Cloud Restore Click
if (elements.btnCloudRestore) {
  elements.btnCloudRestore.addEventListener('click', async () => {
    const code = elements.setSyncCode.value.trim();
    if (!code) {
      alert("Please specify a clinic sync passcode first.");
      return;
    }
    
    elements.settingsSyncStatus.className = "alert alert-warning";
    elements.settingsSyncStatus.textContent = "Downloading database from secure cloud...";
    elements.settingsSyncStatus.style.display = 'block';
    
    try {
      await Database.restoreFromCloud(code);
      localStorage.setItem('auraclinic_sync_code', code);
      
      // Refresh views and apply settings
      applySettings();
      refreshViewData('dashboard');
      
      auditLog(`Cloud sync: Restored database using passcode '${code}'`);
      elements.settingsSyncStatus.className = "alert alert-success";
      elements.settingsSyncStatus.style.backgroundColor = "var(--success-bg)";
      elements.settingsSyncStatus.style.color = "var(--success-color)";
      elements.settingsSyncStatus.textContent = "Database restored successfully! Local data synchronized.";
      showSecurityAlert("Cloud sync restore completed.");
    } catch (err) {
      auditLog(`Cloud sync FAIL: ${err.message}`);
      elements.settingsSyncStatus.className = "alert alert-danger";
      elements.settingsSyncStatus.style.backgroundColor = "var(--danger-bg)";
      elements.settingsSyncStatus.style.color = "var(--danger-color)";
      elements.settingsSyncStatus.textContent = `Restore failed: ${err.message}`;
    }
  });
}

/* =========================================
   PRACTITIONERS MANAGEMENT IMPLEMENTATION
   ========================================= */
function renderPractitioners() {
  const doctors = Database.getDoctors();
  
  elements.docCountBadge.textContent = `${doctors.length} practitioner${doctors.length !== 1 ? 's' : ''}`;
  
  if (doctors.length === 0) {
    elements.tableDoctorsRoster.innerHTML = `<tr><td colspan="6" class="text-muted" style="text-align:center;">No practitioners registered. Use the form to add your first doctor.</td></tr>`;
  } else {
    elements.tableDoctorsRoster.innerHTML = doctors.map(doc => `
      <tr>
        <td><strong>${doc.id}</strong></td>
        <td>${doc.name}</td>
        <td>${doc.specialty}</td>
        <td>${doc.phone || '<span class="text-muted">—</span>'}</td>
        <td>${doc.email || '<span class="text-muted">—</span>'}</td>
        <td>
          <button class="btn btn-secondary btn-sm btn-remove-doc" data-id="${doc.id}" style="padding:4px 8px; font-size:0.75rem;">Remove</button>
        </td>
      </tr>
    `).join('');
    
    // Wire up Remove buttons
    document.querySelectorAll('.btn-remove-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const doc = Database.getDoctor(id);
        if (confirm(`Are you sure you want to remove ${doc ? doc.name : id} from the practice roster?`)) {
          Database.removeDoctor(id);
          auditLog(`Removed practitioner: ${doc ? doc.name : id}`);
          showSecurityAlert('Practitioner removed from roster.');
          renderPractitioners();
          populateDoctorDropdowns();
        }
      });
    });
  }
}

// Add Doctor Form
if (elements.formAddDoctor) {
  elements.formAddDoctor.addEventListener('submit', (e) => {
    e.preventDefault();
    const doctor = {
      name: elements.docName.value,
      specialty: elements.docSpecialty.value,
      phone: elements.docPhone.value,
      email: elements.docEmail.value
    };
    
    const saved = Database.addDoctor(doctor);
    auditLog(`Registered new practitioner: ${saved.name} (${saved.specialty})`);
    showSecurityAlert(`Practitioner ${saved.name} added to roster.`);
    elements.formAddDoctor.reset();
    renderPractitioners();
    populateDoctorDropdowns();
  });
}

/* =========================================
   INITIALIZATION TRIGGER
   ========================================= */
applySettings();
populatePatientDropdowns();
populateDoctorDropdowns();
initBillingFormCPT();
initPrescriptionForm();
refreshViewData('dashboard');
auditLog("AuraClinic EHR HIPAA security layer initialized.");
