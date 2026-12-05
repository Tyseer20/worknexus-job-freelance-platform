import crypto from 'node:crypto';
import { Router } from 'express';
import { db, parseJsonArray } from '../db';
import { requireAuth, type AuthedRequest } from '../auth';
import type { MilestoneItem } from '../types';

const router = Router();

router.get('/services', (req, res) => {
  const { q, category } = req.query;
  const conditions: string[] = ['1=1'];
  const params: string[] = [];

  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push('(LOWER(s.title) LIKE ? OR LOWER(s.tagline) LIKE ? OR LOWER(u.name) LIKE ?)');
    params.push(term, term, term);
  }
  if (category && category !== 'all') {
    conditions.push('LOWER(s.category) = ?');
    params.push(String(category).toLowerCase());
  }

  const rows = db
    .prepare(
      `
      SELECT s.*, u.name AS freelancer_name, u.title AS freelancer_title, u.location AS freelancer_location,
             u.skills_json AS freelancer_skills, u.avatar_initials
      FROM freelance_services s
      JOIN users u ON u.id = s.freelancer_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY s.completed_count DESC, s.created_at DESC
    `
    )
    .all(...params) as Record<string, unknown>[];

  res.json({
    services: rows.map((r) => ({
      id: r.id,
      freelancerId: r.freelancer_id,
      title: r.title,
      category: r.category,
      tagline: r.tagline,
      description: r.description,
      deliverables: parseJsonArray(r.deliverables_json),
      price: r.price,
      deliveryDays: r.delivery_days,
      rating: r.rating,
      completedCount: r.completed_count,
      coverImage: r.cover_image,
      createdAt: r.created_at,
      freelancer: {
        id: r.freelancer_id,
        name: r.freelancer_name,
        title: r.freelancer_title,
        location: r.freelancer_location,
        skills: parseJsonArray(r.freelancer_skills),
        avatarInitials: r.avatar_initials,
      },
    })),
  });
});

router.post('/services', requireAuth, (req: AuthedRequest, res) => {
  const { title, category, tagline, description, deliverables, price, deliveryDays } = req.body ?? {};
  if (!title || !description || !price) {
    res.status(400).json({ error: 'Title, description, and price are required.' });
    return;
  }

  const id = `srv-${crypto.randomUUID().slice(0, 8)}`;
  const delivList = Array.isArray(deliverables)
    ? deliverables
    : String(deliverables || 'Architecture specification,Production implementation,Handoff & documentation')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  db.prepare(`
    INSERT INTO freelance_services (id, freelancer_id, title, category, tagline, description, deliverables_json, price, delivery_days, rating, completed_count, cover_image, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, '/images/remote-freelance.jpg', ?)
  `).run(
    id,
    req.user!.id,
    String(title).trim(),
    String(category || 'Full-Stack Engineering').trim(),
    String(tagline || title).trim(),
    String(description).trim(),
    JSON.stringify(delivList),
    Number(price),
    Number(deliveryDays) || 10,
    new Date().toISOString()
  );

  res.status(201).json({ id, message: 'Freelance service published.' });
});

router.post('/services/:id/order', requireAuth, (req: AuthedRequest, res) => {
  const serviceId = String(req.params.id);
  const srv = db.prepare('SELECT * FROM freelance_services WHERE id = ?').get(serviceId) as
    | Record<string, unknown>
    | undefined;
  if (!srv) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }

  const contractId = `ctr-${crypto.randomUUID().slice(0, 8)}`;
  const amount = Number(srv.price);
  const half = Math.round(amount / 2);
  const milestones: MilestoneItem[] = [
    { id: 'ms-1', title: 'Kickoff & Architecture Sign-off', amount: half, status: 'in_progress' },
    { id: 'ms-2', title: 'Final Deliverables & QA', amount: amount - half, status: 'pending' },
  ];

  db.prepare(`
    INSERT INTO contracts (id, title, source_type, source_id, client_id, freelancer_id, amount, status, milestones_json, created_at)
    VALUES (?, ?, 'service_order', ?, ?, ?, ?, 'active', ?, ?)
  `).run(
    contractId,
    String(srv.title),
    String(srv.id),
    req.user!.id,
    String(srv.freelancer_id),
    amount,
    JSON.stringify(milestones),
    new Date().toISOString()
  );

  db.prepare('UPDATE freelance_services SET completed_count = completed_count + 1 WHERE id = ?').run(
    serviceId
  );

  res.status(201).json({ contractId, message: 'Service ordered and contract created.' });
});

