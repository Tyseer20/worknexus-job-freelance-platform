'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Bookmark, Building2, CheckCircle2, Globe, MapPin, Send } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { JobItem } from '@/lib/types';

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, apiFetch } = useAuth();
  const [job, setJob] = useState<JobItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverNote, setCoverNote] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadJob = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch(`/jobs/${params.id}`);
    if (res.ok) {
      const data = await res.json();
      setJob(data.job);
    }
    setLoading(false);
  }, [apiFetch, params.id]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusMsg('Please sign in or switch to the Candidate persona in the header to apply.');
      return;
    }
    const res = await apiFetch(`/jobs/${params.id}/apply`, {
      method: 'POST',
      body: JSON.stringify({
        coverNote,
        portfolioUrl: portfolioUrl || user.portfolioUrl,
        expectedSalary: expectedSalary ? Number(expectedSalary) : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || 'Unable to submit application.');
      return;
    }
    setStatusMsg('Application submitted! Track its pipeline status in your Workspace.');
    loadJob();
  };

  const toggleSave = async () => {
    if (!user) {
      setStatusMsg('Sign in or activate a demo role to save jobs.');
      return;
    }
    const res = await apiFetch(`/jobs/${params.id}/save`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setJob((prev) => (prev ? { ...prev, saved: data.saved } : prev));
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">Loading role details...</div>;
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-base font-semibold text-slate-800">Role not found.</p>
        <Link href="/jobs" className="mt-2 inline-block text-sm text-teal-700 hover:underline">
          ← Back to Job Board
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Job Board
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-800">
                <Building2 className="h-4 w-4" />
                {job.company.name}
              </span>
              {job.isPartnerBacked && (
                <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-0.5 text-xs font-semibold text-teal-800">
                  Partner Cohort · شركة مساهمة
                </span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">{job.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold capitalize">{job.workMode}</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {job.location}
              </span>
              <span className="font-bold text-slate-900">
                ${job.salaryMin.toLocaleString()} – ${job.salaryMax.toLocaleString()} {job.currency}
              </span>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="text-base font-bold text-slate-900">About the Role</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{job.description}</p>
            </div>

            <div className="mt-6">
              <h2 className="text-base font-bold text-slate-900">Key Requirements</h2>
              <ul className="mt-2 space-y-2">
                {job.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              <h2 className="text-base font-bold text-slate-900">Compensation & Benefits</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.benefits.map((b, i) => (
                  <span key={i} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Company Culture Showcase */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <img src={job.company.coverImage} alt={job.company.name} className="h-48 w-full object-cover" />
            <div className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Life & Culture at {job.company.name}</h2>
                <a
                  href={job.company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" /> Website
                </a>
              </div>
              <p className="mt-2 text-sm text-slate-600">{job.company.description}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {job.company.cultureHighlights.map((h, idx) => (
                  <div key={idx} className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                    • {h}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {job.company.techStack.map((t) => (
                  <span key={t} className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Direct Application Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Direct Application</h2>
              <button
                type="button"
                onClick={toggleSave}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  job.saved ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-600'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {job.saved ? 'Saved' : 'Save'}
              </button>
            </div>

            {statusMsg && (
              <div className="mt-3 rounded-xl bg-teal-50 p-3 text-xs font-medium text-teal-900">{statusMsg}</div>
            )}

            {job.applied ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <p className="font-bold">Application Submitted</p>
                <p className="mt-1 text-xs">Track your hiring pipeline stage in the Workspace dashboard.</p>
                <Link href="/dashboard" className="mt-3 inline-block text-xs font-bold underline">
                  Go to Workspace →
                </Link>
              </div>
            ) : (
              <form onSubmit={handleApply} className="mt-4 space-y-3">
                <textarea
                  required
                  rows={4}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Share relevant systems you've built and why this role fits..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="Portfolio / GitHub URL"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
                <input
                  type="number"
                  value={expectedSalary}
                  onChange={(e) => setExpectedSalary(e.target.value)}
                  placeholder="Expected Salary USD (optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <Send className="h-4 w-4" />
                  <span>Submit Application</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
