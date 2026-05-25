/* AuraClinic Smart Scheduling Conflict-Resolution Engine */

import { Database } from './db.js';

// Helper to convert "HH:MM" into minutes from midnight
export function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

// Check if two time slots overlap
export function isOverlapping(start1, dur1, start2, dur2) {
  const end1 = start1 + dur1;
  const end2 = start2 + dur2;
  // Overlap condition: start1 < end2 and start2 < end1
  return start1 < end2 && start2 < end1;
}

export const Scheduler = {
  /**
   * Validates if an appointment has conflicts
   * @param {Object} newApt - { date, time, duration, doctorId }
   * @returns {Object|null} - The conflicting appointment, or null if clear
   */
  checkConflict(newApt) {
    const appointments = Database.getAppointments();
    const newStart = timeToMinutes(newApt.time);
    const newDuration = Number(newApt.duration);

    for (const apt of appointments) {
      // Ignore cancelled appointments and other dates/doctors
      if (apt.status === 'Cancelled') continue;
      if (apt.date !== newApt.date) continue;
      if (apt.doctorId !== newApt.doctorId) continue;
      // Skip self if updating
      if (newApt.id && apt.id === newApt.id) continue;

      const existingStart = timeToMinutes(apt.time);
      const existingDuration = Number(apt.duration);

      if (isOverlapping(newStart, newDuration, existingStart, existingDuration)) {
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
  bookAppointment(appointmentData) {
    const conflict = this.checkConflict(appointmentData);
    if (conflict) {
      return {
        success: false,
        error: `Schedule Conflict: Dr. is already booked with ${conflict.patientName} at ${conflict.time} (${conflict.duration} min).`
      };
    }

    // Default status
    appointmentData.status = appointmentData.status || 'Scheduled';
    const saved = Database.addAppointment(appointmentData);
    
    return {
      success: true,
      appointment: saved
    };
  }
};