router.get('/projects', (req, res) => {
  const { q, category } = req.query;
  const conditions: string[] = ['1=1'];
  const params: string[] = [];

  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push('(LOWER(p.title) LIKE ? OR LOWER(p.description) LIKE ?)');
    params.push(term, term);
  }
  if (category && category !== 'all') {
    conditions.push('LOWER(p.category) = ?');
    params.push(String(category).toLowerCase());
  }

  const projects = db
    .prepare(
      `
      SELECT p.*, u.name AS client_name, u.company_name AS client_company, u.avatar_initials AS client_initials
      FROM freelance_projects p
      JOIN users u ON u.id = p.client_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.created_at DESC
    `
    )
    .all(...params) as Record<string, unknown>[];

  const allProposals = db
    .prepare(
      `
      SELECT pr.*, u.name AS freelancer_name, u.title AS freelancer_title, u.avatar_initials AS freelancer_initials
      FROM proposals pr
      JOIN users u ON u.id = pr.freelancer_id
      ORDER BY pr.created_at DESC
    `
    )
    .all() as Record<string, unknown>[];

  const byProject = new Map<string, unknown[]>();
  for (const pr of allProposals) {
    const pid = String(pr.project_id);
    const list = byProject.get(pid) || [];
    list.push({
      id: pr.id,
      projectId: pr.project_id,
      freelancerId: pr.freelancer_id,
      freelancerName: pr.freelancer_name,
      freelancerTitle: pr.freelancer_title,
      freelancerInitials: pr.freelancer_initials,
      coverLetter: pr.cover_letter,
      proposedPrice: pr.proposed_price,
      deliveryDays: pr.delivery_days,
      deliverables: parseJsonArray(pr.deliverables_json),
      status: pr.status,
      createdAt: pr.created_at,
    });
    byProject.set(pid, list);
  }

  res.json({
    projects: projects.map((p) => ({
      id: p.id,
      clientId: p.client_id,
      clientName: p.client_name,
      clientCompany: p.client_company,
      clientInitials: p.client_initials,
      title: p.title,
      category: p.category,
      description: p.description,
      budgetMin: p.budget_min,
      budgetMax: p.budget_max,
      timelineDays: p.timeline_days,
      skills: parseJsonArray(p.skills_json),
      status: p.status,
      createdAt: p.created_at,
      proposals: byProject.get(String(p.id)) || [],
    })),
  });
});

router.post('/projects', requireAuth, (req: AuthedRequest, res) => {
  const { title, category, description, budgetMin, budgetMax, timelineDays, skills } = req.body ?? {};
  if (!title || !description) {
    res.status(400).json({ error: 'Project title and description are required.' });
    return;
  }

  const id = `prj-${crypto.randomUUID().slice(0, 8)}`;
  const skillList = Array.isArray(skills)
    ? skills
    : String(skills || 'TypeScript,API Integration')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  db.prepare(`
    INSERT INTO freelance_projects (id, client_id, title, category, description, budget_min, budget_max, timeline_days, skills_json, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
  `).run(
    id,
    req.user!.id,
    String(title).trim(),
    String(category || 'Engineering').trim(),
    String(description).trim(),
    Number(budgetMin) || 2000,
    Number(budgetMax) || 5000,
    Number(timelineDays) || 14,
    JSON.stringify(skillList),
    new Date().toISOString()
  );

  res.status(201).json({ id, message: 'Custom freelance brief posted.' });
});

