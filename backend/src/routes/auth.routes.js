import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/db.js';
import { generateToken, verifyToken } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// User Login - Fetches user from connected database
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: { message: 'Email and password required' } });
  }

  const user = await db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ success: false, error: { message: 'Invalid credentials' } });
  }

  const isValid = bcrypt.compareSync(password, user.password_hash);
  if (!isValid) {
    return res.status(401).json({ success: false, error: { message: 'Invalid credentials' } });
  }

  let profile = null;
  if (user.role === 'VOLUNTEER') {
    profile = await db.getVolunteerProfile(user.id);
  }

  const token = generateToken(user);
  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        department_id: user.department_id,
        profile
      }
    }
  });
});

// User Registration - Stores new user & profile into connected database
router.post('/register', async (req, res) => {
  const { email, password, full_name, phone, reg_no, department_id, year_of_study, bio } = req.body;

  if (!email || !password || !full_name) {
    return res.status(400).json({ success: false, error: { message: 'Missing required user fields' } });
  }

  const existing = await db.getUserByEmail(email);
  if (existing) {
    return res.status(409).json({ success: false, error: { message: 'Email already registered' } });
  }

  const userId = 'usr-' + uuidv4().substring(0, 8);
  const passwordHash = bcrypt.hashSync(password, 10);

  const newUser = await db.createUser({
    id: userId,
    email,
    password_hash: passwordHash,
    full_name,
    phone: phone || '',
    role: 'VOLUNTEER',
    department_id: department_id || 'dept-scse'
  });

  const profileId = 'vp-' + uuidv4().substring(0, 8);
  const newProfile = await db.saveVolunteerProfile({
    id: profileId,
    user_id: userId,
    reg_no: reg_no || '121' + Math.floor(10000 + Math.random() * 90000),
    department_id: department_id || 'dept-scse',
    year_of_study: parseInt(year_of_study) || 2,
    cgpa: 8.5,
    bio: bio || 'LPU student volunteer',
    total_verified_hours: 0.0,
    average_rating: 5.0,
    total_events_completed: 0
  });

  const token = generateToken(newUser);
  res.status(201).json({
    success: true,
    data: {
      token,
      user: { ...newUser, profile: newProfile }
    }
  });
});

// Current User Profile - Fetches current authenticated user data from database
router.get('/me', verifyToken, async (req, res) => {
  const user = await db.getUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, error: { message: 'User not found' } });
  }

  let profile = null;
  if (user.role === 'VOLUNTEER') {
    profile = await db.getVolunteerProfile(user.id);
  }

  res.json({
    success: true,
    data: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      department_id: user.department_id,
      profile
    }
  });
});

// Database Connection & Storage Status Inspection
router.get('/database-status', (req, res) => {
  const status = db.getDatabaseStatus();
  res.json({
    success: true,
    data: status
  });
});

export default router;
