import crypto from 'node:crypto';
import { Router } from 'express';
import { db, parseJsonArray } from '../db';
import { optionalAuth, requireAuth, type AuthedRequest } from '../auth';
import type { ApplicationStatus } from '../types';

const router = Router();

function formatJobRow(row: Record<string, unknown>, savedIds: Set<string>, appliedIds: Set<string>) {
  return {
    id: row.id,
    companyId: row.company_id,
    recruiterId: row.recruiter_id,
    title: row.title,
    department: row.department,
    employmentType: row.employment_type,
    workMode: row.work_mode,
    location: row.location,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    currency: row.currency,
    description: row.description,
    requirements: parseJsonArray(row.requirements_json),
    benefits: parseJsonArray(row.benefits_json),
    isPartnerBacked: Boolean(row.is_partner_backed),
    status: row.status,
    createdAt: row.created_at,
    saved: savedIds.has(String(row.id)),
    applied: appliedIds.has(String(row.id)),
    company: {
      id: row.company_id,
      name: row.company_name,
      tagline: row.company_tagline,
      description: row.company_description,
      cultureHighlights: parseJsonArray(row.company_culture_json),
      techStack: parseJsonArray(row.company_stack_json),
      location: row.company_location,
      size: row.company_size,
      website: row.company_website,
      isPartner: Boolean(row.company_is_partner),
      partnerTier: row.company_partner_tier,
      coverImage: row.company_cover_image,
    },
  };
}

router.get('/', optionalAuth, (req: AuthedRequest, res) => {
  const { q, workMode, department, minSalary, partnerOnly, savedOnly } = req.query;

  const conditions: string[] = ["j.status = 'open'"];
  const params: (string | number)[] = [];

  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push('(LOWER(j.title) LIKE ? OR LOWER(j.description) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(j.location) LIKE ?)');
    params.push(term, term, term, term);
  }
  if (workMode && workMode !== 'all') {
    conditions.push('j.work_mode = ?');
    params.push(String(workMode));
  }
  if (department && department !== 'all') {
    conditions.push('LOWER(j.department) = ?');
    params.push(String(department).toLowerCase());
  }
  if (minSalary && Number(minSalary) > 0) {
    conditions.push('j.salary_max >= ?');
    params.push(Number(minSalary));
  }
  if (partnerOnly === 'true') {
    conditions.push('j.is_partner_backed = 1');
  }

  const rows = db
    .prepare(
      `
      SELECT j.*,
        c.name AS company_name, c.tagline AS company_tagline, c.description AS company_description,
        c.culture_highlights_json AS company_culture_json, c.tech_stack_json AS company_stack_json,
        c.location AS company_location, c.size AS company_size, c.website AS company_website,
        c.is_partner AS company_is_partner, c.partner_tier AS company_partner_tier, c.cover_image AS company_cover_image
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY j.is_partner_backed DESC, j.created_at DESC
    `
    )
    .all(...params) as Record<string, unknown>[];

  const savedIds = new Set<string>();
  const appliedIds = new Set<string>();
  if (req.user) {
    const saved = db.prepare('SELECT job_id FROM saved_jobs WHERE user_id = ?').all(req.user.id) as {
      job_id: string;
    }[];
    saved.forEach((s) => savedIds.add(s.job_id));
    const applied = db
      .prepare('SELECT job_id FROM job_applications WHERE candidate_id = ?')
      .all(req.user.id) as { job_id: string }[];
    applied.forEach((a) => appliedIds.add(a.job_id));
  }

  let items = rows.map((r) => formatJobRow(r, savedIds, appliedIds));
  if (savedOnly === 'true') {
    items = items.filter((item) => item.saved);
  }

  res.json({ jobs: items });
});

