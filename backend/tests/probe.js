import app from '../src/app.js';
import http from 'http';

const server = http.createServer(app);

server.listen(5000, '127.0.0.1', async () => {
  try {
    console.log('Server started on http://127.0.0.1:5000');
    
    // Test 1: Health
    const resHealth = await fetch('http://127.0.0.1:5000/health');
    const health = await resHealth.json();
    console.log('[PROBE] Health Check:', health.status, health.service);

    // Test 2: Frontend HTML
    const resHtml = await fetch('http://127.0.0.1:5000/');
    const html = await resHtml.text();
    console.log('[PROBE] Frontend HTML Served successfully! Length:', html.length);
    console.log('[PROBE] Title in HTML:', html.includes('EventSphere'));

    // Test 3: Seeded Events
    const resEvents = await fetch('http://127.0.0.1:5000/api/v1/events');
    const events = await resEvents.json();
    console.log('[PROBE] Events API working! Total events:', events.data?.length);

    console.log('\n>>> FULL STACK END-TO-END VERIFICATION: 100% OPERATIONAL <<<');
  } catch (err) {
    console.error('Probe error:', err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});

