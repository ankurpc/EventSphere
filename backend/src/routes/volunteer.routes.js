import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Volunteer's confirmed shifts and schedule
router.get('/schedule', verifyToken, requireRole('VOLUNTEER'), (req, res) => {
  const profile = db.findOne('volunteer_profiles', vp => vp.user_id === req.user.id);
  if (!profile) return res.status(404).json({ success: false, error: { message: 'Profile not found' } });

  const assignments = db.find('assignments', a => a.volunteer_profile_id === profile.id);
  const shifts = db.find('shifts');
  const roles = db.find('event_roles');
  const events = db.find('events');
  const attendanceLogs = db.find('attendance_logs');

  const schedule = assignments.map(a => {
    const shift = shifts.find(s => s.id === a.shift_id);
    const role = shift ? roles.find(r => r.id === shift.event_role_id) : null;
    const event = role ? events.find(e => e.id === role.event_id) : null;
    const att = attendanceLogs.find(al => al.assignment_id === a.id);

    return {
      assignment_id: a.id,
      status: a.status,
      score: a.score,
      explanation: a.explanation,
      shift: shift ? {
        id: shift.id,
        title: shift.title,
        start_time: shift.start_time,
        end_time: shift.end_time,
        location: shift.reporting_location
      } : null,
      role_title: role ? role.title : 'Staff',
      event: event ? {
        id: event.id,
        title: event.title,
        venue: event.venue_name,
        banner_url: event.banner_url
      } : null,
      attendance: att || null
    };
  });

  res.json({ success: true, data: schedule });
});

// Volunteer Passport (Full history, badges, and verified DL records)
router.get('/passport', verifyToken, requireRole('VOLUNTEER'), (req, res) => {
  const profile = db.findOne('volunteer_profiles', vp => vp.user_id === req.user.id);
  if (!profile) return res.status(404).json({ success: false, error: { message: 'Profile not found' } });

  const duties = db.find('duty_records', d => d.volunteer_profile_id === profile.id);
  const events = db.find('events');
  const assignments = db.find('assignments');
  const shifts = db.find('shifts');
  const volBadges = db.find('volunteer_badges', vb => vb.volunteer_profile_id === profile.id);
  const badges = db.find('badges');

  const verifiedRecords = duties.map(d => {
    const event = events.find(e => e.id === d.event_id);
    const asg = assignments.find(a => a.id === d.assignment_id);
    const shift = asg ? shifts.find(s => s.id === asg.shift_id) : null;
    return {
      id: d.id,
      event_title: event ? event.title : 'University Event',
      venue: event ? event.venue_name : 'LPU Campus',
      shift_title: shift ? shift.title : 'Event Shift',
      verified_hours: d.verified_hours,
      verification_hash: d.verification_hash,
      verified_at: d.verified_at,
      slip_pdf_url: `/api/v1/duty/duty-records/${d.id}/slip.pdf`
    };
  });

  const earnedBadges = volBadges.map(vb => {
    return badges.find(b => b.id === vb.badge_id);
  }).filter(Boolean);

  res.json({
    success: true,
    data: {
      profile: {
        id: profile.id,
        reg_no: profile.reg_no,
        total_hours: profile.total_verified_hours,
        events_completed: profile.total_events_completed,
        rating: profile.average_rating,
        cgpa: profile.cgpa,
        bio: profile.bio
      },
      badges: earnedBadges,
      verified_duties: verifiedRecords
    }
  });
});

// Update Availability Grid
router.post('/availability', verifyToken, requireRole('VOLUNTEER'), (req, res) => {
  const { slots } = req.body; // array of { day_of_week, start_time, end_time, status }
  const profile = db.findOne('volunteer_profiles', vp => vp.user_id === req.user.id);
  if (!profile) return res.status(404).json({ success: false, error: { message: 'Profile not found' } });

  // Clear existing and replace
  db.data['volunteer_availability'] = db.find('volunteer_availability', va => va.volunteer_profile_id !== profile.id);

  if (Array.isArray(slots)) {
    slots.forEach(slot => {
      db.insert('volunteer_availability', {
        id: 'va-' + uuidv4().substring(0, 8),
        volunteer_profile_id: profile.id,
        day_of_week: slot.day_of_week || 1,
        start_time: slot.start_time || '08:00',
        end_time: slot.end_time || '18:00',
        status: slot.status || 'AVAILABLE'
      });
    });
  }

  db.saveDatabase();
  res.json({ success: true, message: 'Availability schedule updated successfully' });
});

// Get User In-App Notifications
router.get('/notifications', verifyToken, (req, res) => {
  const notifs = db.find('notifications', n => n.user_id === req.user.id).reverse();
  res.json({ success: true, data: notifs });
});

// Mark Notification as Read
router.patch('/notifications/:id/read', verifyToken, (req, res) => {
  const updated = db.update('notifications', n => n.id === req.params.id && n.user_id === req.user.id, { is_read: true });
  res.json({ success: true, data: updated });
});

export default router;

