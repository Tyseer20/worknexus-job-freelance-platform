import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db';
import { optionalAuth, type AuthedRequest } from '../auth';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM platform_supporters ORDER BY amount DESC, created_at DESC')
    .all() as Record<string, unknown>[];

  const totalPledged = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  res.json({
    totalPledged,
    supportersCount: rows.length,
    supporters: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      supporterName: r.supporter_name,
      organization: r.organization,
      arabicLabel: r.arabic_label,
      tier: r.tier,
      amount: r.amount,
      message: r.message,
      featured: Boolean(r.featured),
      createdAt: r.created_at,
    })),
  });
});

router.post('/', optionalAuth, (req: AuthedRequest, res) => {
  const { supporterName, organization, tier, amount, message } = req.body ?? {};
  const resolvedName = supporterName || req.user?.name;
  if (!resolvedName || !amount) {
    res.status(400).json({ error: 'Supporter name and sponsorship amount are required.' });
    return;
  }

  const id = `sup-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO platform_supporters (id, user_id, supporter_name, organization, arabic_label, tier, amount, message, featured, created_at)
    VALUES (?, ?, ?, ?, 'داعم للموقع', ?, ?, ?, 1, ?)
  `).run(
    id,
    req.user?.id || null,
    String(resolvedName).trim(),
    organization ? String(organization).trim() : null,
    String(tier || 'Community Backer').trim(),
    Number(amount),
    String(message || 'Supporting open hiring & independent builders on WorkNexus.').trim(),
    new Date().toISOString()
  );

  res.status(201).json({ id, message: 'Thank you for supporting the platform (داعم للموقع)!' });
});

export default router;
