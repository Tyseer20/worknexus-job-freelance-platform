import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'worknexus.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    title TEXT NOT NULL,
    company_name TEXT,
    location TEXT NOT NULL,
    bio TEXT NOT NULL,
    skills_json TEXT NOT NULL DEFAULT '[]',
    portfolio_url TEXT,
    avatar_initials TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS companies (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    culture_highlights_json TEXT NOT NULL DEFAULT '[]',
    tech_stack_json TEXT NOT NULL DEFAULT '[]',
    location TEXT NOT NULL,
    size TEXT NOT NULL,
    website TEXT NOT NULL,
    is_partner INTEGER NOT NULL DEFAULT 0,
    partner_tier TEXT,
    cover_image TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL,
    recruiter_id TEXT NOT NULL,
    title TEXT NOT NULL,
    department TEXT NOT NULL,
    employment_type TEXT NOT NULL,
    work_mode TEXT NOT NULL,
    location TEXT NOT NULL,
    salary_min INTEGER NOT NULL,
    salary_max INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    description TEXT NOT NULL,
    requirements_json TEXT NOT NULL DEFAULT '[]',
    benefits_json TEXT NOT NULL DEFAULT '[]',
    is_partner_backed INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL,
    FOREIGN KEY (company_id) REFERENCES companies(id),
    FOREIGN KEY (recruiter_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS saved_jobs (
    user_id TEXT NOT NULL,
    job_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, job_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS job_applications (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL,
    candidate_id TEXT NOT NULL,
    cover_note TEXT NOT NULL,
    portfolio_url TEXT,
    expected_salary INTEGER,
    status TEXT NOT NULL DEFAULT 'submitted',
    created_at TEXT NOT NULL,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (candidate_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS freelance_services (
    id TEXT PRIMARY KEY,
    freelancer_id TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    deliverables_json TEXT NOT NULL DEFAULT '[]',
    price INTEGER NOT NULL,
    delivery_days INTEGER NOT NULL,
    rating REAL NOT NULL DEFAULT 4.9,
    completed_count INTEGER NOT NULL DEFAULT 0,
    cover_image TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (freelancer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS freelance_projects (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    budget_min INTEGER NOT NULL,
    budget_max INTEGER NOT NULL,
    timeline_days INTEGER NOT NULL,
    skills_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL,
    FOREIGN KEY (client_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS proposals (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    freelancer_id TEXT NOT NULL,
    cover_letter TEXT NOT NULL,
    proposed_price INTEGER NOT NULL,
    delivery_days INTEGER NOT NULL,
    deliverables_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    FOREIGN KEY (project_id) REFERENCES freelance_projects(id) ON DELETE CASCADE,
    FOREIGN KEY (freelancer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS contracts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_id TEXT NOT NULL,
    client_id TEXT NOT NULL,
    freelancer_id TEXT NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    milestones_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    FOREIGN KEY (client_id) REFERENCES users(id),
    FOREIGN KEY (freelancer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS partner_organizations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    company_name TEXT NOT NULL,
    arabic_label TEXT NOT NULL DEFAULT 'شركة مساهمة',
    tier TEXT NOT NULL,
    industry TEXT NOT NULL,
    headquarters TEXT NOT NULL,
    contribution_summary TEXT NOT NULL,
    co_hosted_initiatives_json TEXT NOT NULL DEFAULT '[]',
    open_roles_count INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'verified',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS platform_supporters (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    supporter_name TEXT NOT NULL,
    organization TEXT,
    arabic_label TEXT NOT NULL DEFAULT 'داعم للموقع',
    tier TEXT NOT NULL,
    amount INTEGER NOT NULL,
    message TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );
`);

export function parseJsonArray<T = string>(raw: unknown): T[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