router.post('/projects/:id/proposals', requireAuth, (req: AuthedRequest, res) => {
  const projectId = String(req.params.id);
  const project = db.prepare('SELECT id FROM freelance_projects WHERE id = ?').get(projectId);
  if (!project) {
    res.status(404).json({ error: 'Project brief not found.' });
    return;
  }

  const { coverLetter, proposedPrice, deliveryDays, deliverables } = req.body ?? {};
  if (!coverLetter || !proposedPrice) {
    res.status(400).json({ error: 'Cover letter and proposed price are required.' });
    return;
  }

  const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
  const delivList = Array.isArray(deliverables)
    ? deliverables
    : String(deliverables || 'Milestone 1: Core Build,Milestone 2: Final Polish')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  db.prepare(`
    INSERT INTO proposals (id, project_id, freelancer_id, cover_letter, proposed_price, delivery_days, deliverables_json, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(
    id,
    projectId,
    req.user!.id,
    String(coverLetter).trim(),
    Number(proposedPrice),
    Number(deliveryDays) || 14,
    JSON.stringify(delivList),
    new Date().toISOString()
  );

  res.status(201).json({ id, message: 'Proposal submitted!' });
});

router.post('/projects/:id/hire', requireAuth, (req: AuthedRequest, res) => {
  const projectId = String(req.params.id);
  const { proposalId } = req.body ?? {};
  const project = db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(projectId) as
    | Record<string, unknown>
    | undefined;
  const proposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND project_id = ?').get(
    String(proposalId || ''),
    projectId
  ) as Record<string, unknown> | undefined;

  if (!project || !proposal) {
    res.status(404).json({ error: 'Project or proposal not found.' });
    return;
  }

  db.prepare("UPDATE proposals SET status = 'accepted' WHERE id = ?").run(String(proposalId));
  db.prepare("UPDATE proposals SET status = 'declined' WHERE project_id = ? AND id != ?").run(
    projectId,
    String(proposalId)
  );
  db.prepare("UPDATE freelance_projects SET status = 'in_progress' WHERE id = ?").run(projectId);

  const amount = Number(proposal.proposed_price);
  const delivs = parseJsonArray<string>(proposal.deliverables_json);
  const milestones: MilestoneItem[] = (delivs.length ? delivs : ['Project Delivery']).map((d, idx) => ({
    id: `ms-${idx + 1}`,
    title: d,
    amount: Math.round(amount / (delivs.length || 1)),
    status: idx === 0 ? 'in_progress' : 'pending',
  }));

  const contractId = `ctr-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO contracts (id, title, source_type, source_id, client_id, freelancer_id, amount, status, milestones_json, created_at)
    VALUES (?, ?, 'project_hire', ?, ?, ?, ?, 'active', ?, ?)
  `).run(
    contractId,
    String(project.title),
    String(project.id),
    String(project.client_id),
    String(proposal.freelancer_id),
    amount,
    JSON.stringify(milestones),
    new Date().toISOString()
  );

  res.status(201).json({ contractId, message: 'Freelancer hired and contract started.' });
});

router.patch('/contracts/:contractId/milestones/:milestoneId', requireAuth, (req: AuthedRequest, res) => {
  const contractId = String(req.params.contractId);
  const milestoneId = String(req.params.milestoneId);
  const { status } = req.body ?? {};
  const valid = ['pending', 'in_progress', 'submitted', 'approved'];
  if (!valid.includes(status)) {
    res.status(400).json({ error: 'Invalid milestone status.' });
    return;
  }

  const ctr = db.prepare('SELECT * FROM contracts WHERE id = ?').get(contractId) as
    | Record<string, unknown>
    | undefined;
  if (!ctr) {
    res.status(404).json({ error: 'Contract not found.' });
    return;
  }

  const milestones = parseJsonArray<MilestoneItem>(ctr.milestones_json).map((m) =>
    m.id === milestoneId ? { ...m, status } : m
  );
  const allApproved = milestones.length > 0 && milestones.every((m) => m.status === 'approved');
  const nextContractStatus = allApproved ? 'completed' : 'active';

  db.prepare('UPDATE contracts SET milestones_json = ?, status = ? WHERE id = ?').run(
    JSON.stringify(milestones),
    nextContractStatus,
    contractId
  );

  res.json({ contractId, status: nextContractStatus, milestones });
});

export default router;
