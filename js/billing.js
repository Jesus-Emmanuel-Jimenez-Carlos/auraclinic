/* AuraClinic Medical Billing and Insurance Co-Pay Engine */

import { Database } from './db.js';

// CPT Standard Code Definitions
export const CPT_CODES = {
  '99203': { code: '99203', description: 'New Patient Office Visit (45m)', cost: 180.00 },
  '99213': { code: '99213', description: 'Outpatient Clinic Visit (30m)', cost: 120.00 },
  '99214': { code: '99214', description: 'Outpatient Clinic Visit (45m)', cost: 180.00 },
  '90834': { code: '90834', description: 'Psychotherapy session (45m)', cost: 150.00 },
  '93015': { code: '93015', description: 'Cardiovascular Stress Test', cost: 450.00 },
  '99391': { code: '99391', description: 'Pediatric Preventive Care (Infant)', cost: 140.00 }
};

// Calculate pricing, coverage, and patient portion
export function calculateInvoiceTotals(services, insuranceCoverage = 0) {
  const subtotal = services.reduce((sum, s) => sum + s.cost, 0);
  const patientCoPay = Math.max(0, subtotal - insuranceCoverage);
  
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    insuranceCoverage: Math.round(insuranceCoverage * 100) / 100,
    coPay: Math.round(patientCoPay * 100) / 100
  };
}

export const Billing = {
  getCptCatalog() {
    return CPT_CODES;
  },

  /**
   * Generates a new invoice and persists it
   * @param {string} patientId 
   * @param {string} patientName 
   * @param {Array} selectedCptKeys - Array of CPT keys (e.g. ['99213', '90834'])
   * @param {number} insuranceCoverage 
   * @returns {Object} Saved invoice record
   */
  createInvoice(patientId, patientName, selectedCptKeys, insuranceCoverage = 0) {
    const services = selectedCptKeys.map(k => CPT_CODES[k]).filter(Boolean);
    const totals = calculateInvoiceTotals(services, insuranceCoverage);

    const invoice = {
      patientId,
      patientName,
      date: new Date().toISOString().split('T')[0],
      services,
      ...totals,
      status: 'Pending',
      paymentMethod: 'Pending Invoice'
    };

    return Database.addBillingInvoice(invoice);
  },

  /**
   * Processes a payment transaction
   * @param {string} invoiceId 
   * @param {string} paymentMethod - 'Cash', 'Credit Card', 'Bank Transfer', 'Insurance'
   * @returns {Object|null}
   */
  processPayment(invoiceId, paymentMethod) {
    return Database.updateInvoiceStatus(invoiceId, 'Paid', paymentMethod);
  }
};
