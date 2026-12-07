import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole, logAudit } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// List events (with optional department filter)
router.get('/', (req, res) => {
  const { department_id, status } = req.query;
  let events = db.find('events');

  if (department_id) {
    events = events.filter(e => e.department_id === department_id);
  }
  if (status) {
    events = events.filter(e => e.status === status);
  }

  const departments = db.find('departments');
  const enriched = events.map(e => ({
    ...e,
    department: departments.find(d => d.id === e.department_id)
  }));

  res.json({ success: true, data: enriched });
});

// Get single event with roles, shifts, and requirements
router.get('/:id', (req, res) => {
  const event = db.findOne('events', e => e.id === req.params.id);
  if (!event) {
    return res.status(404).json({ success: false, error: { message: 'Event not found' } });
  }

  const department = db.findOne('departments', d => d.id === event.department_id);
  const roles = db.find('event_roles', r => r.event_id === event.id);
  const roleIds = roles.map(r => r.id);
  const shifts = db.find('shifts', s => roleIds.includes(s.event_role_id));
  const roleSkills = db.find('role_required_skills', rs => roleIds.includes(rs.event_role_id));
  const skills = db.find('skills');

  const enrichedRoles = roles.map(r => {
    const reqSkills = roleSkills.filter(rs => rs.event_role_id === r.id).map(rs => ({
      ...rs,
      skill: skills.find(s => s.id === rs.skill_id)
    }));
    const roleShifts = shifts.filter(s => s.event_role_id === r.id);
    return {
      ...r,
      required_skills: reqSkills,
      shifts: roleShifts
    };
  });

  res.json({
    success: true,
    data: {
      ...event,
      department,
      roles: enrichedRoles
    }
  });
});

// Create new event
router.post('/', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { title, description, banner_url, venue_name, start_date, end_date, registration_deadline, department_id } = req.body;

  if (!title || !venue_name || !start_date || !end_date) {
    return res.status(400).json({ success: false, error: { message: 'Missing required event fields' } });
  }

  const eventId = 'evt-' + uuidv4().substring(0, 8);
  const newEvent = db.insert('events', {
    id: eventId,
    department_id: department_id || req.user.department_id || 'dept-scse',
    created_by: req.user.id,
    title,
    description: description || '',
    banner_url: banner_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
    venue_name,
    start_date,
    end_date,
    registration_deadline: registration_deadline || start_date,
    status: 'DRAFT',
    risk_score: 0.20
  });

  logAudit(req.user.id, 'CREATE_EVENT', 'events', eventId, {}, newEvent);
  res.status(201).json({ success: true, data: newEvent });
});

// Update event status
router.patch('/:id/status', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { status } = req.body;
  const valid = ['DRAFT', 'RECRUITMENT_OPEN', 'RECRUITMENT_CLOSED', 'STAFFING_FINALIZED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'];
  if (!valid.includes(status)) {
    return res.status(400).json({ success: false, error: { message: 'Invalid status' } });
  }

  const updated = db.update('events', e => e.id === req.params.id, { status });
  if (!updated) {
    return res.status(404).json({ success: false, error: { message: 'Event not found' } });
  }

  logAudit(req.user.id, 'UPDATE_EVENT_STATUS', 'events', req.params.id, {}, { status });
  res.json({ success: true, data: updated });
});

// Add Role to Event
router.post('/:id/roles', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { title, description, capacity, priority, required_skills } = req.body;
  if (!title || !capacity) {
    return res.status(400).json({ success: false, error: { message: 'Role title and capacity required' } });
  }

  const roleId = 'role-' + uuidv4().substring(0, 8);
  const role = db.insert('event_roles', {
    id: roleId,
    event_id: req.params.id,
    title,
    description: description || '',
    capacity: parseInt(capacity),
    priority: priority || 'MEDIUM'
  });

  if (Array.isArray(required_skills)) {
    required_skills.forEach(rs => {
      db.insert('role_required_skills', {
        id: 'rrs-' + uuidv4().substring(0, 8),
        event_role_id: roleId,
        skill_id: rs.skill_id,
        min_proficiency: rs.min_proficiency || 1,
        is_mandatory: rs.is_mandatory !== false
      });
    });
  }

  res.status(201).json({ success: true, data: role });
});

// Add Shift to Role
router.post('/roles/:roleId/shifts', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { title, start_time, end_time, reporting_location, capacity, min_capacity } = req.body;
  if (!title || !start_time || !end_time) {
    return res.status(400).json({ success: false, error: { message: 'Shift title, start_time and end_time required' } });
  }

  const shiftId = 'shift-' + uuidv4().substring(0, 8);
  const shift = db.insert('shifts', {
    id: shiftId,
    event_role_id: req.params.roleId,
    title,
    start_time,
    end_time,
    reporting_location: reporting_location || 'Main Auditorium Foyer',
    capacity: parseInt(capacity) || 1,
    min_capacity: parseInt(min_capacity) || 1,
    status: 'SCHEDULED'
  });

  res.status(201).json({ success: true, data: shift });
});

export default router;

