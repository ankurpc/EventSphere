import express from 'express';
import aiService from '../services/aiService.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// AI Event Planning Assistant
router.post('/plan-event', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), async (req, res) => {
  const { event_title, event_type, expected_attendees } = req.body;
  if (!event_title) {
    return res.status(400).json({ success: false, error: { message: 'event_title is required' } });
  }

  try {
    const plan = await aiService.suggestEventPlan(event_title, event_type || 'Cultural/Tech Fest', expected_attendees || 1000);
    res.json({ success: true, data: plan });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

// AI Skill Extraction
router.post('/extract-skills', verifyToken, async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ success: false, error: { message: 'text is required' } });
  }

  try {
    const result = await aiService.extractSkills(text);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

// Workforce Risk Radar
router.get('/risk-analysis/:eventId', verifyToken, requireRole(['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR']), (req, res) => {
  try {
    const risk = aiService.calculateWorkforceRisk(req.params.eventId);
    res.json({ success: true, data: risk });
  } catch (err) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
});

export default router;

