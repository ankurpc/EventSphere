import fs from 'fs';
import path from 'path';
import http from 'http';
import app from '../src/app.js';

const DB_PATH = path.resolve('backend/data/database.json');
const backup = fs.readFileSync(DB_PATH, 'utf8');
const server = http.createServer(app);

async function run() {
  await new Promise(resolve => server.listen(5098, '127.0.0.1', resolve));
  const BASE = 'http://127.0.0.1:5098';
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

  const tokens = {};

  await test('4-Role Login: Student, Coordinator, Dean, Authorities', async () => {
    const creds = [
      ['VOLUNTEER', 'rahul.12109845@lpu.in', 'Volunteer@123'],
      ['EVENT_COORDINATOR', 'coordinator.techfest@lpu.in', 'Admin@123'],
      ['DEPT_ADMIN', 'scse.head@lpu.in', 'Admin@123'],
      ['SUPER_ADMIN', 'admin@lpu.in', 'Admin@123']
    ];
    for (const [role, email, password] of creds) {
      const res = await fetch(`${BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const json = await res.json();
      if (!json.success || json.data.user.role !== role) {
        throw new Error(`Role mismatch for ${role}`);
      }
      tokens[role] = json.data.token;
    }
  });

  let createdMeetingId;
  await test('POST /api/v1/meetings schedules a campus meeting (Dean)', async () => {
    const res = await fetch(`${BASE}/api/v1/meetings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.DEPT_ADMIN}`
      },
      body: JSON.stringify({
        title: 'SCSE Event Workforce Review',
        meeting_type: 'DEAN_REVIEW',
        scheduled_at: '2026-12-10T11:00',
        duration_minutes: 45,
        location_or_link: 'Block 32 Dean Cabin',
        agenda: 'Review Sartaaj concert duty rosters',
        target_roles: ['VOLUNTEER', 'EVENT_COORDINATOR', 'DEPT_ADMIN']
      })
    });
    const json = await res.json();
    if (!json.success || !json.data.id) throw new Error('Meeting creation failed');
    createdMeetingId = json.data.id;
  });

  await test('GET /api/v1/meetings & POST /rsvp work for Student', async () => {
    const listRes = await fetch(`${BASE}/api/v1/meetings`, {
      headers: { Authorization: `Bearer ${tokens.VOLUNTEER}` }
    });
    const listJson = await listRes.json();
    if (!listJson.success || !listJson.data.some(m => m.id === createdMeetingId)) {
      throw new Error('Student cannot see targeted meeting');
    }

    const rsvpRes = await fetch(`${BASE}/api/v1/meetings/${createdMeetingId}/rsvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.VOLUNTEER}`
      },
      body: JSON.stringify({ status: 'ACCEPTED' })
    });
    const rsvpJson = await rsvpRes.json();
    if (!rsvpJson.success || !rsvpJson.data.rsvps.some(r => r.status === 'ACCEPTED')) {
      throw new Error('RSVP failed');
    }
  });

  await test('PATCH /api/v1/meetings/:id/status completes meeting with minutes', async () => {
    const res = await fetch(`${BASE}/api/v1/meetings/${createdMeetingId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.DEPT_ADMIN}`
      },
      body: JSON.stringify({ status: 'COMPLETED', notes: 'All shifts approved.' })
    });
    const json = await res.json();
    if (!json.success || json.data.status !== 'COMPLETED') throw new Error('Status update failed');
  });

  let createdIntvId;
  await test('POST /api/v1/meetings/interviews/direct & GET /interviews work', async () => {
    const res = await fetch(`${BASE}/api/v1/meetings/interviews/direct`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.EVENT_COORDINATOR}`
      },
      body: JSON.stringify({
        application_id: 'app-1',
        scheduled_at: '2026-12-09T14:30',
        location_or_link: 'Block 32 Interview Room 2'
      })
    });
    const json = await res.json();
    if (!json.success || !json.data.id) throw new Error('Direct interview scheduling failed');
    createdIntvId = json.data.id;

    const studentRes = await fetch(`${BASE}/api/v1/meetings/interviews`, {
      headers: { Authorization: `Bearer ${tokens.VOLUNTEER}` }
    });
    const studentJson = await studentRes.json();
    if (!studentJson.success || !studentJson.data.some(i => i.id === createdIntvId)) {
      throw new Error('Student cannot see their scheduled interview');
    }
  });

  console.log(`\nMEETINGS/LOGIN TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
  server.close();
  fs.writeFileSync(DB_PATH, backup, 'utf8');
  console.log('Restored previous database.json intact.');
  if (failed > 0) process.exit(1);
}

run().catch(err => {
  fs.writeFileSync(DB_PATH, backup, 'utf8');
  console.error(err);
  process.exit(1);
});
