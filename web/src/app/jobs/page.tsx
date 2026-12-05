'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Briefcase, Building2, Filter, MapPin, Plus, Search, X } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { JobItem } from '@/lib/types';

export default function JobsPage() {
  const { user, apiFetch } = useAuth();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [workMode, setWorkMode] = useState('all');
  const [minSalary, setMinSalary] = useState('0');
  const [partnerOnly, setPartnerOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const [postOpen, setPostOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    department: 'Engineering',
    workMode: 'remote',
    location: 'Global Remote',
    salaryMin: '130000',
    salaryMax: '175000',
    description: '',
    requirements: '',
    companyName: '',
  });
  const [feedback, setFeedback] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (workMode !== 'all') params.set('workMode', workMode);
    if (Number(minSalary) > 0) params.set('minSalary', minSalary);
    if (partnerOnly) params.set('partnerOnly', 'true');
    if (savedOnly) params.set('savedOnly', 'true');

    const res = await apiFetch(`/jobs?${params.toString()}`);
    const data = await res.json();
    setJobs(data.jobs || []);
    setLoading(false);
  }, [apiFetch, q, workMode, minSalary, partnerOnly, savedOnly]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const toggleSave = async (jobId: string) => {
    if (!user) {
      setFeedback('Sign in or activate a demo role in the top bar to save jobs.');
      return;
    }
    const res = await apiFetch(`/jobs/${jobId}/save`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, saved: data.saved } : j)));
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await apiFetch('/jobs', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        salaryMin: Number(form.salaryMin),
        salaryMax: Number(form.salaryMax),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not publish job.');
      return;
    }
    setPostOpen(false);
    setForm({
      title: '',
      department: 'Engineering',
      workMode: 'remote',
      location: 'Global Remote',
      salaryMin: '130000',
      salaryMax: '175000',
      description: '',
      requirements: '',
      companyName: '',
    });
    setFeedback('New job listing published!');
    loadJobs();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Corporate & Startup Job Board</h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter verified remote, hybrid, and on-site engineering, AI, product, and partner-backed roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!user) {
              setFeedback('Activate Recruiter or Partner role (or sign in) to post a job.');
              return;
            }
            setPostOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          <span>Post Job Listing</span>
        </button>
      </div>

      {feedback && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search role, skill, company, or location..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-600 focus:bg-white"
          />
        </div>
        <div className="md:col-span-2">
          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
          >
            <option value="all">All Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={minSalary}
            onChange={(e) => setMinSalary(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
          >
            <option value="0">Any Salary</option>
            <option value="120000">$120k+ max</option>
            <option value="150000">$150k+ max</option>
            <option value="180000">$180k+ max</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 md:col-span-3">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={partnerOnly}
              onChange={(e) => setPartnerOnly(e.target.checked)}
              className="rounded border-slate-300 text-teal-700"
            />
            <span>Partner-backed</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={(e) => setSavedOnly(e.target.checked)}
              className="rounded border-slate-300 text-teal-700"
            />
            <span>Saved only</span>
          </label>
        </div>
      </div>

      {/* Results */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading job listings...
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <Filter className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No jobs match your filters.</p>
          </div>
        ) : (
          jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 sm:flex-row sm:items-center"
            >
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-800">
                    <Building2 className="h-3.5 w-3.5" />
                    {job.company.name}
                  </span>
                  {job.isPartnerBacked && (
                    <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                      Partner Cohort · شركة مساهمة
                    </span>
                  )}
                  {job.applied && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      Applied
                    </span>
                  )}
                </div>
                <Link href={`/jobs/${job.id}`} className="mt-1.5 block text-lg font-bold text-slate-900 hover:text-teal-700">
                  {job.title}
                </Link>
                <p className="mt-1 text-sm text-slate-600 line-clamp-2">{job.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="rounded-md bg-slate-100 px-2 py-1 font-medium capitalize text-slate-700">
                    {job.workMode}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> {job.department}
                  </span>
                  <span className="font-bold text-slate-900">
                    ${job.salaryMin.toLocaleString()} – ${job.salaryMax.toLocaleString()} {job.currency}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                <button
                  type="button"
                  onClick={() => toggleSave(job.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    job.saved
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>{job.saved ? 'Saved' : 'Save'}</span>
                </button>
                <Link
                  href={`/jobs/${job.id}`}
                  className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  View & Apply
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Post Job Modal */}
      {postOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Post New Job Listing</h2>
              <button type="button" onClick={() => setPostOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateJob} className="mt-4 space-y-3">
              <input
                required
                placeholder="Role title (e.g. Senior Rust Systems Engineer)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Department (Engineering, AI, Design)"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <select
                  value={form.workMode}
                  onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">On-site</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Location"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Company name (optional)"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Min Salary USD"
                  value={form.salaryMin}
                  onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Max Salary USD"
                  value={form.salaryMax}
                  onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Role overview & mission..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Requirements (one per line)"
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Publish Role
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
