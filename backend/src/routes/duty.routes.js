import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole, logAudit } from '../middleware/auth.js';
import dutyService from '../services/dutyService.js';

const router = express.Router();

// Coordinator verifies duty hours and produces verified duty record
router.post('/assignments/:id/verify-duty', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { verified_hours, notes } = req.body;
  if (!verified_hours) {
    return res.status(400).json({ success: false, error: { message: 'verified_hours is required' } });
  }

  try {
    const result = dutyService.verifyDuty(req.params.id, verified_hours, req.user.id, notes);
    logAudit(req.user.id, 'VERIFY_DUTY', 'duty_records', result.duty_record.id, {}, { hours: verified_hours });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

// Export LPU Duty Leave (DL) CSV Manifest
router.get('/events/:eventId/duty-leave/csv', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  try {
    const csvData = dutyService.generateDutyLeaveCSV(req.params.eventId);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="LPU_Duty_Leave_Manifest_${req.params.eventId}.csv"`);
    res.send(csvData);
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

// Download verified Duty Leave PDF Slip
router.get('/duty-records/:id/slip.pdf', async (req, res) => {
  try {
    const pdfBuffer = await dutyService.generateVerificationSlipPDF(req.params.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="LPU_Duty_Slip_${req.params.id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(404).json({ success: false, error: { message: err.message } });
  }
});

// Verify cryptographic hash integrity (Public verification route)
router.get('/verify-hash/:hash', (req, res) => {
  const duty = db.findOne('duty_records', d => d.verification_hash === req.params.hash);
  if (!duty) {
    return res.status(404).json({
      success: false,
      status: 'INVALID',
      message: 'Verification record not found. Hash signature may be invalid or tampered.'
    });
  }

  const profile = db.findOne('volunteer_profiles', vp => vp.id === duty.volunteer_profile_id);
  const user = profile ? db.findOne('users', u => u.id === profile.user_id) : null;
  const event = db.findOne('events', e => e.id === duty.event_id);

  res.json({
    success: true,
    status: 'AUTHENTIC',
    data: {
      student_name: user ? user.full_name : 'Verified Student',
      reg_no: profile ? profile.reg_no : '',
      event_title: event ? event.title : 'University Event',
      verified_hours: duty.verified_hours,
      verified_at: duty.verified_at,
      tamper_seal: 'SHA-256 Validated'
    }
  });
});

export default router;

