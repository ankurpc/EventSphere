import app from '../src/app.js';
import http from 'http';

const server = http.createServer(app);

async function runTests() {
  await new Promise(resolve => server.listen(5099, '127.0.0.1', resolve));
  const BASE = 'http://127.0.0.1:5099';
  console.log('--- STARTING EVENTSPHERE BACKEND INTEGRATION TESTS ---');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  // 1. Health check
  await test('GET /health returns 200 OK', async () => {
    const res = await fetch(`${BASE}/health`);
    const json = await res.json();
    if (json.status !== 'healthy') throw new Error('Unhealthy status');
  });

  // 2. Auth test: Login for all 4 roles
  let adminToken, coordToken, volToken;
  await test('POST /api/v1/auth/login works for Super Admin', async () => {
    const res = await fetch(`${BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@lpu.in', password: 'Admin@123' })
    });
    const json = await res.json();
    if (!json.success || !json.data.token) throw new Error('Login failed');
    adminToken = json.data.token;
  });

  // 2b. Database Store & Fetch Test for Users
  await test('POST /api/v1/auth/register stores new user in DB and GET /me fetches it', async () => {
    const testEmail = `test.student.${Date.now()}@lpu.in`;
    const regRes = await fetch(`${BASE}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'Password@123',
        full_name: 'Ananya Sharma',
        reg_no: '12104567',
        phone: '+91 9811223344',
        year_of_study: 3,
        bio: 'Tech enthusiast and stage coordinator'
      })
    });
    const regJson = await regRes.json();
    if (!regJson.success || !regJson.data.token) throw new Error('Registration failed to store user in database');

    // Fetch user back from DB using /me
    const meRes = await fetch(`${BASE}/api/v1/auth/me`, {
      headers: { 'Authorization': `Bearer ${regJson.data.token}` }
    });
    const meJson = await meRes.json();
    if (!meJson.success || meJson.data.email !== testEmail || meJson.data.profile?.reg_no !== '12104567') {
      throw new Error('Failed to fetch stored user data from database');
    }
  });

  await test('GET /api/v1/auth/database-status returns live database connection & storage health', async () => {
    const res = await fetch(`${BASE}/api/v1/auth/database-status`);
    const json = await res.json();
    if (!json.success || !json.data.database_type || !json.data.data_counts) {
      throw new Error('Failed to retrieve database connection status');
    }
  });

  await test('POST /api/v1/auth/login works for Coordinator', async () => {
    const res = await fetch(`${BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'coordinator.techfest@lpu.in', password: 'Admin@123' })
    });
    const json = await res.json();
    if (!json.success || !json.data.token) throw new Error('Login failed');
    coordToken = json.data.token;
  });

  await test('POST /api/v1/auth/login works for Volunteer', async () => {
    const res = await fetch(`${BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rahul.12109845@lpu.in', password: 'Volunteer@123' })
    });
    const json = await res.json();
    if (!json.success || !json.data.token) throw new Error('Login failed');
    volToken = json.data.token;
  });

  // 3. Events test
  await test('GET /api/v1/events lists seeded LPU events', async () => {
    const res = await fetch(`${BASE}/api/v1/events`);
    const json = await res.json();
    if (!json.success || json.data.length < 2) throw new Error('Failed to fetch events');
  });

  // 4. Matching & Optimization test
  await test('POST /api/v1/events/evt-oneindia-2026/generate produces explainable recommendations', async () => {
    const res = await fetch(`${BASE}/api/v1/events/evt-oneindia-2026/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${coordToken}`
      },
      body: JSON.stringify({})
    });
    const json = await res.json();
    if (!json.success || !json.data.assignments || json.data.assignments.length === 0) {
      throw new Error('Matcher returned no assignments');
    }
    const first = json.data.assignments[0];
    if (!first.explanation || first.score === undefined) {
      throw new Error('Assignment lacks explanation or score');
    }
  });

  // 5. Live Roster & Operations test
  await test('GET /api/v1/operations/events/evt-oneindia-2026/live-roster returns real-time status', async () => {
    const res = await fetch(`${BASE}/api/v1/operations/events/evt-oneindia-2026/live-roster`, {
      headers: { 'Authorization': `Bearer ${coordToken}` }
    });
    const json = await res.json();
    if (!json.success || !json.data.shifts) throw new Error('Live roster failed');
  });

  // 6. Check-in test
  await test('POST /api/v1/operations/assignments/asg-1/check-in marks attendance', async () => {
    const res = await fetch(`${BASE}/api/v1/operations/assignments/asg-1/check-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${coordToken}`
      },
      body: JSON.stringify({ checkin_method: 'QR_SCAN' })
    });
    const json = await res.json();
    if (!json.success || json.data.status !== 'CHECKED_IN') throw new Error('Check-in failed');
  });

  // 7. Duty verification test
  await test('POST /api/v1/duty/assignments/asg-1/verify-duty creates cryptographic duty record', async () => {
    const res = await fetch(`${BASE}/api/v1/duty/assignments/asg-1/verify-duty`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${coordToken}`
      },
      body: JSON.stringify({ verified_hours: 5.5, notes: 'Full shift completed with distinction' })
    });
    const json = await res.json();
    if (!json.success || !json.data.verification_hash) throw new Error('Duty verification failed');
  });

  // 8. Standby Reallocation test
  await test('GET /api/v1/operations/shifts/shift-reg-morning/reallocation-standbys ranks available standbys', async () => {
    const res = await fetch(`${BASE}/api/v1/operations/shifts/shift-reg-morning/reallocation-standbys`, {
      headers: { 'Authorization': `Bearer ${coordToken}` }
    });
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) throw new Error('Reallocation query failed');
  });

  // 9. AI Assistive Features test
  await test('POST /api/v1/ai/plan-event returns structured role/shift recommendations', async () => {
    const res = await fetch(`${BASE}/api/v1/ai/plan-event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${coordToken}`
      },
      body: JSON.stringify({
        event_title: 'LPU National Hackathon 2026',
        event_type: 'Technical Competition',
        expected_attendees: 1200
      })
    });
    const json = await res.json();
    if (!json.success || !json.data.roles) throw new Error('AI event planning failed');
  });

  await test('POST /api/v1/ai/extract-skills extracts normalized skills from text', async () => {
    const res = await fetch(`${BASE}/api/v1/ai/extract-skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${volToken}`
      },
      body: JSON.stringify({ text: 'I am certified in first aid and have handled stage sound consoles at college fest.' })
    });
    const json = await res.json();
    if (!json.success || !json.data.extracted_skills.includes('Stage Sound & Lighting Tech')) {
      throw new Error('Skill extraction failed');
    }
  });

  // 10. University Analytics test
  await test('GET /api/v1/analytics/university-overview returns institutional summary', async () => {
    const res = await fetch(`${BASE}/api/v1/analytics/university-overview`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const json = await res.json();
    if (!json.success || !json.data.metrics) throw new Error('Analytics failed');
  });

  console.log(`\n=======================================================`);
  console.log(`TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log(`=======================================================`);

  server.close();
  if (failed > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('Test execution fatal error:', err);
  process.exit(1);
});
