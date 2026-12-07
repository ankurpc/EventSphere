import postgres from './postgres.js';
import db from './db.js';

async function main() {
  console.log('====================================================');
  console.log('  EventSphere Database Migration & Seeding Tool');
  console.log('====================================================');

  const isPg = await postgres.init();
  if (!isPg) {
    console.log('\n[Status] PostgreSQL is not running or unreachable.');
    console.log('[Status] Active storage: backend/data/database.json (Persistent Disk DB)');
    console.log('[Info] To run migrations on PostgreSQL:');
    console.log('       1. Start your PostgreSQL service');
    console.log('       2. Set DATABASE_URL=postgresql://user:password@localhost:5432/eventsphere in backend/.env');
    console.log('       3. Re-run: npm run db:migrate\n');
    process.exit(0);
  }

  console.log('\n[Migrate] Running DDL migrations...');
  await postgres.runMigrations();

  console.log('[Seed] Syncing seed data to PostgreSQL...');
  try {
    // Sync Departments
    for (const d of db.data.departments) {
      await postgres.query(
        `INSERT INTO departments (id, name, code, description, contact_email, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
        [d.id, d.name, d.code, d.description, d.contact_email, d.is_active]
      );
    }

    // Sync Users
    for (const u of db.data.users) {
      await postgres.query(
        `INSERT INTO users (id, email, password_hash, full_name, phone, role, department_id, auth_provider)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role`,
        [u.id, u.email, u.password_hash, u.full_name, u.phone || '', u.role, u.department_id || null, 'LOCAL']
      );
    }

    // Sync Volunteer Profiles
    for (const vp of db.data.volunteer_profiles) {
      await postgres.query(
        `INSERT INTO volunteer_profiles (id, user_id, reg_no, department_id, year_of_study, cgpa, bio, total_verified_hours, average_rating, total_events_completed)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO UPDATE SET total_verified_hours = EXCLUDED.total_verified_hours, average_rating = EXCLUDED.average_rating`,
        [vp.id, vp.user_id, vp.reg_no, vp.department_id || null, vp.year_of_study || 2, vp.cgpa || 8.5, vp.bio || '', vp.total_verified_hours || 0, vp.average_rating || 5, vp.total_events_completed || 0]
      );
    }

    // Sync Skills
    for (const sk of db.data.skills) {
      await postgres.query(
        `INSERT INTO skills (id, name, category, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
        [sk.id, sk.name, sk.category, sk.description || '']
      );
    }

    // Sync Events
    for (const e of db.data.events) {
      await postgres.query(
        `INSERT INTO events (id, department_id, created_by, title, description, banner_url, venue_name, start_date, end_date, registration_deadline, status, risk_score)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, title = EXCLUDED.title`,
        [e.id, e.department_id, e.created_by, e.title, e.description, e.banner_url || '', e.venue_name, e.start_date, e.end_date, e.registration_deadline, e.status, e.risk_score || 0]
      );
    }

    console.log('[Seed] Data synced to PostgreSQL successfully!');
    const countRes = await postgres.query('SELECT count(*) FROM users');
    console.log(`[Status] PostgreSQL users table has ${countRes.rows[0].count} records.`);
  } catch (err) {
    console.error('[Seed] Error syncing to PostgreSQL:', err.message);
  } finally {
    await postgres.close();
  }
}

main();

