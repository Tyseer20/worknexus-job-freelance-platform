import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  serializeUser,
  type AuthedRequest,
} from '../auth';
import type { UserRecord, UserRole } from '../types';

const router = Router();
const VALID_ROLES: UserRole[] = [
  'candidate',
  'recruiter',
  'freelancer',
  'client',
  'partner',
  'supporter',
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'WN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

router.post('/register', (req, res) => {
  const { name, email, password, role, title, companyName, location, bio, skills, portfolioUrl } =
    req.body ?? {};

  if (!name || !email || !password) {
    res.status(400).json({ error: 'Name, email, and password are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const chosenRole: UserRole = VALID_ROLES.includes(role) ? role : 'candidate';
  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const passwordHash = hashPassword(String(password));
  const skillsArr = Array.isArray(skills)
    ? skills.map(String)
    : typeof skills === 'string'
      ? skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, title, company_name, location, bio, skills_json, portfolio_url, avatar_initials, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    String(name).trim(),
    normalizedEmail,
    passwordHash,
    chosenRole,
    title ? String(title).trim() : `${chosenRole[0].toUpperCase()}${chosenRole.slice(1)} Member`,
    companyName ? String(companyName).trim() : null,
    location ? String(location).trim() : 'Remote',
    bio ? String(bio).trim() : 'Building and collaborating on WorkNexus.',
    JSON.stringify(skillsArr),
    portfolioUrl ? String(portfolioUrl).trim() : null,
    computeInitials(String(name)),
    now
  );

  // Auto-provision company profile if recruiter/partner signs up with a companyName
  if ((chosenRole === 'recruiter' || chosenRole === 'partner') && companyName) {
    const compId = `comp-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(`
      INSERT INTO companies (id, owner_id, name, tagline, description, culture_highlights_json, tech_stack_json, location, size, website, is_partner, partner_tier, cover_image, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      compId,
      id,
      String(companyName).trim(),
      'Modern engineering & product team hiring on WorkNexus.',
      `${String(companyName).trim()} leverages WorkNexus to hire full-time builders and collaborate with independent specialists.`,
      JSON.stringify(['Transparent compensation', 'Flexible work culture']),
      JSON.stringify(['TypeScript', 'Cloud', 'Mobile']),
      location ? String(location).trim() : 'Remote',
      '20-100 employees',
      portfolioUrl ? String(portfolioUrl).trim() : 'https://worknexus.dev',
      chosenRole === 'partner' ? 1 : 0,
      chosenRole === 'partner' ? 'Ecosystem Contributor' : null,
      '/images/hero-workspace.jpg',
      now
    );
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRecord;
  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  res.status(201).json({ token, user: serializeUser(user) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as unknown as
    | UserRecord
    | undefined;
  if (!user || !verifyPassword(String(password), user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  res.json({ token, user: serializeUser(user) });
});

router.post('/demo-switch', (req, res) => {
  const { role } = req.body ?? {};
  if (!VALID_ROLES.includes(role)) {
    res.status(400).json({ error: 'Invalid demo role requested.' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE role = ? LIMIT 1').get(role) as unknown as
    | UserRecord
    | undefined;
  if (!user) {
    res.status(404).json({ error: 'Demo account not found for role.' });
    return;
  }
  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  res.json({ token, user: serializeUser(user) });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const full = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as unknown as UserRecord;
  res.json({ user: serializeUser(full) });
});

router.patch('/profile', requireAuth, (req: AuthedRequest, res) => {
  const { name, title, companyName, location, bio, skills, portfolioUrl, role } = req.body ?? {};
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as unknown as UserRecord;

  const nextName = name ? String(name).trim() : current.name;
  const nextRole: UserRole = role && VALID_ROLES.includes(role) ? role : current.role;
  const nextSkills = Array.isArray(skills)
    ? JSON.stringify(skills.map(String))
    : typeof skills === 'string'
      ? JSON.stringify(
          skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      : current.skills_json;

  db.prepare(`
    UPDATE users
    SET name = ?, role = ?, title = ?, company_name = ?, location = ?, bio = ?, skills_json = ?, portfolio_url = ?, avatar_initials = ?
    WHERE id = ?
  `).run(
    nextName,
    nextRole,
    title ? String(title).trim() : current.title,
    companyName !== undefined ? (companyName ? String(companyName).trim() : null) : current.company_name,
    location ? String(location).trim() : current.location,
    bio !== undefined ? String(bio).trim() : current.bio,
    nextSkills,
    portfolioUrl !== undefined ? (portfolioUrl ? String(portfolioUrl).trim() : null) : current.portfolio_url,
    computeInitials(nextName),
    current.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(current.id) as unknown as UserRecord;
  const token = signToken({ sub: updated.id, email: updated.email, role: updated.role });
  res.json({ token, user: serializeUser(updated) });
});

export default router;
