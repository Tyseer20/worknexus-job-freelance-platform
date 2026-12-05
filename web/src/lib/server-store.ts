import crypto from 'node:crypto';
import fs from 'node:fs';
import type {
  CompanyInfo,
  ContractItem,
  FreelanceProject,
  FreelanceService,
  JobItem,
  MilestoneItem,
  PartnerOrganization,
  SupporterItem,
  UserProfile,
  UserRole,
} from './types';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface StoredJob extends Omit<JobItem, 'company' | 'saved' | 'applied' | 'applicantsCount'> {}

interface StoredApplication {
  id: string;
  jobId: string;
  candidateId: string;
  coverNote: string;
  portfolioUrl: string | null;
  expectedSalary: number | null;
  status: 'submitted' | 'reviewing' | 'interview' | 'offer' | 'rejected';
  createdAt: string;
}

interface StoreState {
  users: StoredUser[];
  companies: (CompanyInfo & { ownerId: string })[];
  jobs: StoredJob[];
  savedJobs: { userId: string; jobId: string }[];
  applications: StoredApplication[];
  services: FreelanceService[];
  projects: FreelanceProject[];
  contracts: ContractItem[];
  partners: PartnerOrganization[];
  supporters: SupporterItem[];
}

const STORE_FILE = '/tmp/worknexus-store.json';
const JWT_SECRET = process.env.JWT_SECRET || 'worknexus-vercel-secret-2026';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function signToken(user: { id: string; email: string; role: UserRole }): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(
    JSON.stringify({ sub: user.id, email: user.email, role: user.role, exp: Math.floor(Date.now() / 1000) + 604800 })
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): { sub: string; email: string; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${h}.${b}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  if (s.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return null;
  try {
    const pad = b.length % 4;
    const decoded = JSON.parse(
      Buffer.from(b + (pad ? '='.repeat(4 - pad) : '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
    );
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function createSeedState(): StoreState {
  const now = new Date().toISOString();
  const demoHash = hashPassword('DemoPass123!');

  return {
    users: [
      {
        id: 'usr-candidate-1',
        name: 'Layla Al-Mansoor',
        email: 'layla@candidate.dev',
        passwordHash: demoHash,
        role: 'candidate',
        title: 'Senior Full-Stack Engineer',
        companyName: null,
        location: 'Dubai / Remote',
        bio: 'Product-minded TypeScript, Next.js, and distributed systems engineer with 7 years shipping fintech and SaaS platforms.',
        skills: ['TypeScript', 'Next.js', 'Node.js', 'PostgreSQL', 'GraphQL', 'AWS'],
        portfolioUrl: 'https://github.com/layla-almansoor',
        avatarInitials: 'LA',
        createdAt: now,
      },
      {
        id: 'usr-recruiter-1',
        name: 'Marcus Vance',
        email: 'marcus@veridiancloud.io',
        passwordHash: demoHash,
        role: 'recruiter',
        title: 'VP of Talent & Engineering Ops',
        companyName: 'Veridian Cloud Systems',
        location: 'San Francisco, CA',
        bio: 'Leading technical hiring across infrastructure, AI tooling, and core platform teams at Veridian.',
        skills: ['Technical Recruiting', 'Engineering Org Design', 'Hiring Pipelines'],
        portfolioUrl: 'https://veridiancloud.io/careers',
        avatarInitials: 'MV',
        createdAt: now,
      },
      {
        id: 'usr-recruiter-2',
        name: 'Hana Takahashi',
        email: 'hana@kestrelai.com',
        passwordHash: demoHash,
        role: 'recruiter',
        title: 'Head of People',
        companyName: 'Kestrel Robotics & AI',
        location: 'London, UK',
        bio: 'Scaling multidisciplinary ML systems and robotics software engineering teams across Europe and MENA.',
        skills: ['Talent Strategy', 'Robotics Hiring', 'Compensation Design'],
        portfolioUrl: 'https://kestrelai.com/team',
        avatarInitials: 'HT',
        createdAt: now,
      },
      {
        id: 'usr-freelancer-1',
        name: 'Tariq Haddad',
        email: 'tariq@haddadstudio.dev',
        passwordHash: demoHash,
        role: 'freelancer',
        title: 'Principal Product Designer & Flutter Architect',
        companyName: 'Haddad Independent Studio',
        location: 'Amman / Remote',
        bio: 'Independent contractor delivering design systems, Next.js web platforms, and production Flutter apps for Series A–C teams.',
        skills: ['Flutter', 'Dart', 'Figma', 'Next.js', 'Design Systems', 'REST APIs'],
        portfolioUrl: 'https://tariqhaddad.studio',
        avatarInitials: 'TH',
        createdAt: now,
      },
      {
        id: 'usr-freelancer-2',
        name: 'Elena Rostova',
        email: 'elena@rostovasecurity.io',
        passwordHash: demoHash,
        role: 'freelancer',
        title: 'Cloud Security & DevOps Specialist',
        companyName: 'Rostova Cloud Advisory',
        location: 'Berlin, Germany',
        bio: 'Zero-trust Kubernetes architecture, SOC2 readiness, and Terraform automation for fast-growing engineering orgs.',
        skills: ['Kubernetes', 'Terraform', 'AWS', 'SOC2', 'CI/CD', 'Go'],
        portfolioUrl: 'https://rostovasecurity.io',
        avatarInitials: 'ER',
        createdAt: now,
      },
      {
        id: 'usr-client-1',
        name: 'Daniel Park',
        email: 'daniel@novapay.co',
        passwordHash: demoHash,
        role: 'client',
        title: 'Founder & CTO',
        companyName: 'NovaPay Treasury',
        location: 'New York, NY',
        bio: 'Hiring specialized contractors for high-leverage architecture sprints, mobile apps, and security audits.',
        skills: ['Fintech', 'Vendor Management', 'Product Architecture'],
        portfolioUrl: 'https://novapay.co',
        avatarInitials: 'DP',
        createdAt: now,
      },
      {
        id: 'usr-partner-1',
        name: 'Nadia Al-Harbi',
        email: 'nadia@qimmah.vc',
        passwordHash: demoHash,
        role: 'partner',
        title: 'Director of Ecosystem & Partner Hiring',
        companyName: 'Qimmah Ventures Group',
        location: 'Riyadh, Saudi Arabia',
        bio: 'Managing contributing partner cohorts (شركة مساهمة), joint engineering fellowships, and startup hiring initiatives.',
        skills: ['Partner Programs', 'Cohort Hiring', 'Venture Ecosystem'],
        portfolioUrl: 'https://qimmah.vc',
        avatarInitials: 'NA',
        createdAt: now,
      },
      {
        id: 'usr-supporter-1',
        name: 'Omar Al-Zahrani',
        email: 'omar@atlasfoundation.org',
        passwordHash: demoHash,
        role: 'supporter',
        title: 'Managing Patron',
        companyName: 'Atlas Open Talent Foundation',
        location: 'Abu Dhabi, UAE',
        bio: 'Supporting transparent tech hiring, open freelance standards, and emerging talent programs across the region.',
        skills: ['Philanthropy', 'Tech Community', 'Open Hiring'],
        portfolioUrl: 'https://atlasfoundation.org',
        avatarInitials: 'OZ',
        createdAt: now,
      },
    ],
    companies: [
      {
        id: 'comp-veridian',
        ownerId: 'usr-recruiter-1',
        name: 'Veridian Cloud Systems',
        tagline: 'Next-generation developer observability & edge compute.',
        description:
          'Veridian builds sub-millisecond telemetry pipelines and edge compute runtimes trusted by 4,200+ engineering teams worldwide.',
        cultureHighlights: [
          'Async-first documentation culture',
          '4-day deep work engineering blocks',
          '$4,000 annual learning & home-office stipend',
          'Transparent salary bands & equity ownership',
        ],
        techStack: ['Rust', 'TypeScript', 'Next.js', 'ClickHouse', 'Kubernetes'],
        location: 'San Francisco / Remote',
        size: '180-250 employees',
        website: 'https://veridiancloud.io',
        isPartner: true,
        partnerTier: 'Strategic Partner',
        coverImage: '/images/hero-workspace.jpg',
      },
      {
        id: 'comp-kestrel',
        ownerId: 'usr-recruiter-2',
        name: 'Kestrel Robotics & AI',
        tagline: 'Autonomous warehouse intelligence & spatial perception.',
        description:
          'Kestrel combines real-time computer vision, fleet orchestration, and human-in-the-loop tooling for global logistics hubs.',
        cultureHighlights: [
          'Hybrid research & hardware testbeds in London',
          'Quarterly hack-weeks with direct product deployment',
          'Comprehensive relocation & visa sponsorship',
        ],
        techStack: ['Python', 'C++', 'PyTorch', 'React', 'ROS2'],
        location: 'London, UK (Hybrid)',
        size: '95-140 employees',
        website: 'https://kestrelai.com',
        isPartner: true,
        partnerTier: 'Hiring Cohort',
        coverImage: '/images/engineering-team.jpg',
      },
      {
        id: 'comp-qimmah',
        ownerId: 'usr-partner-1',
        name: 'Qimmah Ventures Group',
        tagline: 'MENA & global venture studio co-investing in technical founders.',
        description:
          'Contributing partner company (شركة مساهمة) sponsoring cross-border engineering fellowships and high-growth startup hiring cohorts.',
        cultureHighlights: [
          'Direct placement across 28 portfolio startups',
          'Executive engineering mentorship',
          'Bilingual Arabic/English tech leadership track',
        ],
        techStack: ['TypeScript', 'Go', 'Flutter', 'PostgreSQL', 'Terraform'],
        location: 'Riyadh / Dubai (Hybrid)',
        size: '300+ portfolio network',
        website: 'https://qimmah.vc',
        isPartner: true,
        partnerTier: 'Strategic Partner',
        coverImage: '/images/partner-summit.jpg',
      },
    ],
    jobs: [
      {
        id: 'job-1',
        companyId: 'comp-veridian',
        recruiterId: 'usr-recruiter-1',
        title: 'Staff Full-Stack Engineer (Observability Console)',
        department: 'Engineering',
        employmentType: 'full-time',
        workMode: 'remote',
        location: 'Global Remote',
        salaryMin: 165000,
        salaryMax: 205000,
        currency: 'USD',
        description:
          'Architect and ship high-density query builders, live trace visualizers, and multi-tenant RBAC controls for Veridian Cloud Console.',
        requirements: [
          '6+ years with TypeScript, React/Next.js, and high-throughput APIs',
          'Experience profiling browser rendering and streaming telemetry UIs',
          'Strong product intuition and ownership from RFC to production',
        ],
        benefits: ['Remote-first stipend', 'Top-quartile equity', 'Unlimited PTO + 20 mandatory rest days'],
        isPartnerBacked: true,
        status: 'open',
        createdAt: now,
      },
      {
        id: 'job-2',
        companyId: 'comp-kestrel',
        recruiterId: 'usr-recruiter-2',
        title: 'Senior Applied ML Systems Engineer',
        department: 'AI & Perception',
        employmentType: 'full-time',
        workMode: 'hybrid',
        location: 'London, UK',
        salaryMin: 140000,
        salaryMax: 178000,
        currency: 'USD',
        description:
          'Productionize multi-camera spatial transformers on edge GPUs and build evaluation harnesses for autonomous warehouse pickers.',
        requirements: [
          'Strong PyTorch, TensorRT/ONNX optimization, and C++ or Rust fundamentals',
          'Track record shipping computer vision models to edge hardware',
        ],
        benefits: ['London studio lab access', 'Relocation package', 'Private health & dental'],
        isPartnerBacked: true,
        status: 'open',
        createdAt: now,
      },
      {
        id: 'job-3',
        companyId: 'comp-qimmah',
        recruiterId: 'usr-partner-1',
        title: 'Lead Mobile Architect (Flutter & Fintech Core)',
        department: 'Portfolio Cohort',
        employmentType: 'full-time',
        workMode: 'hybrid',
        location: 'Riyadh, Saudi Arabia',
        salaryMin: 125000,
        salaryMax: 160000,
        currency: 'USD',
        description:
          'Partner-backed leadership role across Qimmah Ventures flagship payments venture, owning the cross-platform Flutter architecture and offline-first ledger sync.',
        requirements: [
          '5+ years production mobile architecture with Flutter / Dart',
          'Deep understanding of secure key storage, biometrics, and CI/CD',
        ],
        benefits: ['Partner Cohort fast-track', 'Housing & schooling allowance', 'Performance equity'],
        isPartnerBacked: true,
        status: 'open',
        createdAt: now,
      },
      {
        id: 'job-4',
        companyId: 'comp-veridian',
        recruiterId: 'usr-recruiter-1',
        title: 'Principal Product Designer (Developer Tools)',
        department: 'Design',
        employmentType: 'full-time',
        workMode: 'remote',
        location: 'Europe / US East Remote',
        salaryMin: 150000,
        salaryMax: 185000,
        currency: 'USD',
        description:
          'Lead visual craft, information architecture, and design system governance across our web console, CLI output, and mobile incident companion.',
        requirements: [
          'Portfolio demonstrating complex B2B developer workflows',
          'Fluency in Figma tokens and working closely with frontend engineers',
        ],
        benefits: ['$4,000 hardware & workspace setup', 'Annual company retreat', 'Equity grant'],
        isPartnerBacked: false,
        status: 'open',
        createdAt: now,
      },
      {
        id: 'job-5',
        companyId: 'comp-kestrel',
        recruiterId: 'usr-recruiter-2',
        title: 'Site Reliability & Fleet Operations Engineer',
        department: 'Infrastructure',
        employmentType: 'full-time',
        workMode: 'onsite',
        location: 'London, UK',
        salaryMin: 118000,
        salaryMax: 148000,
        currency: 'USD',
        description:
          'Keep 12,000+ deployed edge robotics nodes healthy with deterministic OTA updates, Prometheus telemetry, and automated rollback pipelines.',
        requirements: [
          'Kubernetes, Linux networking, Terraform, and incident response mastery',
          'Comfort working onsite alongside hardware integration teams',
        ],
        benefits: ['Catered studio lunches', 'Commuter pass', '28 days paid leave'],
        isPartnerBacked: false,
        status: 'open',
        createdAt: now,
      },
    ],
    savedJobs: [{ userId: 'usr-candidate-1', jobId: 'job-1' }],
    applications: [
      {
        id: 'app-1',
        jobId: 'job-1',
        candidateId: 'usr-candidate-1',
        coverNote: 'Built real-time WebSocket dashboards handling 80k events/sec in Next.js and Rust/Node backends.',
        portfolioUrl: 'https://github.com/layla-almansoor',
        expectedSalary: 185000,
        status: 'interview',
        createdAt: now,
      },
      {
        id: 'app-2',
        jobId: 'job-3',
        candidateId: 'usr-candidate-1',
        coverNote: 'Led cross-platform web + Flutter delivery for a regional multi-currency wallet.',
        portfolioUrl: 'https://github.com/layla-almansoor',
        expectedSalary: 145000,
        status: 'reviewing',
        createdAt: now,
      },
    ],
    services: [
      {
        id: 'srv-1',
        freelancerId: 'usr-freelancer-1',
        title: 'Production Flutter MVP + REST API Integration',
        category: 'Mobile Engineering',
        tagline: 'Cross-platform iOS & Android Flutter app with clean state architecture.',
        description:
          'End-to-end delivery of a polished Flutter application connected to your REST/GraphQL backend, including authentication, responsive layouts, and store-ready builds.',
        deliverables: [
          'Interactive Figma wireframe alignment',
          'Clean Flutter codebase with Riverpod/Provider state & API client',
          'Automated widget tests + Android/iOS build scripts',
        ],
        price: 4200,
        deliveryDays: 14,
        rating: 4.98,
        completedCount: 23,
        coverImage: '/images/remote-freelance.jpg',
        createdAt: now,
        freelancer: {
          id: 'usr-freelancer-1',
          name: 'Tariq Haddad',
          title: 'Principal Product Designer & Flutter Architect',
          location: 'Amman / Remote',
          skills: ['Flutter', 'Dart', 'Figma', 'Next.js'],
          avatarInitials: 'TH',
        },
      },
      {
        id: 'srv-2',
        freelancerId: 'usr-freelancer-2',
        title: 'SOC2 Cloud Hardening & Kubernetes Audit',
        category: 'Cloud & Security',
        tagline: 'Comprehensive AWS/GCP + Kubernetes security remediation in 10 days.',
        description:
          'Full infrastructure posture audit, IAM least-privilege refactoring, Terraform modules, and automated CI/CD vulnerability gates.',
        deliverables: [
          'Executive security posture scorecard & risk matrix',
          'Production Terraform & Kubernetes RBAC pull requests',
          'SOC2 evidence automation checklist',
        ],
        price: 3600,
        deliveryDays: 10,
        rating: 4.95,
        completedCount: 19,
        coverImage: '/images/engineering-team.jpg',
        createdAt: now,
        freelancer: {
          id: 'usr-freelancer-2',
          name: 'Elena Rostova',
          title: 'Cloud Security & DevOps Specialist',
          location: 'Berlin, Germany',
          skills: ['Kubernetes', 'Terraform', 'AWS', 'SOC2'],
          avatarInitials: 'ER',
        },
      },
      {
        id: 'srv-3',
        freelancerId: 'usr-freelancer-1',
        title: 'B2B SaaS Design System & Next.js Component Kit',
        category: 'Product Design',
        tagline: 'Accessible multi-theme UI kit in Figma + Tailwind/Next.js.',
        description:
          'Unify your product UI with a documented design token architecture, responsive layouts, and production-ready React/TypeScript components.',
        deliverables: [
          'Figma variables & component library',
          '25+ typed React/Tailwind components with Storybook docs',
          'WCAG AA contrast & keyboard navigation audit',
        ],
        price: 2900,
        deliveryDays: 9,
        rating: 4.97,
        completedCount: 31,
        coverImage: '/images/hero-workspace.jpg',
        createdAt: now,
        freelancer: {
          id: 'usr-freelancer-1',
          name: 'Tariq Haddad',
          title: 'Principal Product Designer & Flutter Architect',
          location: 'Amman / Remote',
          skills: ['Flutter', 'Dart', 'Figma', 'Next.js'],
          avatarInitials: 'TH',
        },
      },
    ],
    projects: [
      {
        id: 'prj-1',
        clientId: 'usr-client-1',
        clientName: 'Daniel Park',
        clientCompany: 'NovaPay Treasury',
        clientInitials: 'DP',
        title: 'Treasury Analytics Mobile Companion (Flutter)',
        category: 'Mobile Engineering',
        description:
          'Looking for a senior Flutter engineer to build an executive cash-flow monitoring app with biometric sign-in, multi-currency charts, and approval workflows.',
        budgetMin: 4500,
        budgetMax: 7000,
        timelineDays: 21,
        skills: ['Flutter', 'Dart', 'REST APIs', 'FinTech'],
        status: 'open',
        createdAt: now,
        proposals: [
          {
            id: 'prop-1',
            projectId: 'prj-1',
            freelancerId: 'usr-freelancer-1',
            freelancerName: 'Tariq Haddad',
            freelancerTitle: 'Principal Product Designer & Flutter Architect',
            freelancerInitials: 'TH',
            coverLetter:
              'I recently shipped a multi-currency treasury approval app in Flutter with hardware-backed auth and offline caching. Ready to start Monday.',
            proposedPrice: 5400,
            deliveryDays: 18,
            deliverables: ['Architecture & UI Prototype', 'Core Ledger & Biometric Auth', 'QA, Tests & Store Release'],
            status: 'pending',
            createdAt: now,
          },
        ],
      },
      {
        id: 'prj-2',
        clientId: 'usr-client-1',
        clientName: 'Daniel Park',
        clientCompany: 'NovaPay Treasury',
        clientInitials: 'DP',
        title: 'Zero-Downtime Postgres to Multi-Region Read Replica Migration',
        category: 'Cloud & Security',
        description:
          'Need an experienced DevOps/Database specialist to architect logical replication cutover and automated failover drills for our treasury ledger.',
        budgetMin: 3200,
        budgetMax: 5000,
        timelineDays: 12,
        skills: ['PostgreSQL', 'Terraform', 'AWS RDS', 'Observability'],
        status: 'open',
        createdAt: now,
        proposals: [],
      },
    ],
    contracts: [
      {
        id: 'ctr-1',
        title: 'Design System & Next.js Component Kit',
        sourceType: 'service_order',
        clientId: 'usr-client-1',
        freelancerId: 'usr-freelancer-1',
        clientName: 'Daniel Park',
        freelancerName: 'Tariq Haddad',
        amount: 2900,
        status: 'active',
        milestones: [
          { id: 'ms-1', title: 'Design Tokens & Core Primitives', amount: 1100, status: 'approved' },
          { id: 'ms-2', title: 'Dashboard Tables & Modal Kit', amount: 1100, status: 'submitted' },
          { id: 'ms-3', title: 'Accessibility Audit & Handoff', amount: 700, status: 'in_progress' },
        ],
        createdAt: now,
      },
    ],
    partners: [
      {
        id: 'part-1',
        userId: 'usr-partner-1',
        companyName: 'Qimmah Ventures Group',
        arabicLabel: 'شركة مساهمة',
        tier: 'Strategic Partner',
        industry: 'Venture Studio & FinTech',
        headquarters: 'Riyadh, Saudi Arabia',
        contributionSummary:
          'Co-funding the 2026 MENA-Global Systems Engineering Fellowship and sponsoring 15+ portfolio hiring roles.',
        coHostedInitiatives: ['MENA Distributed Systems Cohort 2026', 'Cross-Border Flutter Accelerator'],
        openRolesCount: 14,
        status: 'verified',
        contactName: 'Nadia Al-Harbi',
        createdAt: now,
      },
      {
        id: 'part-2',
        userId: 'usr-recruiter-1',
        companyName: 'Veridian Cloud Systems',
        arabicLabel: 'شركة مساهمة',
        tier: 'Hiring Cohort',
        industry: 'Cloud Infrastructure',
        headquarters: 'San Francisco, CA',
        contributionSummary:
          'Contributing partner providing open-source benchmark bounties and remote engineering mentorship.',
        coHostedInitiatives: ['Open Telemetry Hiring Track', 'Staff Engineering Office Hours'],
        openRolesCount: 6,
        status: 'verified',
        contactName: 'Marcus Vance',
        createdAt: now,
      },
    ],
    supporters: [
      {
        id: 'sup-1',
        userId: 'usr-supporter-1',
        supporterName: 'Omar Al-Zahrani',
        organization: 'Atlas Open Talent Foundation',
        arabicLabel: 'داعم للموقع',
        tier: 'Founding Sponsor',
        amount: 5000,
        message: 'Proud to back transparent hiring pipelines and zero-gatekeeping freelance opportunity.',
        featured: true,
        createdAt: now,
      },
      {
        id: 'sup-2',
        userId: null,
        supporterName: 'Dr. Samira Khoury',
        organization: 'Cedar Engineering Guild',
        arabicLabel: 'داعم للموقع',
        tier: 'Gold Patron',
        amount: 1500,
        message: 'Supporting community fellowships and verified remote engineering standards.',
        featured: true,
        createdAt: now,
      },
      {
        id: 'sup-3',
        userId: null,
        supporterName: 'Northstar Developer Collective',
        organization: 'Northstar Collective',
        arabicLabel: 'داعم للموقع',
        tier: 'Silver Patron',
        amount: 500,
        message: 'Helping keep WorkNexus accessible for independent contractors and early-stage teams.',
        featured: true,
        createdAt: now,
      },
    ],
  };
}

let memoryFallback: StoreState | null = null;

export function readStore(): StoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      return JSON.parse(raw) as StoreState;
    }
  } catch {
    // Fallback to memory if /tmp is unavailable
  }
  if (!memoryFallback) {
    memoryFallback = createSeedState();
    writeStore(memoryFallback);
  }
  return memoryFallback;
}

export function writeStore(state: StoreState): void {
  memoryFallback = state;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(state), 'utf8');
  } catch {
    // Ignore read-only fs errors in restricted runtimes
  }
}

export function sanitizeUser(u: StoredUser): UserProfile {
  const { passwordHash: _, ...profile } = u;
  return profile;
}

export function hashNewPassword(password: string): string {
  return hashPassword(password);
}

export function getAuthUser(authHeader: string | null): UserProfile | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const payload = verifyToken(authHeader.slice(7).trim());
  if (!payload) return null;
  const store = readStore();
  const user = store.users.find((u) => u.id === payload.sub);
  return user ? sanitizeUser(user) : null;
}

export function buildMilestoneList(titles: string[], totalAmount: number): MilestoneItem[] {
  const list = titles.length ? titles : ['Project Delivery'];
  return list.map((title, idx) => ({
    id: `ms-${idx + 1}`,
    title,
    amount: Math.round(totalAmount / list.length),
    status: idx === 0 ? 'in_progress' : 'pending',
  }));
}