router.get('/:id', optionalAuth, (req: AuthedRequest, res) => {
  const jobId = String(req.params.id);
  const row = db
    .prepare(
      `
      SELECT j.*,
        c.name AS company_name, c.tagline AS company_tagline, c.description AS company_description,
        c.culture_highlights_json AS company_culture_json, c.tech_stack_json AS company_stack_json,
        c.location AS company_location, c.size AS company_size, c.website AS company_website,
        c.is_partner AS company_is_partner, c.partner_tier AS company_partner_tier, c.cover_image AS company_cover_image
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.id = ?
    `
    )
    .get(jobId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Job listing not found.' });
    return;
  }

  const savedIds = new Set<string>();
  const appliedIds = new Set<string>();
  if (req.user) {
    const saved = db
      .prepare('SELECT job_id FROM saved_jobs WHERE user_id = ? AND job_id = ?')
      .get(req.user.id, jobId);
    if (saved) savedIds.add(jobId);
    const applied = db
      .prepare('SELECT job_id FROM job_applications WHERE candidate_id = ? AND job_id = ?')
      .get(req.user.id, jobId);
    if (applied) appliedIds.add(jobId);
  }

  const applicantsCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM job_applications WHERE job_id = ?').get(jobId) as {
      cnt: number;
    }
  ).cnt;

  res.json({ job: { ...formatJobRow(row, savedIds, appliedIds), applicantsCount } });
});

