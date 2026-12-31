/* AuraClinic Smart Scheduling Conflict-Resolution Engine */

import { Database, todayLocal } from './db.js';

// Helper to convert "HH:MM" into minutes from midnight
export function timeToMinutes(timeStr) {
  const [hours, minutes] = String(timeStr || '').split(':').map(Number);
  return hours * 60 + minutes;
}

// Check if two time slots overlap
export function isOverlapping(start1, dur1, start2, dur2) {
  const end1 = start1 + dur1;
  const end2 = start2 + dur2;
  // Overlap condition: start1 < end2 and start2 < end1
  return start1 < end2 && start2 < end1;
}

const VALID_DURATIONS = [15, 30, 45, 60];
const WORK_START_MIN = 8 * 60; // 08:00
const WORK_END_MIN = 19 * 60; // 19:00

export const Scheduler = {
  /**
   * Validates an appointment and checks for conflicts.
   * @param {Object} newApt - { date, time, duration, doctorId }
   * @returns {Object|null} - { error } on validation failure, the
   *   conflicting appointment on overlap, or null if clear.
   */
  checkConflict(newApt) {
    const duration = Number(newApt.duration);
    if (!Number.isFinite(duration) || !VALID_DURATIONS.includes(duration)) {
      return { error: 'Invalid duration. Choose 15, 30, 45 or 60 minutes.' };
    }

    if (!newApt.date || !/^\d{4}-\d{2}-\d{2}$/.test(newApt.date)) {
      return { error: 'A valid appointment date is required.' };
    }
    if (newApt.date < todayLocal()) {
      return { error: 'Appointments cannot be booked in the past.' };
    }

    if (!newApt.time || !/^\d{2}:\d{2}$/.test(newApt.time)) {
      return { error: 'A valid start time is required.' };
    }
    const newStart = timeToMinutes(newApt.time);
    if (!Number.isFinite(newStart) || newStart < WORK_START_MIN ||
        newStart + duration > WORK_END_MIN) {
      return { error: 'Appointments must fall within working hours (08:00–19:00).' };
    }

    if (!newApt.doctorId) {
      return { error: 'A practitioner is required.' };
    }

    const appointments = Database.getAppointments();

    for (const apt of appointments) {
      // Ignore cancelled appointments and other dates/doctors
      if (apt.status === 'Cancelled') continue;
      if (apt.date !== newApt.date) continue;
      if (apt.doctorId !== newApt.doctorId) continue;
      // Skip self if updating
      if (newApt.id && apt.id === newApt.id) continue;

      const existingStart = timeToMinutes(apt.time);
      const existingDuration = Number(apt.duration);

      if (isOverlapping(newStart, duration, existingStart, existingDuration)) {
        return apt; // Conflict found
      }
    }
    return null; // No conflict
  },

  /**
   * Attempts to book an appointment
   * @param {Object} appointmentData
   * @returns {Object} { success, appointment, error }
   */
  async bookAppointment(appointmentData) {
    const conflict = this.checkConflict(appointmentData);
    if (conflict) {
      if (conflict.error) {
        return { success: false, error: conflict.error };
      }
      return {
        success: false,
        error: `Schedule Conflict: Dr. is already booked with ${conflict.patientName} at ${conflict.time} (${conflict.duration} min).`
      };
    }

    // Default status
    appointmentData.status = appointmentData.status || 'Scheduled';
    const saved = await Database.addAppointment(appointmentData);

    return {
      success: true,
      appointment: saved
    };
  }
};
