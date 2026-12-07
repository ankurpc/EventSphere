const http = require('http');

function check(url) {
  return new Promise((resolve) => {
    const start = Date.now();
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          url,
          status: res.statusCode,
          size: Buffer.byteLength(data),
          timeMs: Date.now() - start,
          ok: res.statusCode >= 200 && res.statusCode < 400
        });
      });
    }).on('error', (err) => {
      resolve({ url, error: err.message, ok: false });
    });
  });
}

async function main() {
  console.log('--- Verifying Localhost Endpoints ---');
  const urls = [
    'http://127.0.0.1:5000/',
    'http://127.0.0.1:5000/api/v1/departments',
    'http://127.0.0.1:5000/api/v1/events',
    'http://127.0.0.1:5000/api/v1/auth/database-status',
    'http://127.0.0.1:3000/',
    'http://127.0.0.1:8000/health'
  ];

  for (const u of urls) {
    const res = await check(u);
    if (res.ok) {
      console.log(`[ONLINE] ${res.status} ${res.url} (${res.size} bytes in ${res.timeMs}ms)`);
    } else {
      console.log(`[OFFLINE] ${res.url}: ${res.error || res.status}`);
    }
  }
}

main();

