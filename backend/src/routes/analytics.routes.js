import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// University-wide analytics (Super Admin)
router.get('/university-overview', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN']), (req, res) => {
  const events = db.find('events');
  const departments = db.find('departments');
  const profiles = db.find('volunteer_profiles');
  const assignments = db.find('assignments');
  const duties = db.find('duty_records');

  const totalVerifiedHours = profiles.reduce((acc, p) => acc + (p.total_verified_hours || 0), 0);
  const activeEvents = events.filter(e => ['RECRUITMENT_OPEN', 'STAFFING_FINALIZED', 'IN_PROGRESS'].includes(e.status)).length;
  const completedEvents = events.filter(e => e.status === 'COMPLETED').length;

  const departmentBreakdown = departments.map(d => {
    const deptEvents = events.filter(e => e.department_id === d.id);
    const eventIds = deptEvents.map(e => e.id);
    const deptDuties = duties.filter(dr => eventIds.includes(dr.event_id));
    const deptHours = deptDuties.reduce((acc, dr) => acc + (dr.verified_hours || 0), 0);
    return {
      id: d.id,
      name: d.name,
      code: d.code,
      total_events: deptEvents.length,
      verified_hours: Number(deptHours.toFixed(1))
    };
  });

  res.json({
    success: true,
    data: {
      university: 'Lovely Professional University',
      metrics: {
        total_registered_volunteers: profiles.length,
        total_departments_active: departments.length,
        active_events: activeEvents,
        completed_events: completedEvents,
        total_verified_duty_hours: Number(totalVerifiedHours.toFixed(1)),
        average_student_rating: 4.8
      },
      departments: departmentBreakdown
    }
  });
});

// Gamification Leaderboard
router.get('/leaderboard', verifyToken, (req, res) => {
  const profiles = db.find('volunteer_profiles');
  const users = db.find('users');
  const volBadges = db.find('volunteer_badges');
  const badges = db.find('badges');

  const ranked = profiles.map(p => {
    const u = users.find(usr => usr.id === p.user_id) || {};
    const earned = volBadges.filter(vb => vb.volunteer_profile_id === p.id).map(vb => {
      return badges.find(b => b.id === vb.badge_id);
    }).filter(Boolean);

    return {
      profile_id: p.id,
      name: u.full_name || 'Student Volunteer',
      reg_no: p.reg_no,
      department: p.department_id,
      total_hours: p.total_verified_hours,
      events_completed: p.total_events_completed,
      rating: p.average_rating,
      badges: earned
    };
  });

  ranked.sort((a, b) => b.total_hours - a.total_hours);

  res.json({ success: true, data: ranked.slice(0, 10) });
});

// Audit Logs (Super Admin)
router.get('/audit-logs', verifyToken, requireRole('SUPER_ADMIN'), (req, res) => {
  const logs = db.find('audit_logs');
  const users = db.find('users');

  const enriched = logs.map(l => {
    const u = users.find(usr => usr.id === l.user_id);
    return {
      ...l,
      user_name: u ? u.full_name : 'System',
      user_email: u ? u.email : ''
    };
  }).reverse();

  res.json({ success: true, data: enriched.slice(0, 50) });
});

export default router;

