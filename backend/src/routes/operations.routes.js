import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole, logAudit } from '../middleware/auth.js';
import matchingService from '../services/matchingEngine.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Get live event operational roster
router.get('/events/:eventId/live-roster', verifyToken, (req, res) => {
  const eventId = req.params.eventId;
  const event = db.findOne('events', e => e.id === eventId);
  if (!event) return res.status(404).json({ success: false, error: { message: 'Event not found' } });

  const roles = db.find('event_roles', r => r.event_id === eventId);
  const roleIds = roles.map(r => r.id);
  const shifts = db.find('shifts', s => roleIds.includes(s.event_role_id));
  const shiftIds = shifts.map(s => s.id);

  const assignments = db.find('assignments', a => shiftIds.includes(a.shift_id));
  const attendanceLogs = db.find('attendance_logs');
  const profiles = db.find('volunteer_profiles');
  const users = db.find('users');

  let totalStaffTarget = 0;
  let activeCheckIns = 0;
  let noShows = 0;

  const rosterShifts = shifts.map(s => {
    totalStaffTarget += (s.capacity || 1);
    const role = roles.find(r => r.id === s.event_role_id);
    const shiftAssignments = assignments.filter(a => a.shift_id === s.id).map(a => {
      const p = profiles.find(prof => prof.id === a.volunteer_profile_id);
      const u = p ? users.find(usr => usr.id === p.user_id) : null;
      const att = attendanceLogs.find(al => al.assignment_id === a.id);

      if (a.status === 'CHECKED_IN') activeCheckIns++;
      if (a.status === 'NO_SHOW') noShows++;

      return {
        ...a,
        volunteer_name: u ? u.full_name : 'Unknown',
        reg_no: p ? p.reg_no : '',
        phone: u ? u.phone : '',
        attendance: att || null
      };
    });

    const filledCount = shiftAssignments.filter(a => ['ASSIGNED', 'CHECKED_IN', 'CHECKED_OUT'].includes(a.status)).length;

    return {
      ...s,
      role_title: role ? role.title : 'Staff Role',
      role_priority: role ? role.priority : 'MEDIUM',
      capacity: s.capacity,
      assigned_count: filledCount,
      is_understaffed: filledCount < (s.min_capacity || s.capacity),
      assignments: shiftAssignments
    };
  });

  res.json({
    success: true,
    data: {
      event_id: eventId,
      event_title: event.title,
      venue: event.venue_name,
      metrics: {
        total_capacity_target: totalStaffTarget,
        assigned_headcount: assignments.filter(a => ['ASSIGNED', 'CHECKED_IN', 'CHECKED_OUT'].includes(a.status)).length,
        checked_in_count: activeCheckIns,
        no_show_count: noShows,
        completion_ratio: totalStaffTarget > 0 ? Number((activeCheckIns / totalStaffTarget).toFixed(2)) : 0
      },
      shifts: rosterShifts
    }
  });
});

// Volunteer Check-In
router.post('/assignments/:id/check-in', verifyToken, (req, res) => {
  const { checkin_method } = req.body;
  const asg = db.findOne('assignments', a => a.id === req.params.id);
  if (!asg) return res.status(404).json({ success: false, error: { message: 'Assignment not found' } });

  const updatedAsg = db.update('assignments', a => a.id === req.params.id, { status: 'CHECKED_IN' });

  const existingLog = db.findOne('attendance_logs', al => al.assignment_id === req.params.id);
  if (existingLog) {
    db.update('attendance_logs', al => al.id === existingLog.id, {
      check_in_time: new Date().toISOString(),
      checkin_method: checkin_method || 'COORDINATOR_TOGGLE',
      verified_by: req.user.id
    });
  } else {
    db.insert('attendance_logs', {
      id: 'att-' + uuidv4().substring(0, 8),
      assignment_id: req.params.id,
      check_in_time: new Date().toISOString(),
      check_out_time: null,
      checkin_method: checkin_method || 'COORDINATOR_TOGGLE',
      verified_by: req.user.id
    });
  }

  logAudit(req.user.id, 'CHECK_IN_VOLUNTEER', 'assignments', req.params.id);
  res.json({ success: true, data: updatedAsg });
});