router.post('/', requireAuth, (req: AuthedRequest, res) => {
  const {
    title,
    department,
    employmentType,
    workMode,
    location,
    salaryMin,
    salaryMax,
    description,
    requirements,
    benefits,
    companyName,
    isPartnerBacked,
  } = req.body ?? {};

  if (!title || !description || !location) {
    res.status(400).json({ error: 'Title, description, and location are required.' });
    return;
  }

  const now = new Date().toISOString();
  let company = db.prepare('SELECT * FROM companies WHERE owner_id = ? LIMIT 1').get(req.user!.id) as
    | { id: string; is_partner: number }
    | undefined;

  if (!company) {
    const compId = `comp-${crypto.randomUUID().slice(0, 8)}`;
    const resolvedName = companyName || req.user!.company_name || `${req.user!.name} Labs`;
    db.prepare(`
      INSERT INTO companies (id, owner_id, name, tagline, description, culture_highlights_json, tech_stack_json, location, size, website, is_partner, partner_tier, cover_image, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      compId,
      req.user!.id,
      String(resolvedName),
      'Innovative product & engineering team hiring globally.',
      `${resolvedName} is expanding its team via WorkNexus.`,
      JSON.stringify(['Transparent growth paths', 'Flexible collaboration']),
      JSON.stringify(['TypeScript', 'Cloud', 'Modern Web']),
      String(location),
      '50-150 employees',
      req.user!.portfolio_url || 'https://worknexus.dev',
      req.user!.role === 'partner' ? 1 : 0,
      req.user!.role === 'partner' ? 'Strategic Partner' : null,
      '/images/engineering-team.jpg',
      now
    );
    company = { id: compId, is_partner: req.user!.role === 'partner' ? 1 : 0 };
  }

  const jobId = `job-${crypto.randomUUID().slice(0, 8)}`;
  const reqList = Array.isArray(requirements)
    ? requirements
    : String(requirements || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
  const benList = Array.isArray(benefits)
    ? benefits
    : String(benefits || 'Competitive equity,Remote flexibility,Learning budget')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  db.prepare(`
    INSERT INTO jobs (id, company_id, recruiter_id, title, department, employment_type, work_mode, location, salary_min, salary_max, currency, description, requirements_json, benefits_json, is_partner_backed, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, 'open', ?)
  `).run(
    jobId,
    company.id,
    req.user!.id,
    String(title).trim(),
    String(department || 'Engineering').trim(),
    String(employmentType || 'full-time').trim(),
    ['remote', 'hybrid', 'onsite'].includes(String(workMode)) ? String(workMode) : 'remote',
    String(location).trim(),
    Number(salaryMin) || 100000,
    Number(salaryMax) || 145000,
    String(description).trim(),
    JSON.stringify(reqList.length ? reqList : ['Strong engineering fundamentals', 'Collaborative ownership']),
    JSON.stringify(benList),
    isPartnerBacked || company.is_partner ? 1 : 0,
    now
  );

  res.status(201).json({ id: jobId, message: 'Job listing published successfully.' });
});

router.post('/:id/save', requireAuth, (req: AuthedRequest, res) => {
  const jobId = String(req.params.id);
  const exists = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!exists) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }

  const saved = db
    .prepare('SELECT job_id FROM saved_jobs WHERE user_id = ? AND job_id = ?')
    .get(req.user!.id, jobId);

  if (saved) {
    db.prepare('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?').run(req.user!.id, jobId);
    res.json({ saved: false });
  } else {
    db.prepare('INSERT INTO saved_jobs (user_id, job_id, created_at) VALUES (?, ?, ?)').run(
      req.user!.id,
      jobId,
      new Date().toISOString()
    );
    res.json({ saved: true });
  }
});

router.post('/:id/apply', requireAuth, (req: AuthedRequest, res) => {
  const jobId = String(req.params.id);
  const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM job_applications WHERE job_id = ? AND candidate_id = ?')
    .get(jobId, req.user!.id);
  if (existing) {
    res.status(409).json({ error: 'You have already applied to this role.' });
    return;
  }

  const { coverNote, portfolioUrl, expectedSalary } = req.body ?? {};
  const id = `app-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO job_applications (id, job_id, candidate_id, cover_note, portfolio_url, expected_salary, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?)
  `).run(
    id,
    jobId,
    req.user!.id,
    String(coverNote || 'Excited to contribute my experience to your engineering team.').trim(),
    portfolioUrl ? String(portfolioUrl).trim() : req.user!.portfolio_url,
    expectedSalary ? Number(expectedSalary) : null,
    new Date().toISOString()
  );

  res.status(201).json({ id, status: 'submitted', message: 'Application submitted!' });
});

router.get('/:id/applications', requireAuth, (req: AuthedRequest, res) => {
  const jobId = String(req.params.id);
  const rows = db
    .prepare(
      `
      SELECT a.*, u.name AS candidate_name, u.email AS candidate_email, u.title AS candidate_title,
             u.location AS candidate_location, u.skills_json AS candidate_skills, u.avatar_initials
      FROM job_applications a
      JOIN users u ON u.id = a.candidate_id
      WHERE a.job_id = ?
      ORDER BY a.created_at DESC
    `
    )
    .all(jobId) as Record<string, unknown>[];

  res.json({
    applications: rows.map((r) => ({
      id: r.id,
      jobId: r.job_id,
      candidateId: r.candidate_id,
      candidateName: r.candidate_name,
      candidateEmail: r.candidate_email,
      candidateTitle: r.candidate_title,
      candidateLocation: r.candidate_location,
      candidateSkills: parseJsonArray(r.candidate_skills),
      avatarInitials: r.avatar_initials,
      coverNote: r.cover_note,
      portfolioUrl: r.portfolio_url,
      expectedSalary: r.expected_salary,
      status: r.status,
      createdAt: r.created_at,
    })),
  });
});

router.patch('/applications/:appId/status', requireAuth, (req: AuthedRequest, res) => {
  const appId = String(req.params.appId);
  const validStatuses: ApplicationStatus[] = ['submitted', 'reviewing', 'interview', 'offer', 'rejected'];
  const { status } = req.body ?? {};
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }

  const appRow = db
    .prepare(
      `
      SELECT a.id, j.recruiter_id
      FROM job_applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.id = ?
    `
    )
    .get(appId) as { id: string; recruiter_id: string } | undefined;

  if (!appRow) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }

  db.prepare('UPDATE job_applications SET status = ? WHERE id = ?').run(status, appId);
  res.json({ id: appId, status });
});

export default router;
