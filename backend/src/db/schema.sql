-- ============================================================================
-- EventSphere: PostgreSQL Database Schema
-- Pilot: Lovely Professional University (LPU)
-- ============================================================================

CREATE TABLE IF NOT EXISTS departments (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,
    contact_email VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(30) NOT NULL DEFAULT 'VOLUNTEER',
    department_id VARCHAR(50) REFERENCES departments(id) ON DELETE SET NULL,
    auth_provider VARCHAR(30) NOT NULL DEFAULT 'LOCAL',
    provider_id VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS volunteer_profiles (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    reg_no VARCHAR(50) NOT NULL UNIQUE,
    department_id VARCHAR(50) REFERENCES departments(id) ON DELETE RESTRICT,
    year_of_study SMALLINT NOT NULL DEFAULT 2,
    cgpa NUMERIC(3, 2),
    bio TEXT,
    total_verified_hours NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    average_rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00,
    total_events_completed INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS skills (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(60) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS volunteer_skills (
    id VARCHAR(50) PRIMARY KEY,
    volunteer_profile_id VARCHAR(50) NOT NULL REFERENCES volunteer_profiles(id) ON DELETE CASCADE,
    skill_id VARCHAR(50) NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    proficiency_level SMALLINT NOT NULL DEFAULT 3,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(volunteer_profile_id, skill_id)
);

CREATE TABLE IF NOT EXISTS volunteer_availability (
    id VARCHAR(50) PRIMARY KEY,
    volunteer_profile_id VARCHAR(50) NOT NULL REFERENCES volunteer_profiles(id) ON DELETE CASCADE,
    day_of_week SMALLINT DEFAULT 1,
    start_time VARCHAR(20) NOT NULL,
    end_time VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
    id VARCHAR(50) PRIMARY KEY,
    department_id VARCHAR(50) NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    created_by VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    banner_url TEXT,
    venue_name VARCHAR(150) NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    registration_deadline TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    risk_score NUMERIC(3, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_roles (
    id VARCHAR(50) PRIMARY KEY,
    event_id VARCHAR(50) NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    capacity INTEGER NOT NULL DEFAULT 1,
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS role_required_skills (
    id VARCHAR(50) PRIMARY KEY,
    event_role_id VARCHAR(50) NOT NULL REFERENCES event_roles(id) ON DELETE CASCADE,
    skill_id VARCHAR(50) NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
    min_proficiency SMALLINT NOT NULL DEFAULT 1,
    is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_role_id, skill_id)
);

CREATE TABLE IF NOT EXISTS shifts (
    id VARCHAR(50) PRIMARY KEY,
    event_role_id VARCHAR(50) NOT NULL REFERENCES event_roles(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    reporting_location VARCHAR(150) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 1,
    min_capacity INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
    id VARCHAR(50) PRIMARY KEY,
    event_id VARCHAR(50) NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    volunteer_profile_id VARCHAR(50) NOT NULL REFERENCES volunteer_profiles(id) ON DELETE CASCADE,
    preferred_role_id VARCHAR(50) REFERENCES event_roles(id) ON DELETE SET NULL,
    statement TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'APPLIED',
    screening_notes TEXT,
    ai_extracted_skills JSONB DEFAULT '[]'::jsonb,
    ai_summary TEXT,
    waitlist_position INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_id, volunteer_profile_id)
);

CREATE TABLE IF NOT EXISTS interviews (
    id VARCHAR(50) PRIMARY KEY,
    application_id VARCHAR(50) NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
    interviewer_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 15,
    location_or_link VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS interview_evaluations (
    id VARCHAR(50) PRIMARY KEY,
    interview_id VARCHAR(50) NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
    evaluator_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    communication_score SMALLINT NOT NULL DEFAULT 4,
    commitment_score SMALLINT NOT NULL DEFAULT 4,
    skill_score SMALLINT NOT NULL DEFAULT 4,
    total_score NUMERIC(4, 2) NOT NULL DEFAULT 4.00,
    notes TEXT,
    recommendation VARCHAR(20) NOT NULL DEFAULT 'SELECT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assignments (
    id VARCHAR(50) PRIMARY KEY,
    shift_id VARCHAR(50) NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
    volunteer_profile_id VARCHAR(50) NOT NULL REFERENCES volunteer_profiles(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'RECOMMENDED',
    score NUMERIC(5, 4) NOT NULL DEFAULT 0.0000,
    score_breakdown JSONB DEFAULT '{}'::jsonb,
    explanation TEXT NOT NULL,
    assigned_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(shift_id, volunteer_profile_id)
);

CREATE TABLE IF NOT EXISTS attendance_logs (
    id VARCHAR(50) PRIMARY KEY,
    assignment_id VARCHAR(50) NOT NULL UNIQUE REFERENCES assignments(id) ON DELETE CASCADE,
    check_in_time TIMESTAMPTZ,
    check_out_time TIMESTAMPTZ,
    checkin_method VARCHAR(30) NOT NULL DEFAULT 'COORDINATOR_TOGGLE',
    verified_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS duty_records (
    id VARCHAR(50) PRIMARY KEY,
    assignment_id VARCHAR(50) NOT NULL UNIQUE REFERENCES assignments(id) ON DELETE RESTRICT,
    volunteer_profile_id VARCHAR(50) NOT NULL REFERENCES volunteer_profiles(id) ON DELETE RESTRICT,
    event_id VARCHAR(50) NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    verified_hours NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    verification_hash VARCHAR(64) NOT NULL UNIQUE,
    verified_by VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS badges (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    icon VARCHAR(60) NOT NULL,
    required_hours NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS volunteer_badges (
    id VARCHAR(50) PRIMARY KEY,
    volunteer_profile_id VARCHAR(50) NOT NULL REFERENCES volunteer_profiles(id) ON DELETE CASCADE,
    badge_id VARCHAR(50) NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    awarded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(volunteer_profile_id, badge_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) NOT NULL,
    link VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id VARCHAR(50) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Fast Lookup
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_volunteer_reg_no ON volunteer_profiles(reg_no);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_assignments_shift ON assignments(shift_id, status);
CREATE INDEX IF NOT EXISTS idx_duty_hash ON duty_records(verification_hash);