// Volunteer Check-Out
router.post('/assignments/:id/check-out', verifyToken, (req, res) => {
  const asg = db.findOne('assignments', a => a.id === req.params.id);
  if (!asg) return res.status(404).json({ success: false, error: { message: 'Assignment not found' } });

  const updatedAsg = db.update('assignments', a => a.id === req.params.id, { status: 'CHECKED_OUT' });

  db.update('attendance_logs', al => al.assignment_id === req.params.id, {
    check_out_time: new Date().toISOString()
  });

  logAudit(req.user.id, 'CHECK_OUT_VOLUNTEER', 'assignments', req.params.id);
  res.json({ success: true, data: updatedAsg });
});

// Mark Volunteer as No-Show & Trigger Replacement Pipeline
router.post('/assignments/:id/no-show', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const asg = db.findOne('assignments', a => a.id === req.params.id);
  if (!asg) return res.status(404).json({ success: false, error: { message: 'Assignment not found' } });

  // Update status to NO_SHOW
  const updatedAsg = db.update('assignments', a => a.id === req.params.id, { status: 'NO_SHOW' });

  // Record reallocation trigger
  const realloc = db.insert('reallocations', {
    id: 'realloc-' + uuidv4().substring(0, 8),
    original_assignment_id: req.params.id,
    replacement_assignment_id: null,
    reason: 'NO_SHOW',
    triggered_by: req.user.id,
    status: 'PENDING'
  });

  logAudit(req.user.id, 'MARK_NO_SHOW', 'assignments', req.params.id, {}, { reallocation_id: realloc.id });
  res.json({ success: true, data: { assignment: updatedAsg, reallocation: realloc } });
});

// Get ranked standby replacements for a vacant/no-show shift
router.get('/shifts/:shiftId/reallocation-standbys', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), async (req, res) => {
  try {
    const standbys = await matchingService.findReallocationStandbys(req.params.shiftId, 3);
    res.json({ success: true, data: standbys });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

// Commit Reallocation (Replace No-Show with Standby)
router.post('/shifts/:shiftId/reallocate', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { original_assignment_id, replacement_volunteer_profile_id, reason } = req.body;
  const shiftId = req.params.shiftId;

  if (!replacement_volunteer_profile_id) {
    return res.status(400).json({ success: false, error: { message: 'replacement_volunteer_profile_id required' } });
  }

  // Create new replacement assignment
  const newAsg = db.insert('assignments', {
    id: 'asg-' + uuidv4().substring(0, 8),
    shift_id: shiftId,
    volunteer_profile_id: replacement_volunteer_profile_id,
    status: 'ASSIGNED',
    score: 0.85,
    score_breakdown: { reallocation: true },
    explanation: `Fast-track replacement: ${reason || 'Immediate operational coverage for no-show/drop.'}`,
    assigned_by: req.user.id
  });

  // Update reallocation log
  if (original_assignment_id) {
    db.update('reallocations', r => r.original_assignment_id === original_assignment_id, {
      replacement_assignment_id: newAsg.id,
      status: 'APPROVED'
    });
  }

  // Notify replacement volunteer
  const profile = db.findOne('volunteer_profiles', vp => vp.id === replacement_volunteer_profile_id);
  const shift = db.findOne('shifts', s => s.id === shiftId);
  if (profile && shift) {
    db.insert('notifications', {
      id: 'notif-' + uuidv4().substring(0, 8),
      user_id: profile.user_id,
      title: 'Urgent Duty Allocation',
      message: `You have been selected as an operational standby for "${shift.title}". Report immediately to ${shift.reporting_location}.`,
      type: 'REALLOCATION',
      link: '/volunteer/schedule',
      is_read: false
    });
  }

  logAudit(req.user.id, 'COMMIT_REALLOCATION', 'shifts', shiftId, { original_assignment_id }, { new_assignment_id: newAsg.id });
  res.json({ success: true, data: newAsg });
});

export default router;

