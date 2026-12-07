import express from 'express';
import db from '../db/db.js';
import { verifyToken, requireRole, logAudit } from '../middleware/auth.js';
import aiService from '../services/aiService.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Volunteer applies to event
router.post('/events/:eventId/apply', verifyToken, requireRole('VOLUNTEER'), async (req, res) => {
  const { preferred_role_id, statement } = req.body;
  const eventId = req.params.eventId;

  const profile = db.findOne('volunteer_profiles', vp => vp.user_id === req.user.id);
  if (!profile) {
    return res.status(400).json({ success: false, error: { message: 'Volunteer profile not found' } });
  }

  const existing = db.findOne('applications', a => a.event_id === eventId && a.volunteer_profile_id === profile.id);
  if (existing) {
    return res.status(409).json({ success: false, error: { message: 'Already applied to this event' } });
  }

  // Assistive AI Skill Extraction
  let aiSkills = [];
  let aiSummary = '';
  if (statement) {
    try {
      const extracted = await aiService.extractSkills(statement);
      aiSkills = extracted.extracted_skills;
      aiSummary = extracted.summary;
    } catch (e) {
      console.warn('AI extraction skipped:', e.message);
    }
  }

  const applicationId = 'app-' + uuidv4().substring(0, 8);
  const application = db.insert('applications', {
    id: applicationId,
    event_id: eventId,
    volunteer_profile_id: profile.id,
    preferred_role_id: preferred_role_id || null,
    statement: statement || '',
    status: 'APPLIED',
    screening_notes: null,
    ai_extracted_skills: aiSkills,
    ai_summary: aiSummary,
    waitlist_position: null
  });

  logAudit(req.user.id, 'SUBMIT_APPLICATION', 'applications', applicationId);
  res.status(201).json({ success: true, data: application });
});

// Coordinator views event applications
router.get('/events/:eventId/applications', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const eventId = req.params.eventId;
  const applications = db.find('applications', a => a.event_id === eventId);
  const profiles = db.find('volunteer_profiles');
  const users = db.find('users');
  const roles = db.find('event_roles', r => r.event_id === eventId);
  const vSkills = db.find('volunteer_skills');
  const skills = db.find('skills');
  const interviews = db.find('interviews');
  const evaluations = db.find('interview_evaluations');

  const enriched = applications.map(app => {
    const profile = profiles.find(p => p.id === app.volunteer_profile_id);
    const user = profile ? users.find(u => u.id === profile.user_id) : null;
    const preferredRole = roles.find(r => r.id === app.preferred_role_id);
    const userSkills = profile ? vSkills.filter(vs => vs.volunteer_profile_id === profile.id).map(vs => ({
      ...vs,
      skill: skills.find(s => s.id === vs.skill_id)
    })) : [];
    const interview = interviews.find(i => i.application_id === app.id);
    const evaluation = interview ? evaluations.find(e => e.interview_id === interview.id) : null;

    return {
      ...app,
      volunteer: {
        id: profile ? profile.id : null,
        name: user ? user.full_name : 'Unknown',
        email: user ? user.email : '',
        phone: user ? user.phone : '',
        reg_no: profile ? profile.reg_no : '',
        year: profile ? profile.year_of_study : null,
        cgpa: profile ? profile.cgpa : null,
        bio: profile ? profile.bio : '',
        verified_hours: profile ? profile.total_verified_hours : 0,
        average_rating: profile ? profile.average_rating : 5.0,
        skills: userSkills
      },
      preferred_role: preferredRole,
      interview,
      evaluation
    };
  });

  res.json({ success: true, data: enriched });
});

// Update application status (Screen, Select, Waitlist, Reject)
router.patch('/applications/:id/status', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { status, screening_notes } = req.body;
  const valid = ['APPLIED', 'SCREENED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'OFFERED', 'WAITLISTED', 'REJECTED', 'CONFIRMED'];
  if (!valid.includes(status)) {
    return res.status(400).json({ success: false, error: { message: 'Invalid application status' } });
  }

  const updated = db.update('applications', a => a.id === req.params.id, {
    status,
    screening_notes: screening_notes !== undefined ? screening_notes : undefined
  });

  if (!updated) {
    return res.status(404).json({ success: false, error: { message: 'Application not found' } });
  }

  logAudit(req.user.id, 'UPDATE_APPLICATION_STATUS', 'applications', req.params.id, {}, { status });
  res.json({ success: true, data: updated });
});

// Schedule Interview (Phase 2)
router.post('/applications/:id/interview', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { scheduled_at, duration_minutes, location_or_link } = req.body;
  if (!scheduled_at) {
    return res.status(400).json({ success: false, error: { message: 'scheduled_at timestamp required' } });
  }

  const interviewId = 'intv-' + uuidv4().substring(0, 8);
  const interview = db.insert('interviews', {
    id: interviewId,
    application_id: req.params.id,
    interviewer_id: req.user.id,
    scheduled_at,
    duration_minutes: duration_minutes || 15,
    location_or_link: location_or_link || 'Block 32 Interview Room 3',
    status: 'SCHEDULED'
  });

  db.update('applications', a => a.id === req.params.id, { status: 'INTERVIEW_SCHEDULED' });
  res.status(201).json({ success: true, data: interview });
});

// Record Interview Evaluation Rubric (Phase 2)
router.post('/interviews/:id/evaluations', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  const { communication_score, commitment_score, skill_score, notes, recommendation } = req.body;

  const comm = Math.min(5, Math.max(1, parseInt(communication_score) || 3));
  const committ = Math.min(5, Math.max(1, parseInt(commitment_score) || 3));
  const skill = Math.min(5, Math.max(1, parseInt(skill_score) || 3));
  const total = Number(((comm + committ + skill) / 3.0).toFixed(2));

  const evalId = 'eval-' + uuidv4().substring(0, 8);
  const evaluation = db.insert('interview_evaluations', {
    id: evalId,
    interview_id: req.params.id,
    evaluator_id: req.user.id,
    communication_score: comm,
    commitment_score: committ,
    skill_score: skill,
    total_score: total,
    notes: notes || '',
    recommendation: recommendation || (total >= 4.0 ? 'SELECT' : total >= 3.0 ? 'WAITLIST' : 'REJECT')
  });

  const interview = db.findOne('interviews', i => i.id === req.params.id);
  if (interview) {
    db.update('interviews', i => i.id === req.params.id, { status: 'COMPLETED' });
    const appStatus = evaluation.recommendation === 'SELECT' ? 'OFFERED' : (evaluation.recommendation === 'WAITLIST' ? 'WAITLISTED' : 'REJECTED');
    db.update('applications', a => a.id === interview.application_id, { status: appStatus });
  }

  res.status(201).json({ success: true, data: evaluation });
});

export default router;

