import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole, logAudit } from '../middleware/auth.js';
import matchingService from '../services/matchingEngine.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Generate optimization recommendations
router.post('/events/:eventId/generate', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), async (req, res) => {
  try {
    const { weights } = req.body;
    const matchResult = await matchingService.matchEventShifts(req.params.eventId, weights);

    // Save recommendations to database with status 'RECOMMENDED'
    const storedRecommendations = [];
    for (const item of matchResult.assignments) {
      // Check if existing assignment
      const existing = db.findOne('assignments', a => a.shift_id === item.shift_id && a.volunteer_profile_id === item.volunteer_id);
      if (existing) {
        db.update('assignments', a => a.id === existing.id, {
          score: item.score,
          score_breakdown: item.score_breakdown,
          explanation: item.explanation
        });
        storedRecommendations.push({ ...existing, ...item });
      } else {
        const asg = db.insert('assignments', {
          id: 'asg-' + uuidv4().substring(0, 8),
          shift_id: item.shift_id,
          volunteer_profile_id: item.volunteer_id,
          status: 'RECOMMENDED',
          score: item.score,
          score_breakdown: item.score_breakdown,
          explanation: item.explanation,
          assigned_by: req.user.id
        });
        storedRecommendations.push({ ...asg, volunteer_name: item.volunteer_name, reg_no: item.reg_no, shift_title: item.shift_title });
      }
    }

    logAudit(req.user.id, 'GENERATE_MATCHES', 'events', req.params.eventId, {}, {
      source: matchResult.source,
      count: matchResult.assignments.length
    });

    res.json({
      success: true,
      data: {
        source: matchResult.source,
        status: matchResult.status,
        assignments: storedRecommendations,
        unassigned_shifts: matchResult.unassigned_shifts
      }
    });
  } catch (err) {
    console.error('Matching generation failed:', err);
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

// Coordinator confirms and commits proposed recommendations
router.post('/events/:eventId/confirm', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const eventId = req.params.eventId;
  const roles = db.find('event_roles', r => r.event_id === eventId);
  const roleIds = roles.map(r => r.id);
  const shifts = db.find('shifts', s => roleIds.includes(s.event_role_id));
  const shiftIds = shifts.map(s => s.id);

  const recommended = db.find('assignments', a => shiftIds.includes(a.shift_id) && a.status === 'RECOMMENDED');
  const confirmed = [];

  for (const asg of recommended) {
    const updated = db.update('assignments', a => a.id === asg.id, {
      status: 'ASSIGNED',
      assigned_by: req.user.id
    });
    confirmed.push(updated);

    // Notify volunteer
    const profile = db.findOne('volunteer_profiles', vp => vp.id === asg.volunteer_profile_id);
    const shift = shifts.find(s => s.id === asg.shift_id);
    if (profile && shift) {
      db.insert('notifications', {
        id: 'notif-' + uuidv4().substring(0, 8),
        user_id: profile.user_id,
        title: 'Duty Assignment Confirmed',
        message: `You have been officially assigned to "${shift.title}". Reporting location: ${shift.reporting_location}.`,
        type: 'ASSIGNMENT',
        link: '/volunteer/schedule',
        is_read: false
      });
    }
  }

  // Update event status to STAFFING_FINALIZED
  db.update('events', e => e.id === eventId, { status: 'STAFFING_FINALIZED' });

  logAudit(req.user.id, 'CONFIRM_MATCHES', 'events', eventId, {}, { confirmed_count: confirmed.length });
  res.json({ success: true, data: { confirmed_count: confirmed.length, assignments: confirmed } });
});

// Coordinator manual override with recorded reason
router.post('/assignments/:id/override', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { replacement_volunteer_profile_id, reason } = req.body;
  if (!replacement_volunteer_profile_id || !reason) {
    return res.status(400).json({ success: false, error: { message: 'replacement_volunteer_profile_id and reason required' } });
  }

  const assignment = db.findOne('assignments', a => a.id === req.params.id);
  if (!assignment) {
    return res.status(404).json({ success: false, error: { message: 'Assignment not found' } });
  }

  const updated = db.update('assignments', a => a.id === req.params.id, {
    volunteer_profile_id: replacement_volunteer_profile_id,
    explanation: `Manual coordinator override: ${reason}`,
    assigned_by: req.user.id
  });

  logAudit(req.user.id, 'OVERRIDE_ASSIGNMENT', 'assignments', req.params.id, { old_volunteer: assignment.volunteer_profile_id }, { new_volunteer: replacement_volunteer_profile_id, reason });
  res.json({ success: true, data: updated });
});

export default router;

