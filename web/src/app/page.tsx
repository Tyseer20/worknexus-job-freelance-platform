'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Laptop,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { FreelanceService, JobItem, PartnerOrganization, SupporterItem } from '@/lib/types';

export default function HomePage() {
  const { demoSwitch } = useAuth();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [services, setServices] = useState<FreelanceService[]>([]);
  const [partners, setPartners] = useState<PartnerOrganization[]>([]);
  const [supporters, setSupporters] = useState<SupporterItem[]>([]);
  const [totalPledged, setTotalPledged] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch('/api/jobs').then((r) => r.json()),
      fetch('/api/freelance/services').then((r) => r.json()),
      fetch('/api/partners').then((r) => r.json()),
      fetch('/api/sponsors').then((r) => r.json()),
    ])
      .then(([jData, sData, pData, spData]) => {
        setJobs((jData.jobs || []).slice(0, 3));
        setServices((sData.services || []).slice(0, 3));
        setPartners(pData.partners || []);
        setSupporters(spData.supporters || []);
        setTotalPledged(spData.totalPledged || 0);
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Integrated Hiring · Freelance · شركة مساهمة · داعم للموقع</span>
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Where corporate hiring meets independent craftsmanship.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              One unified platform connecting global candidates, engineering recruiters, fixed-scope freelancers,
              enterprise clients, contributing partner companies (<span className="font-semibold text-slate-800">شركة مساهمة</span>),
              and community supporters (<span className="font-semibold text-slate-800">داعم للموقع</span>).
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
              >
                <Briefcase className="h-4 w-4" />
                <span>Explore Open Roles</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/freelance"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <Laptop className="h-4 w-4 text-teal-700" />
                <span>Hire or Offer Freelance</span>
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-100 pt-6">
              <div>
                <p className="text-2xl font-bold text-slate-900">{jobs.length || 5}+</p>
                <p className="text-xs font-medium text-slate-500">Curated Tech Roles</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{partners.length || 2}</p>
                <p className="text-xs font-medium text-slate-500">Partner Orgs (شركة مساهمة)</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">${totalPledged.toLocaleString()}</p>
                <p className="text-xs font-medium text-slate-500">Backed by Supporters</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                <img
                  src="/images/hero-workspace.jpg"
                  alt="Modern engineering workspace"
                  className="h-56 w-full object-cover sm:h-64"
                />
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                <img
                  src="/images/engineering-team.jpg"
                  alt="Software engineering team collaborating"
                  className="h-40 w-full object-cover"
                />
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                <img
                  src="/images/remote-freelance.jpg"
                  alt="Remote developer desk setup"
                  className="h-40 w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Six Core Role Journeys */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Six Built-In Platform Journeys</h2>
            <p className="mt-1 text-sm text-slate-600">
              Click any persona to switch your live workspace role immediately and test the full workflow.
            </p>
          </div>
          <Link href="/dashboard" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
            Open Role Workspace →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              role: 'candidate' as const,
              title: 'Job Seeker / Candidate',
              desc: 'Filter remote, hybrid, and on-site roles by salary, save positions, and apply directly.',
              href: '/jobs',
              cta: 'Browse Jobs',
            },
            {
              role: 'recruiter' as const,
              title: 'Employer / Recruiter',
              desc: 'Publish open roles, showcase company culture, and advance applicants through stages.',
              href: '/dashboard',
              cta: 'Manage Pipeline',
            },
            {
              role: 'freelancer' as const,
              title: 'Freelancer / Contractor',
              desc: 'Offer fixed-scope services, bid on client briefs, and deliver contract milestones.',
              href: '/freelance',
              cta: 'Freelance Studio',
            },
            {
              role: 'client' as const,
              title: 'Client / Buyer',
              desc: 'Post custom freelance briefs, compare proposals, hire contractors, and approve milestones.',
              href: '/freelance',
              cta: 'Post Brief',
            },
            {
              role: 'partner' as const,
              title: 'Contributing Partner (شركة مساهمة)',
              desc: 'Co-host hiring cohorts, sponsor open initiatives, and spotlight partner-backed roles.',
              href: '/partners',
              cta: 'Partner Portal',
            },
            {
              role: 'supporter' as const,
              title: 'Platform Supporter (داعم للموقع)',
              desc: 'Back community fellowships, choose a sponsorship tier, and join the Supporter Wall.',
              href: '/sponsors',
              cta: 'Support Platform',
            },
          ].map((card) => (
            <div
              key={card.role}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300"
            >
              <div>
                <h3 className="text-base font-bold text-slate-900">{card.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => demoSwitch(card.role)}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Activate {card.role} persona
                </button>
                <Link href={card.href} className="text-xs font-semibold text-slate-700 hover:text-slate-900">
                  {card.cta} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Corporate & Startup Roles */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Featured Corporate & Startup Roles</h2>
              <p className="mt-1 text-sm text-slate-600">Transparent salary bands, remote/hybrid filters, and partner-backed cohorts.</p>
            </div>
            <Link href="/jobs" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
              View all jobs →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5 transition hover:border-teal-400 hover:bg-white hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-teal-700">{job.company.name}</span>
                    {job.isPartnerBacked && (
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 border border-teal-200">
                        شركة مساهمة
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900 group-hover:text-teal-800">{job.title}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 border border-slate-200 capitalize">
                      {job.workMode}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {job.location}
                    </span>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
                  <span className="font-bold text-slate-900">
                    ${(job.salaryMin / 1000).toFixed(0)}k – ${(job.salaryMax / 1000).toFixed(0)}k
                  </span>
                  <span className="font-semibold text-teal-700">Apply →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Freelance & Partner + Supporter Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Fixed-Scope Freelance Services</h2>
              <Link href="/freelance" className="text-xs font-semibold text-teal-700 hover:underline">
                Open Marketplace →
              </Link>
            </div>
            <div className="mt-4 space-y-4">
              {services.map((srv) => (
                <Link
                  key={srv.id}
                  href="/freelance"
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center hover:border-teal-300"
                >
                  <img
                    src={srv.coverImage}
                    alt={srv.title}
                    className="h-24 w-full rounded-xl object-cover sm:w-36 shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-teal-700">{srv.category}</span>
                      <span className="text-sm font-bold text-slate-900">${srv.price.toLocaleString()}</span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">{srv.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{srv.tagline}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                      <span>By {srv.freelancer.name}</span>
                      <span>· {srv.deliveryDays} days delivery</span>
                      <span>· ★ {srv.rating}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {/* Partner Highlight */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <img src="/images/partner-summit.jpg" alt="Partner summit room" className="h-36 w-full object-cover" />
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
                    <Building2 className="h-4 w-4" />
                    Contributing Partners · شركة مساهمة
                  </span>
                  <Link href="/partners" className="text-xs font-semibold text-teal-700 hover:underline">
                    Partner Portal →
                  </Link>
                </div>
                <div className="mt-3 space-y-2.5">
                  {partners.slice(0, 2).map((p) => (
                    <div key={p.id} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{p.companyName}</span>
                        <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-900">
                          {p.tier}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{p.contributionSummary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Supporter Wall Highlight */}
            <div className="rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/70 to-white p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <HeartHandshake className="h-4 w-4" />
                  Platform Supporters · داعم للموقع
                </span>
                <Link href="/sponsors" className="text-xs font-semibold text-rose-700 hover:underline">
                  Become a Supporter →
                </Link>
              </div>
              <div className="mt-3 space-y-2">
                {supporters.slice(0, 3).map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl border border-rose-100 bg-white px-3 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{s.supporterName}</p>
                      <p className="text-[11px] text-slate-500">{s.tier} · {s.arabicLabel}</p>
                    </div>
                    <span className="text-xs font-bold text-rose-700">${s.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
