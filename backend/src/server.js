import 'dotenv/config';
import app from './app.js';
import db from './db/db.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  // Connect and verify database
  console.log(`[Database] Initializing connection and schema checks...`);
  await db.init();
  const dbStatus = db.getDatabaseStatus();

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`  EventSphere Backend Server Started`);
    console.log(`  Institution: Lovely Professional University (LPU)`);
    console.log(`  Database:    ${dbStatus.database_type}`);
    console.log(`  Port:        http://localhost:${PORT}`);
    console.log(`  API Base:    http://localhost:${PORT}/api/v1`);
    console.log(`  Health:      http://localhost:${PORT}/health`);
    console.log(`  DB Status:   http://localhost:${PORT}/api/v1/auth/database-status`);
    console.log(`=======================================================`);
  });
}

startServer();
