import express from 'express';
import db from '../db/db.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// List all departments & clubs
router.get('/', (req, res) => {
  const departments = db.find('departments') || [];
  const events = db.find('events') || [];
  const profiles = db.find('volunteer_profiles') || [];

  const enriched = departments.map(d => {
    const deptEvents = events.filter(e => e.department_id === d.id);
    const deptVolunteers = profiles.filter(p => p.department_id === d.id);
    return {
      ...d,
      events_count: deptEvents.length,
      volunteers_count: deptVolunteers.length
    };
  });

  res.json({ success: true, data: enriched });
});

// Add a new Club / Organization to LPU EventSphere
router.post('/', (req, res) => {
  const { name, code, description, contact_email, category, logo_url, lead_name } = req.body;

  if (!name || !code) {
    return res.status(400).json({ success: false, error: { message: 'Club name and unique code are required' } });
  }

  const cleanCode = code.toUpperCase().trim().replace(/\s+/g, '_');
  const existing = db.findOne('departments', d => d.code === cleanCode);
  if (existing) {
    return res.status(409).json({ success: false, error: { message: `A club or department with code "${cleanCode}" already exists` } });
  }

  const id = 'dept-' + cleanCode.toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const newDept = {
    id,
    name: name.trim(),
    code: cleanCode,
    description: description ? description.trim() : `Official student organization at Lovely Professional University.`,
    contact_email: contact_email ? contact_email.trim() : `${cleanCode.toLowerCase()}@lpu.in`,
    category: category || 'Student Club',
    logo_url: logo_url || '',
    lead_name: lead_name || '',
    is_active: true,
    created_at: new Date().toISOString()
  };

  db.insert('departments', newDept);

  res.status(201).json({
    success: true,
    message: `Club "${newDept.name}" registered successfully under LPU EventSphere.`,
    data: newDept
  });
});

export default router;

