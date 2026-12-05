import crypto from 'node:crypto';
import { Router } from 'express';
import { db, parseJsonArray } from '../db';
import { requireAuth, type AuthedRequest } from '../auth';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db
    .prepare(
      `
      SELECT p.*, u.name AS contact_name, u.email AS contact_email
      FROM partner_organizations p
      JOIN users u ON u.id = p.user_id
      ORDER BY p.created_at DESC
    `
    )
    .all() as Record<string, unknown>[];

  res.json({
    partners: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      companyName: r.company_name,
      arabicLabel: r.arabic_label,
      tier: r.tier,
      industry: r.industry,
      headquarters: r.headquarters,
      contributionSummary: r.contribution_summary,
      coHostedInitiatives: parseJsonArray(r.co_hosted_initiatives_json),
      openRolesCount: r.open_roles_count,
      status: r.status,
      contactName: r.contact_name,
      createdAt: r.created_at,
    })),
  });
});

router.post('/', requireAuth, (req: AuthedRequest, res) => {
  const { companyName, tier, industry, headquarters, contributionSummary, initiativeTitle, openRolesCount } =
    req.body ?? {};
  if (!companyName || !contributionSummary) {
    res.status(400).json({ error: 'Company name and contribution summary are required.' });
    return;
  }

  const id = `part-${crypto.randomUUID().slice(0, 8)}`;
  const initiatives = initiativeTitle ? [String(initiativeTitle).trim()] : ['Joint Talent Cohort 2026'];

  db.prepare(`
    INSERT INTO partner_organizations (id, user_id, company_name, arabic_label, tier, industry, headquarters, contribution_summary, co_hosted_initiatives_json, open_roles_count, status, created_at)
    VALUES (?, ?, ?, 'شركة مساهمة', ?, ?, ?, ?, ?, ?, 'verified', ?)
  `).run(
    id,
    req.user!.id,
    String(companyName).trim(),
    String(tier || 'Hiring Cohort').trim(),
    String(industry || 'Technology').trim(),
    String(headquarters || 'Global / Remote').trim(),
    String(contributionSummary).trim(),
    JSON.stringify(initiatives),
    Number(openRolesCount) || 3,
    new Date().toISOString()
  );

  res.status(201).json({ id, message: 'Contributing Partner Company (شركة مساهمة) registered!' });
});

router.post('/:id/initiatives', requireAuth, (req: AuthedRequest, res) => {
  const partnerId = String(req.params.id);
  const { initiativeTitle } = req.body ?? {};
  if (!initiativeTitle || !String(initiativeTitle).trim()) {
    res.status(400).json({ error: 'Initiative title is required.' });
    return;
  }

  const partner = db.prepare('SELECT * FROM partner_organizations WHERE id = ?').get(partnerId) as
    | Record<string, unknown>
    | undefined;
  if (!partner) {
    res.status(404).json({ error: 'Partner organization not found.' });
    return;
  }

  const initiatives = parseJsonArray<string>(partner.co_hosted_initiatives_json);
  initiatives.unshift(String(initiativeTitle).trim());

  db.prepare('UPDATE partner_organizations SET co_hosted_initiatives_json = ? WHERE id = ?').run(
    JSON.stringify(initiatives),
    partnerId
  );

  res.json({ id: partnerId, coHostedInitiatives: initiatives });
});

export default router;
