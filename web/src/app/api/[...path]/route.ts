import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  buildMilestoneList,
  getAuthUser,
  hashNewPassword,
  readStore,
  sanitizeUser,
  signToken,
  verifyPassword,
  writeStore,
} from '@/lib/server-store';
import type { UserRole } from '@/lib/types';

const VALID_ROLES: UserRole[] = ['candidate', 'recruiter', 'freelancer', 'client', 'partner', 'supporter'];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'WN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function proxyIfConfigured(req: NextRequest, pathParts: string[]) {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) return null;
  const target = `${backendUrl.replace(/\/$/, '')}/api/${pathParts.join('/')}${req.nextUrl.search}`;
  const headers: Record<string, string> = {};
  const auth = req.headers.get('authorization');
  if (auth) headers['authorization'] = auth;
  const ct = req.headers.get('content-type');
  if (ct) headers['content-type'] = ct;
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();
  const res = await fetch(target, { method: req.method, headers, body });
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: { 'content-type': res.headers.get('content-type') || 'application/json' },
  });
}

async function handleRequest(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const proxied = await proxyIfConfigured(req, path);
  if (proxied) return proxied;

  const route = path.join('/');
  const method = req.method;
  const store = readStore();
  const user = getAuthUser(req.headers.get('authorization'));

  // Health
  if (method === 'GET' && route === 'health') {
    return NextResponse.json({
      status: 'ok',
      service: 'worknexus-serverless',
      counts: {
        jobs: store.jobs.length,
        services: store.services.length,
        projects: store.projects.length,
        partners: store.partners.length,
        supporters: store.supporters.length,
      },
    });
  }

  // Companies
  if (method === 'GET' && route === 'companies') {
    return NextResponse.json({ companies: store.companies });
  }

  // Auth
  if (method === 'POST' && route === 'auth/login') {
    const body = await req.json();
    const found = store.users.find((u) => u.email.toLowerCase() === String(body.email || '').trim().toLowerCase());
    if (!found || !verifyPassword(String(body.password || ''), found.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    return NextResponse.json({ token: signToken(found), user: sanitizeUser(found) });
  }

  if (method === 'POST' && route === 'auth/register') {
    const body = await req.json();
    if (!body.name || !body.email || !body.password) {
      return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
    }
    const email = String(body.email).trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }
    const role: UserRole = VALID_ROLES.includes(body.role) ? body.role : 'candidate';
    const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const skills = Array.isArray(body.skills)
      ? body.skills.map(String)
      : String(body.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    const created = {
      id,
      name: String(body.name).trim(),
      email,
      passwordHash: hashNewPassword(String(body.password)),
      role,
      title: body.title ? String(body.title).trim() : `${role[0].toUpperCase()}${role.slice(1)} Member`,
      companyName: body.companyName ? String(body.companyName).trim() : null,
      location: body.location ? String(body.location).trim() : 'Remote',
      bio: body.bio ? String(body.bio).trim() : 'Building and collaborating on WorkNexus.',
      skills,
      portfolioUrl: body.portfolioUrl ? String(body.portfolioUrl).trim() : null,
      avatarInitials: initials(String(body.name)),
      createdAt: now,
    };
    store.users.push(created);
    if ((role === 'recruiter' || role === 'partner') && created.companyName) {
      store.companies.push({
        id: `comp-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: id,
        name: created.companyName,
        tagline: 'Modern engineering & product team hiring on WorkNexus.',
        description: `${created.companyName} hires full-time engineers and independent builders on WorkNexus.`,
        cultureHighlights: ['Transparent compensation', 'Flexible collaboration'],
        techStack: ['TypeScript', 'Cloud', 'Mobile'],
        location: created.location,
        size: '20-100 employees',
        website: created.portfolioUrl || 'https://worknexus.dev',
        isPartner: role === 'partner',
        partnerTier: role === 'partner' ? 'Ecosystem Contributor' : null,
        coverImage: '/images/hero-workspace.jpg',
      });
    }
    writeStore(store);
    return NextResponse.json({ token: signToken(created), user: sanitizeUser(created) }, { status: 201 });
  }

  if (method === 'POST' && route === 'auth/demo-switch') {
    const body = await req.json();
    const role: UserRole = body.role;
    const found = store.users.find((u) => u.role === role);
    if (!found) {
      return NextResponse.json({ error: 'Demo account not found.' }, { status: 404 });
    }
    return NextResponse.json({ token: signToken(found), user: sanitizeUser(found) });
  }

  if (method === 'GET' && route === 'auth/me') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    return NextResponse.json({ user });
  }

  if (method === 'PATCH' && route === 'auth/profile') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    const idx = store.users.findIndex((u) => u.id === user.id);
    if (idx === -1) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    const curr = store.users[idx];
    const nextName = body.name ? String(body.name).trim() : curr.name;
    const nextSkills = Array.isArray(body.skills)
      ? body.skills.map(String)
      : typeof body.skills === 'string'
        ? body.skills
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : curr.skills;
    store.users[idx] = {
      ...curr,
      name: nextName,
      role: body.role && VALID_ROLES.includes(body.role) ? body.role : curr.role,
      title: body.title ? String(body.title).trim() : curr.title,
      companyName: body.companyName !== undefined ? body.companyName || null : curr.companyName,
      location: body.location ? String(body.location).trim() : curr.location,
      bio: body.bio !== undefined ? String(body.bio).trim() : curr.bio,
      skills: nextSkills,
      portfolioUrl: body.portfolioUrl !== undefined ? body.portfolioUrl || null : curr.portfolioUrl,
      avatarInitials: initials(nextName),
    };
    writeStore(store);
    return NextResponse.json({ token: signToken(store.users[idx]), user: sanitizeUser(store.users[idx]) });
  }

  // Jobs list & create
  if (route === 'jobs' && method === 'GET') {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim().toLowerCase();
    const workMode = sp.get('workMode') || 'all';
    const department = sp.get('department') || 'all';
    const minSalary = Number(sp.get('minSalary') || 0);
    const partnerOnly = sp.get('partnerOnly') === 'true';
    const savedOnly = sp.get('savedOnly') === 'true';

    const savedSet = new Set(user ? store.savedJobs.filter((s) => s.userId === user.id).map((s) => s.jobId) : []);
    const appliedSet = new Set(
      user ? store.applications.filter((a) => a.candidateId === user.id).map((a) => a.jobId) : []
    );

    const items = store.jobs
      .map((j) => {
        const comp = store.companies.find((c) => c.id === j.companyId) || store.companies[0];
        return {
          ...j,
          company: comp,
          saved: savedSet.has(j.id),
          applied: appliedSet.has(j.id),
        };
      })
      .filter((j) => {
        if (q) {
          const hay = `${j.title} ${j.description} ${j.company.name} ${j.location}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (workMode !== 'all' && j.workMode !== workMode) return false;
        if (department !== 'all' && j.department.toLowerCase() !== department.toLowerCase()) return false;
        if (minSalary > 0 && j.salaryMax < minSalary) return false;
        if (partnerOnly && !j.isPartnerBacked) return false;
        if (savedOnly && !j.saved) return false;
        return true;
      });
    return NextResponse.json({ jobs: items });
  }

  if (route === 'jobs' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    if (!body.title || !body.description || !body.location) {
      return NextResponse.json({ error: 'Title, description, and location are required.' }, { status: 400 });
    }
    let comp = store.companies.find((c) => c.ownerId === user.id);
    if (!comp) {
      const compName = body.companyName || user.companyName || `${user.name} Labs`;
      comp = {
        id: `comp-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: user.id,
        name: String(compName),
        tagline: 'Innovative product & engineering team hiring globally.',
        description: `${compName} is expanding its team via WorkNexus.`,
        cultureHighlights: ['Transparent growth paths', 'Flexible collaboration'],
        techStack: ['TypeScript', 'Cloud', 'Modern Web'],
        location: String(body.location),
        size: '50-150 employees',
        website: user.portfolioUrl || 'https://worknexus.dev',
        isPartner: user.role === 'partner',
        partnerTier: user.role === 'partner' ? 'Strategic Partner' : null,
        coverImage: '/images/engineering-team.jpg',
      };
      store.companies.unshift(comp);
    }
    const id = `job-${crypto.randomUUID().slice(0, 8)}`;
    const reqList = Array.isArray(body.requirements)
      ? body.requirements
      : String(body.requirements || '')
          .split('\n')
          .map((s: string) => s.trim())
          .filter(Boolean);
    const benList = Array.isArray(body.benefits)
      ? body.benefits
      : String(body.benefits || 'Competitive equity,Remote flexibility,Learning budget')
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);

    store.jobs.unshift({
      id,
      companyId: comp.id,
      recruiterId: user.id,
      title: String(body.title).trim(),
      department: String(body.department || 'Engineering').trim(),
      employmentType: String(body.employmentType || 'full-time').trim(),
      workMode: ['remote', 'hybrid', 'onsite'].includes(body.workMode) ? body.workMode : 'remote',
      location: String(body.location).trim(),
      salaryMin: Number(body.salaryMin) || 100000,
      salaryMax: Number(body.salaryMax) || 145000,
      currency: 'USD',
      description: String(body.description).trim(),
      requirements: reqList.length ? reqList : ['Strong engineering fundamentals', 'Collaborative ownership'],
      benefits: benList,
      isPartnerBacked: Boolean(body.isPartnerBacked || comp.isPartner),
      status: 'open',
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Job listing published successfully.' }, { status: 201 });
  }

  // Job sub-routes
  if (path[0] === 'jobs' && path.length === 2 && method === 'GET') {
    const job = store.jobs.find((j) => j.id === path[1]);
    if (!job) return NextResponse.json({ error: 'Job listing not found.' }, { status: 404 });
    const comp = store.companies.find((c) => c.id === job.companyId) || store.companies[0];
    return NextResponse.json({
      job: {
        ...job,
        company: comp,
        saved: user ? store.savedJobs.some((s) => s.userId === user.id && s.jobId === job.id) : false,
        applied: user ? store.applications.some((a) => a.candidateId === user.id && a.jobId === job.id) : false,
        applicantsCount: store.applications.filter((a) => a.jobId === job.id).length,
      },
    });
  }

  if (path[0] === 'jobs' && path[2] === 'save' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const exists = store.savedJobs.findIndex((s) => s.userId === user.id && s.jobId === path[1]);
    if (exists >= 0) {
      store.savedJobs.splice(exists, 1);
      writeStore(store);
      return NextResponse.json({ saved: false });
    }
    store.savedJobs.push({ userId: user.id, jobId: path[1] });
    writeStore(store);
    return NextResponse.json({ saved: true });
  }

  if (path[0] === 'jobs' && path[2] === 'apply' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    if (store.applications.some((a) => a.jobId === path[1] && a.candidateId === user.id)) {
      return NextResponse.json({ error: 'You have already applied to this role.' }, { status: 409 });
    }
    const body = await req.json();
    const id = `app-${crypto.randomUUID().slice(0, 8)}`;
    store.applications.unshift({
      id,
      jobId: path[1],
      candidateId: user.id,
      coverNote: String(body.coverNote || 'Excited to contribute to your team.').trim(),
      portfolioUrl: body.portfolioUrl ? String(body.portfolioUrl).trim() : user.portfolioUrl,
      expectedSalary: body.expectedSalary ? Number(body.expectedSalary) : null,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    return NextResponse.json({ id, status: 'submitted', message: 'Application submitted!' }, { status: 201 });
  }

  if (path[0] === 'jobs' && path[1] === 'applications' && path[3] === 'status' && method === 'PATCH') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    const appItem = store.applications.find((a) => a.id === path[2]);
    if (!appItem) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    appItem.status = body.status;
    writeStore(store);
    return NextResponse.json({ id: appItem.id, status: appItem.status });
  }

  // Freelance Services
  if (route === 'freelance/services' && method === 'GET') {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim().toLowerCase();
    const category = sp.get('category') || 'all';
    const items = store.services.filter((s) => {
      if (q && !`${s.title} ${s.tagline} ${s.freelancer.name}`.toLowerCase().includes(q)) return false;
      if (category !== 'all' && s.category.toLowerCase() !== category.toLowerCase()) return false;
      return true;
    });
    return NextResponse.json({ services: items });
  }

  if (route === 'freelance/services' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    if (!body.title || !body.description || !body.price) {
      return NextResponse.json({ error: 'Title, description, and price are required.' }, { status: 400 });
    }
    const id = `srv-${crypto.randomUUID().slice(0, 8)}`;
    const deliverables = Array.isArray(body.deliverables)
      ? body.deliverables
      : String(body.deliverables || 'Architecture specification,Production implementation,Handoff')
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);
    store.services.unshift({
      id,
      freelancerId: user.id,
      title: String(body.title).trim(),
      category: String(body.category || 'Full-Stack Engineering').trim(),
      tagline: String(body.tagline || body.title).trim(),
      description: String(body.description).trim(),
      deliverables,
      price: Number(body.price),
      deliveryDays: Number(body.deliveryDays) || 10,
      rating: 5.0,
      completedCount: 0,
      coverImage: '/images/remote-freelance.jpg',
      createdAt: new Date().toISOString(),
      freelancer: {
        id: user.id,
        name: user.name,
        title: user.title,
        location: user.location,
        skills: user.skills,
        avatarInitials: user.avatarInitials,
      },
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Freelance service published.' }, { status: 201 });
  }

  if (path[0] === 'freelance' && path[1] === 'services' && path[3] === 'order' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const srv = store.services.find((s) => s.id === path[2]);
    if (!srv) return NextResponse.json({ error: 'Service not found.' }, { status: 404 });
    const contractId = `ctr-${crypto.randomUUID().slice(0, 8)}`;
    const half = Math.round(srv.price / 2);
    store.contracts.unshift({
      id: contractId,
      title: srv.title,
      sourceType: 'service_order',
      clientId: user.id,
      freelancerId: srv.freelancerId,
      clientName: user.name,
      freelancerName: srv.freelancer.name,
      amount: srv.price,
      status: 'active',
      milestones: [
        { id: 'ms-1', title: 'Kickoff & Architecture Sign-off', amount: half, status: 'in_progress' },
        { id: 'ms-2', title: 'Final Deliverables & QA', amount: srv.price - half, status: 'pending' },
      ],
      createdAt: new Date().toISOString(),
    });
    srv.completedCount += 1;
    writeStore(store);
    return NextResponse.json({ contractId, message: 'Service ordered and contract created.' }, { status: 201 });
  }

  // Freelance Projects
  if (route === 'freelance/projects' && method === 'GET') {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim().toLowerCase();
    const category = sp.get('category') || 'all';
    const items = store.projects.filter((p) => {
      if (q && !`${p.title} ${p.description}`.toLowerCase().includes(q)) return false;
      if (category !== 'all' && p.category.toLowerCase() !== category.toLowerCase()) return false;
      return true;
    });
    return NextResponse.json({ projects: items });
  }

  if (route === 'freelance/projects' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    if (!body.title || !body.description) {
      return NextResponse.json({ error: 'Project title and description are required.' }, { status: 400 });
    }
    const id = `prj-${crypto.randomUUID().slice(0, 8)}`;
    const skills = Array.isArray(body.skills)
      ? body.skills
      : String(body.skills || 'TypeScript,API Integration')
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);
    store.projects.unshift({
      id,
      clientId: user.id,
      clientName: user.name,
      clientCompany: user.companyName,
      clientInitials: user.avatarInitials,
      title: String(body.title).trim(),
      category: String(body.category || 'Engineering').trim(),
      description: String(body.description).trim(),
      budgetMin: Number(body.budgetMin) || 2000,
      budgetMax: Number(body.budgetMax) || 5000,
      timelineDays: Number(body.timelineDays) || 14,
      skills,
      status: 'open',
      createdAt: new Date().toISOString(),
      proposals: [],
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Custom freelance brief posted.' }, { status: 201 });
  }

  if (path[0] === 'freelance' && path[1] === 'projects' && path[3] === 'proposals' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const prj = store.projects.find((p) => p.id === path[2]);
    if (!prj) return NextResponse.json({ error: 'Project brief not found.' }, { status: 404 });
    const body = await req.json();
    const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
    const delivs = Array.isArray(body.deliverables)
      ? body.deliverables
      : String(body.deliverables || 'Milestone 1: Core Build,Milestone 2: Final Polish')
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);
    prj.proposals.unshift({
      id,
      projectId: prj.id,
      freelancerId: user.id,
      freelancerName: user.name,
      freelancerTitle: user.title,
      freelancerInitials: user.avatarInitials,
      coverLetter: String(body.coverLetter || '').trim(),
      proposedPrice: Number(body.proposedPrice) || prj.budgetMin,
      deliveryDays: Number(body.deliveryDays) || prj.timelineDays,
      deliverables: delivs,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Proposal submitted!' }, { status: 201 });
  }

  if (path[0] === 'freelance' && path[1] === 'projects' && path[3] === 'hire' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const prj = store.projects.find((p) => p.id === path[2]);
    const body = await req.json();
    const prop = prj?.proposals.find((x) => x.id === body.proposalId);
    if (!prj || !prop) return NextResponse.json({ error: 'Project or proposal not found.' }, { status: 404 });
    prj.status = 'in_progress';
    prj.proposals.forEach((x) => {
      x.status = x.id === prop.id ? 'accepted' : 'declined';
    });
    const contractId = `ctr-${crypto.randomUUID().slice(0, 8)}`;
    store.contracts.unshift({
      id: contractId,
      title: prj.title,
      sourceType: 'project_hire',
      clientId: prj.clientId,
      freelancerId: prop.freelancerId,
      clientName: prj.clientName,
      freelancerName: prop.freelancerName,
      amount: prop.proposedPrice,
      status: 'active',
      milestones: buildMilestoneList(prop.deliverables, prop.proposedPrice),
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    return NextResponse.json({ contractId, message: 'Freelancer hired and contract started.' }, { status: 201 });
  }

  if (
    path[0] === 'freelance' &&
    path[1] === 'contracts' &&
    path[3] === 'milestones' &&
    method === 'PATCH'
  ) {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const ctr = store.contracts.find((c) => c.id === path[2]);
    if (!ctr) return NextResponse.json({ error: 'Contract not found.' }, { status: 404 });
    const body = await req.json();
    ctr.milestones = ctr.milestones.map((m) => (m.id === path[4] ? { ...m, status: body.status } : m));
    ctr.status = ctr.milestones.every((m) => m.status === 'approved') ? 'completed' : 'active';
    writeStore(store);
    return NextResponse.json({ contractId: ctr.id, status: ctr.status, milestones: ctr.milestones });
  }

  // Partners (شركة مساهمة)
  if (route === 'partners' && method === 'GET') {
    return NextResponse.json({ partners: store.partners });
  }

  if (route === 'partners' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    if (!body.companyName || !body.contributionSummary) {
      return NextResponse.json({ error: 'Company name and contribution summary are required.' }, { status: 400 });
    }
    const id = `part-${crypto.randomUUID().slice(0, 8)}`;
    store.partners.unshift({
      id,
      userId: user.id,
      companyName: String(body.companyName).trim(),
      arabicLabel: 'شركة مساهمة',
      tier: String(body.tier || 'Hiring Cohort').trim(),
      industry: String(body.industry || 'Technology').trim(),
      headquarters: String(body.headquarters || 'Global / Remote').trim(),
      contributionSummary: String(body.contributionSummary).trim(),
      coHostedInitiatives: body.initiativeTitle ? [String(body.initiativeTitle).trim()] : ['Joint Talent Cohort 2026'],
      openRolesCount: Number(body.openRolesCount) || 3,
      status: 'verified',
      contactName: user.name,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Contributing Partner Company (شركة مساهمة) registered!' }, { status: 201 });
  }

  if (path[0] === 'partners' && path[2] === 'initiatives' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    const partner = store.partners.find((p) => p.id === path[1]);
    if (!partner) return NextResponse.json({ error: 'Partner organization not found.' }, { status: 404 });
    partner.coHostedInitiatives.unshift(String(body.initiativeTitle || 'New Co-Hosted Initiative').trim());
    writeStore(store);
    return NextResponse.json({ id: partner.id, coHostedInitiatives: partner.coHostedInitiatives });
  }

  // Supporters (داعم للموقع)
  if (route === 'sponsors' && method === 'GET') {
    const totalPledged = store.supporters.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    return NextResponse.json({ totalPledged, supportersCount: store.supporters.length, supporters: store.supporters });
  }

  if (route === 'sponsors' && method === 'POST') {
    const body = await req.json();
    const resolvedName = body.supporterName || user?.name;
    if (!resolvedName || !body.amount) {
      return NextResponse.json({ error: 'Supporter name and amount are required.' }, { status: 400 });
    }
    const id = `sup-${crypto.randomUUID().slice(0, 8)}`;
    store.supporters.unshift({
      id,
      userId: user?.id || null,
      supporterName: String(resolvedName).trim(),
      organization: body.organization ? String(body.organization).trim() : null,
      arabicLabel: 'داعم للموقع',
      tier: String(body.tier || 'Community Backer').trim(),
      amount: Number(body.amount),
      message: String(body.message || 'Supporting open hiring & independent builders on WorkNexus.').trim(),
      featured: true,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Thank you for supporting the platform (داعم للموقع)!' }, { status: 201 });
  }

  // Dashboard
  if (route === 'dashboard' && method === 'GET') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const myApps = store.applications
      .filter((a) => a.candidateId === user.id)
      .map((a) => {
        const job = store.jobs.find((j) => j.id === a.jobId);
        const comp = store.companies.find((c) => c.id === job?.companyId);
        return {
          ...a,
          jobTitle: job?.title || 'Role',
          companyName: comp?.name || 'Company',
          workMode: job?.workMode || 'remote',
          location: job?.location || 'Remote',
          salaryMin: job?.salaryMin || 0,
          salaryMax: job?.salaryMax || 0,
        };
      });

    const myPostedJobs = store.jobs
      .filter((j) => j.recruiterId === user.id)
      .map((j) => {
        const comp = store.companies.find((c) => c.id === j.companyId);
        return {
          ...j,
          companyName: comp?.name || 'Company',
          applicantsCount: store.applications.filter((a) => a.jobId === j.id).length,
        };
      });

    const myJobIds = new Set(myPostedJobs.map((j) => j.id));
    const incomingApplicants = store.applications
      .filter((a) => myJobIds.has(a.jobId))
      .map((a) => {
        const cand = store.users.find((u) => u.id === a.candidateId);
        const job = store.jobs.find((j) => j.id === a.jobId);
        return {
          ...a,
          jobTitle: job?.title || 'Role',
          candidateName: cand?.name || 'Candidate',
          candidateTitle: cand?.title || 'Engineer',
          candidateEmail: cand?.email || '',
          avatarInitials: cand?.avatarInitials || 'CN',
        };
      });

    const myContracts = store.contracts.filter((c) => c.clientId === user.id || c.freelancerId === user.id);
    const myServices = store.services.filter((s) => s.freelancerId === user.id);
    const myProjects = store.projects.filter((p) => p.clientId === user.id);
    const mySavedJobs = store.savedJobs
      .filter((s) => s.userId === user.id)
      .map((s) => {
        const j = store.jobs.find((x) => x.id === s.jobId);
        const comp = store.companies.find((c) => c.id === j?.companyId);
        return j
          ? {
              id: j.id,
              title: j.title,
              workMode: j.workMode,
              location: j.location,
              salaryMin: j.salaryMin,
              salaryMax: j.salaryMax,
              companyName: comp?.name || 'Company',
            }
          : null;
      })
      .filter(Boolean);

    return NextResponse.json({
      applications: myApps,
      postedJobs: myPostedJobs,
      incomingApplicants,
      contracts: myContracts,
      services: myServices,
      projects: myProjects,
      savedJobs: mySavedJobs,
    });
  }

  return NextResponse.json({ error: `Unknown endpoint: ${method} /api/${route}` }, { status: 404 });
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handleRequest(req, context);
}
export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handleRequest(req, context);
}
export async function PATCH(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handleRequest(req, context);
}
export async function DELETE(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handleRequest(req, context);
}
