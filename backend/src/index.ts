import cors from 'cors';
import express from 'express';
import { ensureSeeded } from './seed';
import authRoutes from './routes/auth';
import jobRoutes from './routes/jobs';
import freelanceRoutes from './routes/freelance';
import partnerRoutes from './routes/partners';
import sponsorRoutes from './routes/sponsors';
import dashboardRoutes from './routes/dashboard';
import { db, parseJsonArray } from './db';

ensureSeeded();

const app = express();
const PORT = Number(process.env.PORT || 4001);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  const counts = {
    jobs: (db.prepare('SELECT COUNT(*) as c FROM jobs').get() as { c: number }).c,
    services: (db.prepare('SELECT COUNT(*) as c FROM freelance_services').get() as { c: number }).c,
    projects: (db.prepare('SELECT COUNT(*) as c FROM freelance_projects').get() as { c: number }).c,
    partners: (db.prepare('SELECT COUNT(*) as c FROM partner_organizations').get() as { c: number }).c,
    supporters: (db.prepare('SELECT COUNT(*) as c FROM platform_supporters').get() as { c: number }).c,
  };
  res.json({ status: 'ok', service: 'worknexus-backend', counts });
});

app.get('/api/companies', (_req, res) => {
  const rows = db.prepare('SELECT * FROM companies ORDER BY is_partner DESC, created_at DESC').all() as Record<
    string,
    unknown
  >[];
  res.json({
    companies: rows.map((c) => ({
      id: c.id,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      cultureHighlights: parseJsonArray(c.culture_highlights_json),
      techStack: parseJsonArray(c.tech_stack_json),
      location: c.location,
      size: c.size,
      website: c.website,
      isPartner: Boolean(c.is_partner),
      partnerTier: c.partner_tier,
      coverImage: c.cover_image,
    })),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/freelance', freelanceRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/sponsors', sponsorRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`WorkNexus API running on http://localhost:${PORT}`);
});
