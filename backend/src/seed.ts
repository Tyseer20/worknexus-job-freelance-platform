import { db } from './db';
import { hashPassword } from './auth';

export function ensureSeeded(force = false) {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (countRow.cnt > 0 && !force) {
    return;
  }

  if (force) {
    db.exec(`
      DELETE FROM platform_supporters;
      DELETE FROM partner_organizations;
      DELETE FROM contracts;
      DELETE FROM proposals;
      DELETE FROM freelance_projects;
      DELETE FROM freelance_services;
      DELETE FROM job_applications;
      DELETE FROM saved_jobs;
      DELETE FROM jobs;
      DELETE FROM companies;
      DELETE FROM users;
    `);
  }

  const now = new Date().toISOString();
  const demoPass = hashPassword('DemoPass123!');

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, title, company_name, location, bio, skills_json, portfolio_url, avatar_initials, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const users = [
    [
      'usr-candidate-1',
      'Layla Al-Mansoor',
      'layla@candidate.dev',
      demoPass,
      'candidate',
      'Senior Full-Stack Engineer',
      null,
      'Dubai / Remote',
      'Product-minded TypeScript, Next.js, and distributed systems engineer with 7 years shipping fintech and SaaS platforms.',
      JSON.stringify(['TypeScript', 'Next.js', 'Node.js', 'PostgreSQL', 'GraphQL', 'AWS']),
      'https://github.com/layla-almansoor',
      'LA',
      now,
    ],
    [
      'usr-recruiter-1',
      'Marcus Vance',
      'marcus@veridiancloud.io',
      demoPass,
      'recruiter',
      'VP of Talent & Engineering Ops',
      'Veridian Cloud Systems',
      'San Francisco, CA',
      'Leading technical hiring across infrastructure, AI tooling, and core platform teams at Veridian.',
      JSON.stringify(['Technical Recruiting', 'Engineering Org Design', 'Hiring Pipelines']),
      'https://veridiancloud.io/careers',
      'MV',
      now,
    ],
    [
      'usr-recruiter-2',
      'Hana Takahashi',
      'hana@kestrelai.com',
      demoPass,
      'recruiter',
      'Head of People',
      'Kestrel Robotics & AI',
      'London, UK',
      'Scaling multidisciplinary ML systems and robotics software engineering teams across Europe and MENA.',
      JSON.stringify(['Talent Strategy', 'Robotics Hiring', 'Compensation Design']),
      'https://kestrelai.com/team',
      'HT',
      now,
    ],
    [
      'usr-freelancer-1',
      'Tariq Haddad',
      'tariq@haddadstudio.dev',
      demoPass,
      'freelancer',
      'Principal Product Designer & Flutter Architect',
      'Haddad Independent Studio',
      'Amman / Remote',
      'Independent contractor delivering design systems, Next.js web platforms, and production Flutter apps for Series A–C teams.',
      JSON.stringify(['Flutter', 'Dart', 'Figma', 'Next.js', 'Design Systems', 'REST APIs']),
      'https://tariqhaddad.studio',
      'TH',
      now,
    ],
    [
      'usr-freelancer-2',
      'Elena Rostova',
      'elena@rostovasecurity.io',
      demoPass,
      'freelancer',
      'Cloud Security & DevOps Specialist',
      'Rostova Cloud Advisory',
      'Berlin, Germany',
      'Zero-trust Kubernetes architecture, SOC2 readiness, and Terraform automation for fast-growing engineering orgs.',
      JSON.stringify(['Kubernetes', 'Terraform', 'AWS', 'SOC2', 'CI/CD', 'Go']),
      'https://rostovasecurity.io',
      'ER',
      now,
    ],
    [
      'usr-client-1',
      'Daniel Park',
      'daniel@novapay.co',
      demoPass,
      'client',
      'Founder & CTO',
      'NovaPay Treasury',
      'New York, NY',
      'Hiring specialized contractors for high-leverage architecture sprints, mobile apps, and security audits.',
      JSON.stringify(['Fintech', 'Vendor Management', 'Product Architecture']),
      'https://novapay.co',
      'DP',
      now,
    ],
    [
      'usr-partner-1',
      'Nadia Al-Harbi',
      'nadia@qimmah.vc',
      demoPass,
      'partner',
      'Director of Ecosystem & Partner Hiring',
      'Qimmah Ventures Group',
      'Riyadh, Saudi Arabia',
      'Managing contributing partner cohorts (شركة مساهمة), joint engineering fellowships, and startup hiring initiatives.',
      JSON.stringify(['Partner Programs', 'Cohort Hiring', 'Venture Ecosystem']),
      'https://qimmah.vc',
      'NA',
      now,
    ],
    [
      'usr-supporter-1',
      'Omar Al-Zahrani',
      'omar@atlasfoundation.org',
      demoPass,
      'supporter',
      'Managing Patron',
      'Atlas Open Talent Foundation',
      'Abu Dhabi, UAE',
      'Supporting transparent tech hiring, open freelance standards, and emerging talent programs across the region.',
      JSON.stringify(['Philanthropy', 'Tech Community', 'Open Hiring']),
      'https://atlasfoundation.org',
      'OZ',
      now,
    ],
  ];

  for (const u of users) {
    insertUser.run(...u);
  }

  const insertCompany = db.prepare(`
    INSERT INTO companies (id, owner_id, name, tagline, description, culture_highlights_json, tech_stack_json, location, size, website, is_partner, partner_tier, cover_image, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const companies = [
    [
      'comp-veridian',
      'usr-recruiter-1',
      'Veridian Cloud Systems',
      'Next-generation developer observability & edge compute.',
      'Veridian builds sub-millisecond telemetry pipelines and edge compute runtimes trusted by 4,200+ engineering teams worldwide.',
      JSON.stringify([
        'Async-first documentation culture',
        '4-day deep work engineering blocks',
        '$4,000 annual learning & home-office stipend',
        'Transparent salary bands & equity ownership',
      ]),
      JSON.stringify(['Rust', 'TypeScript', 'Next.js', 'ClickHouse', 'Kubernetes']),
      'San Francisco / Remote',
      '180-250 employees',
      'https://veridiancloud.io',
      1,
      'Strategic Partner',
      '/images/hero-workspace.jpg',
      now,
    ],
    [
      'comp-kestrel',
      'usr-recruiter-2',
      'Kestrel Robotics & AI',
      'Autonomous warehouse intelligence & spatial perception.',
      'Kestrel combines real-time computer vision, fleet orchestration, and human-in-the-loop tooling for global logistics hubs.',
      JSON.stringify([
        'Hybrid research & hardware testbeds in London',
        'Quarterly hack-weeks with direct product deployment',
        'Comprehensive relocation & visa sponsorship',
      ]),
      JSON.stringify(['Python', 'C++', 'PyTorch', 'React', 'ROS2']),
      'London, UK (Hybrid)',
      '95-140 employees',
      'https://kestrelai.com',
      1,
      'Hiring Cohort',
      '/images/engineering-team.jpg',
      now,
    ],
    [
      'comp-qimmah',
      'usr-partner-1',
      'Qimmah Ventures Group',
      'MENA & global venture studio co-investing in technical founders.',
      'Contributing partner company (شركة مساهمة) sponsoring cross-border engineering fellowships and high-growth startup hiring cohorts.',
      JSON.stringify([
        'Direct placement across 28 portfolio startups',
        'Executive engineering mentorship',
        'Bilingual Arabic/English tech leadership track',
      ]),
      JSON.stringify(['TypeScript', 'Go', 'Flutter', 'PostgreSQL', 'Terraform']),
      'Riyadh / Dubai (Hybrid)',
      '300+ portfolio network',
      'https://qimmah.vc',
      1,
      'Strategic Partner',
      '/images/partner-summit.jpg',
      now,
    ],
  ];

  for (const c of companies) {
    insertCompany.run(...c);
  }

  const insertJob = db.prepare(`
    INSERT INTO jobs (id, company_id, recruiter_id, title, department, employment_type, work_mode, location, salary_min, salary_max, currency, description, requirements_json, benefits_json, is_partner_backed, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const jobs = [
    [
      'job-1',
      'comp-veridian',
      'usr-recruiter-1',
      'Staff Full-Stack Engineer (Observability Console)',
      'Engineering',
      'full-time',
      'remote',
      'Global Remote',
      165000,
      205000,
      'USD',
      'Architect and ship high-density query builders, live trace visualizers, and multi-tenant RBAC controls for Veridian Cloud Console.',
      JSON.stringify([
        '6+ years with TypeScript, React/Next.js, and high-throughput APIs',
        'Experience profiling browser rendering and streaming telemetry UIs',
        'Strong product intuition and ownership from RFC to production',
      ]),
      JSON.stringify(['Remote-first stipend', 'Top-quartile equity', 'Unlimited PTO + 20 mandatory rest days']),
      1,
      'open',
      now,
    ],
    [
      'job-2',
      'comp-kestrel',
      'usr-recruiter-2',
      'Senior Applied ML Systems Engineer',
      'AI & Perception',
      'full-time',
      'hybrid',
      'London, UK',
      140000,
      178000,
      'USD',
      'Productionize multi-camera spatial transformers on edge GPUs and build evaluation harnesses for autonomous warehouse pickers.',
      JSON.stringify([
        'Strong PyTorch, TensorRT/ONNX optimization, and C++ or Rust fundamentals',
        'Track record shipping computer vision models to edge hardware',
      ]),
      JSON.stringify(['London studio lab access', 'Relocation package', 'Private health & dental']),
      1,
      'open',
      now,
    ],
    [
      'job-3',
      'comp-qimmah',
      'usr-partner-1',
      'Lead Mobile Architect (Flutter & Fintech Core)',
      'Portfolio Cohort',
      'full-time',
      'hybrid',
      'Riyadh, Saudi Arabia',
      125000,
      160000,
      'USD',
      'Partner-backed leadership role across Qimmah Ventures flagship payments venture, owning the cross-platform Flutter architecture and offline-first ledger sync.',
      JSON.stringify([
        '5+ years production mobile architecture with Flutter / Dart',
        'Deep understanding of secure key storage, biometrics, and CI/CD',
      ]),
      JSON.stringify(['Partner Cohort fast-track', 'Housing & schooling allowance', 'Performance equity']),
      1,
      'open',
      now,
    ],
    [
      'job-4',
      'comp-veridian',
      'usr-recruiter-1',
      'Principal Product Designer (Developer Tools)',
      'Design',
      'full-time',
      'remote',
      'Europe / US East Remote',
      150000,
      185000,
      'USD',
      'Lead visual craft, information architecture, and design system governance across our web console, CLI output, and mobile incident companion.',
      JSON.stringify([
        'Portfolio demonstrating complex B2B developer workflows',
        'Fluency in Figma tokens and working closely with frontend engineers',
      ]),
      JSON.stringify(['$4,000 hardware & workspace setup', 'Annual company retreat', 'Equity grant']),
      0,
      'open',
      now,
    ],
    [
      'job-5',
      'comp-kestrel',
      'usr-recruiter-2',
      'Site Reliability & Fleet Operations Engineer',
      'Infrastructure',
      'full-time',
      'onsite',
      'London, UK',
      118000,
      148000,
      'USD',
      'Keep 12,000+ deployed edge robotics nodes healthy with deterministic OTA updates, Prometheus telemetry, and automated rollback pipelines.',
      JSON.stringify([
        'Kubernetes, Linux networking, Terraform, and incident response mastery',
        'Comfort working onsite alongside hardware integration teams',
      ]),
      JSON.stringify(['Catered studio lunches', 'Commuter pass', '28 days paid leave']),
      0,
      'open',
      now,
    ],
  ];

  for (const j of jobs) {
    insertJob.run(...j);
  }

  db.prepare('INSERT INTO saved_jobs (user_id, job_id, created_at) VALUES (?, ?, ?)').run(
    'usr-candidate-1',
    'job-1',
    now
  );

  db.prepare(`
    INSERT INTO job_applications (id, job_id, candidate_id, cover_note, portfolio_url, expected_salary, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'app-1',
    'job-1',
    'usr-candidate-1',
    'Built real-time WebSocket dashboards handling 80k events/sec in Next.js and Rust/Node backends.',
    'https://github.com/layla-almansoor',
    185000,
    'interview',
    now
  );

  db.prepare(`
    INSERT INTO job_applications (id, job_id, candidate_id, cover_note, portfolio_url, expected_salary, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'app-2',
    'job-3',
    'usr-candidate-1',
    'Led cross-platform web + Flutter delivery for a regional multi-currency wallet.',
    'https://github.com/layla-almansoor',
    145000,
    'reviewing',
    now
  );

  const insertService = db.prepare(`
    INSERT INTO freelance_services (id, freelancer_id, title, category, tagline, description, deliverables_json, price, delivery_days, rating, completed_count, cover_image, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const services = [
    [
      'srv-1',
      'usr-freelancer-1',
      'Production Flutter MVP + REST API Integration',
      'Mobile Engineering',
      'Cross-platform iOS & Android Flutter app with clean state architecture.',
      'End-to-end delivery of a polished Flutter application connected to your REST/GraphQL backend, including authentication, responsive layouts, and store-ready builds.',
      JSON.stringify([
        'Interactive Figma wireframe alignment',
        'Clean Flutter codebase with Riverpod/Provider state & API client',
        'Automated widget tests + Android/iOS build scripts',
      ]),
      4200,
      14,
      4.98,
      23,
      '/images/remote-freelance.jpg',
      now,
    ],
    [
      'srv-2',
      'usr-freelancer-2',
      'SOC2 Cloud Hardening & Kubernetes Audit',
      'Cloud & Security',
      'Comprehensive AWS/GCP + Kubernetes security remediation in 10 days.',
      'Full infrastructure posture audit, IAM least-privilege refactoring, Terraform modules, and automated CI/CD vulnerability gates.',
      JSON.stringify([
        'Executive security posture scorecard & risk matrix',
        'Production Terraform & Kubernetes RBAC pull requests',
        'SOC2 evidence automation checklist',
      ]),
      3600,
      10,
      4.95,
      19,
      '/images/engineering-team.jpg',
      now,
    ],
    [
      'srv-3',
      'usr-freelancer-1',
      'B2B SaaS Design System & Next.js Component Kit',
      'Product Design',
      'Accessible multi-theme UI kit in Figma + Tailwind/Next.js.',
      'Unify your product UI with a documented design token architecture, responsive layouts, and production-ready React/TypeScript components.',
      JSON.stringify([
        'Figma variables & component library',
        '25+ typed React/Tailwind components with Storybook docs',
        'WCAG AA contrast & keyboard navigation audit',
      ]),
      2900,
      9,
      4.97,
      31,
      '/images/hero-workspace.jpg',
      now,
    ],
  ];

  for (const s of services) {
    insertService.run(...s);
  }

  const insertProject = db.prepare(`
    INSERT INTO freelance_projects (id, client_id, title, category, description, budget_min, budget_max, timeline_days, skills_json, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertProject.run(
    'prj-1',
    'usr-client-1',
    'Treasury Analytics Mobile Companion (Flutter)',
    'Mobile Engineering',
    'Looking for a senior Flutter engineer to build an executive cash-flow monitoring app with biometric sign-in, multi-currency charts, and approval workflows.',
    4500,
    7000,
    21,
    JSON.stringify(['Flutter', 'Dart', 'REST APIs', 'FinTech']),
    'open',
    now
  );

  insertProject.run(
    'prj-2',
    'usr-client-1',
    'Zero-Downtime Postgres to Multi-Region Read Replica Migration',
    'Cloud & Security',
    'Need an experienced DevOps/Database specialist to architect logical replication cutover and automated failover drills for our treasury ledger.',
    3200,
    5000,
    12,
    JSON.stringify(['PostgreSQL', 'Terraform', 'AWS RDS', 'Observability']),
    'open',
    now
  );

  db.prepare(`
    INSERT INTO proposals (id, project_id, freelancer_id, cover_letter, proposed_price, delivery_days, deliverables_json, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'prop-1',
    'prj-1',
    'usr-freelancer-1',
    'I recently shipped a multi-currency treasury approval app in Flutter with hardware-backed auth and offline caching. Ready to start Monday.',
    5400,
    18,
    JSON.stringify(['Architecture & UI Prototype', 'Core Ledger & Biometric Auth', 'QA, Tests & Store Release']),
    'pending',
    now
  );

  db.prepare(`
    INSERT INTO contracts (id, title, source_type, source_id, client_id, freelancer_id, amount, status, milestones_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'ctr-1',
    'Design System & Next.js Component Kit',
    'service_order',
    'srv-3',
    'usr-client-1',
    'usr-freelancer-1',
    2900,
    'active',
    JSON.stringify([
      { id: 'ms-1', title: 'Design Tokens & Core Primitives', amount: 1100, status: 'approved' },
      { id: 'ms-2', title: 'Dashboard Tables & Modal Kit', amount: 1100, status: 'submitted' },
      { id: 'ms-3', title: 'Accessibility Audit & Handoff', amount: 700, status: 'in_progress' },
    ]),
    now
  );

  const insertPartner = db.prepare(`
    INSERT INTO partner_organizations (id, user_id, company_name, arabic_label, tier, industry, headquarters, contribution_summary, co_hosted_initiatives_json, open_roles_count, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPartner.run(
    'part-1',
    'usr-partner-1',
    'Qimmah Ventures Group',
    'شركة مساهمة',
    'Strategic Partner',
    'Venture Studio & FinTech',
    'Riyadh, Saudi Arabia',
    'Co-funding the 2026 MENA-Global Systems Engineering Fellowship and sponsoring 15+ portfolio hiring roles.',
    JSON.stringify(['MENA Distributed Systems Cohort 2026', 'Cross-Border Flutter Accelerator']),
    14,
    'verified',
    now
  );

  insertPartner.run(
    'part-2',
    'usr-recruiter-1',
    'Veridian Cloud Systems',
    'شركة مساهمة',
    'Hiring Cohort',
    'Cloud Infrastructure',
    'San Francisco, CA',
    'Contributing partner providing open-source benchmark bounties and remote engineering mentorship.',
    JSON.stringify(['Open Telemetry Hiring Track', 'Staff Engineering Office Hours']),
    6,
    'verified',
    now
  );

  const insertSupporter = db.prepare(`
    INSERT INTO platform_supporters (id, user_id, supporter_name, organization, arabic_label, tier, amount, message, featured, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertSupporter.run(
    'sup-1',
    'usr-supporter-1',
    'Omar Al-Zahrani',
    'Atlas Open Talent Foundation',
    'داعم للموقع',
    'Founding Sponsor',
    5000,
    'Proud to back transparent hiring pipelines and zero-gatekeeping freelance opportunity.',
    1,
    now
  );

  insertSupporter.run(
    'sup-2',
    null,
    'Dr. Samira Khoury',
    'Cedar Engineering Guild',
    'داعم للموقع',
    'Gold Patron',
    1500,
    'Supporting community fellowships and verified remote engineering standards.',
    1,
    now
  );

  insertSupporter.run(
    'sup-3',
    null,
    'Northstar Developer Collective',
    'Northstar Collective',
    'داعم للموقع',
    'Silver Patron',
    500,
    'Helping keep WorkNexus accessible for independent contractors and early-stage teams.',
    1,
    now
  );
}

if (require.main === module) {
  ensureSeeded(true);
  console.log('WorkNexus database seeded successfully.');
}
