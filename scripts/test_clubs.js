const http = require('http');

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port: 5000,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => resolve(JSON.parse(raw)));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:5000${path}`, res => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => resolve(JSON.parse(raw)));
    }).on('error', reject);
  });
}

async function run() {
  console.log('--- Testing Clubs & Departments API ---');
  const initial = await get('/api/v1/departments');
  console.log(`Initial clubs count: ${initial.data.length}`);
  console.log('Existing club codes:', initial.data.map(c => c.code).join(', '));

  // Add new club: Google Developer Student Clubs (GDSC LPU)
  const newClub = {
    name: 'Google Developer Student Clubs LPU',
    code: 'GDSC-LPU',
    category: 'Technical & Innovation Club',
    contact_email: 'gdsc@lpu.in',
    lead_name: 'Aman Sharma',
    description: 'Community group for university students interested in Google developer technologies, Android, Cloud, and AI.'
  };

  const createRes = await post('/api/v1/departments', newClub);
  console.log('Create Club Response:', createRes.message, 'ID:', createRes.data?.id);

  const updated = await get('/api/v1/departments');
  console.log(`Updated clubs count: ${updated.data.length}`);
  const found = updated.data.find(c => c.code === 'GDSC-LPU');
  if (found) {
    console.log('[SUCCESS] GDSC-LPU persisted and returned in club listing!');
  } else {
    console.error('[FAIL] GDSC-LPU not found in clubs listing');
    process.exit(1);
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

