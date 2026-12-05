'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, CheckCircle2, FileCheck2, Layers, Save, Users } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { ContractItem, MilestoneItem } from '@/lib/types';

interface DashboardData {
  applications: {
    id: string;
    jobId: string;
    jobTitle: string;
    companyName: string;
    workMode: string;
    location: string;
    status: string;
    coverNote: string;
  }[];
  postedJobs: {
    id: string;
    title: string;
    companyName: string;
    workMode: string;
    location: string;
    applicantsCount: number;
  }[];
  incomingApplicants: {
    id: string;
    jobId: string;
    jobTitle: string;
    candidateName: string;
    candidateTitle: string;
    candidateEmail: string;
    avatarInitials: string;
    coverNote: string;
    status: string;
  }[];
  contracts: ContractItem[];
  savedJobs: {
    id: string;
    title: string;
    companyName: string;
    workMode: string;
    location: string;
  }[];
}

const APP_STATUSES = ['submitted', 'reviewing', 'interview', 'offer', 'rejected'] as const;
const MILESTONE_STATUSES: MilestoneItem['status'][] = ['pending', 'in_progress', 'submitted', 'approved'];

export default function DashboardPage() {
  const { user, demoSwitch, apiFetch, refreshUser } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: '',
    title: '',
    location: '',
    bio: '',
    skills: '',
    portfolioUrl: '',
  });
  const [msg, setMsg] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    const res = await apiFetch('/dashboard');
    if (res.ok) {
      setData(await res.json());
    }
  }, [apiFetch, user]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name,
        title: user.title,
        location: user.location,
        bio: user.bio,
        skills: user.skills.join(', '),
        portfolioUrl: user.portfolioUrl || '',
      });
      loadDashboard();
    }
  }, [user, loadDashboard]);

  const updateApplicantStatus = async (appId: string, status: string) => {
    const res = await apiFetch(`/jobs/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMsg(`Applicant moved to "${status}".`);
      loadDashboard();
    }
  };

  const updateMilestone = async (contractId: string, milestoneId: string, status: MilestoneItem['status']) => {
    const res = await apiFetch(`/freelance/contracts/${contractId}/milestones/${milestoneId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMsg(`Milestone updated to "${status}".`);
      loadDashboard();
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(profileForm),
    });
    if (res.ok) {
      await refreshUser();
      setMsg('Profile & portfolio saved.');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Sign in to access your Role Workspace</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pick a demo persona below or sign in with your own credentials to test applications, hiring pipelines, and contracts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          {(['candidate', 'recruiter', 'freelancer', 'client', 'partner', 'supporter'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => demoSwitch(r)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold capitalize text-slate-800 hover:border-teal-500 hover:bg-teal-50"
            >
              Demo {r}
            </button>
          ))}
        </div>
        <Link href="/auth" className="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white">
          Go to Sign In / Register
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Workspace · {user.name}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Active role: <span className="font-bold capitalize text-teal-800">{user.role}</span> · {user.title}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/jobs" className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            Browse / Post Jobs
          </Link>
          <Link href="/freelance" className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white">
            Freelance Marketplace
          </Link>
        </div>
      </div>

      {msg && (
        <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-900">
          {msg}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Job Applications (Candidate) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Briefcase className="h-5 w-5 text-teal-700" />
              My Job Applications ({data?.applications.length || 0})
            </h2>
            {!data?.applications.length ? (
              <p className="mt-3 text-sm text-slate-500">
                No applications submitted yet. Explore roles on the <Link href="/jobs" className="text-teal-700 underline">Job Board</Link>.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.applications.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                    <div>
                      <Link href={`/jobs/${a.jobId}`} className="text-sm font-bold text-slate-900 hover:text-teal-700">
                        {a.jobTitle}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {a.companyName} · {a.workMode} · {a.location}
                      </p>
                    </div>
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold capitalize text-teal-800 border border-teal-200">
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hiring Pipeline (Recruiter / Partner) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Users className="h-5 w-5 text-indigo-700" />
              Hiring Pipeline & Applicants ({data?.incomingApplicants.length || 0})
            </h2>
            {!data?.incomingApplicants.length ? (
              <p className="mt-3 text-sm text-slate-500">
                Switch to Recruiter or Partner persona (or post a job) to review incoming candidate applications.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.incomingApplicants.map((app) => (
                  <div key={app.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {app.candidateName} <span className="font-normal text-slate-500">· {app.candidateTitle}</span>
                        </p>
                        <p className="text-xs text-teal-700 font-medium">Applied to: {app.jobTitle}</p>
                      </div>
                      <select
                        value={app.status}
                        onChange={(e) => updateApplicantStatus(app.id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold capitalize"
                      >
                        {APP_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="mt-2 text-xs text-slate-600">{app.coverNote}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Freelance Contracts & Milestones */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <FileCheck2 className="h-5 w-5 text-emerald-700" />
              Freelance Contracts & Milestones ({data?.contracts.length || 0})
            </h2>
            {!data?.contracts.length ? (
              <p className="mt-3 text-sm text-slate-500">
                No active contracts yet. Order a service or hire a freelancer on the Freelance Marketplace.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {data.contracts.map((ctr) => (
                  <div key={ctr.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{ctr.title}</h3>
                        <p className="text-xs text-slate-500">
                          Client: {ctr.clientName} · Freelancer: {ctr.freelancerName} · Total: ${ctr.amount.toLocaleString()}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-emerald-800">
                        {ctr.status}
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {ctr.milestones.map((ms) => (
                        <div key={ms.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                          <span className="font-medium text-slate-800">
                            {ms.title} (${ms.amount.toLocaleString()})
                          </span>
                          <select
                            value={ms.status}
                            onChange={(e) =>
                              updateMilestone(ctr.id, ms.id, e.target.value as MilestoneItem['status'])
                            }
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold"
                          >
                            {MILESTONE_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace('_', ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Profile & Saved Jobs Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Profile & Portfolio</h2>
            <form onSubmit={saveProfile} className="mt-4 space-y-3">
              <input
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="Full name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={profileForm.title}
                onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                placeholder="Headline"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={profileForm.location}
                onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                placeholder="Location"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={profileForm.portfolioUrl}
                onChange={(e) => setProfileForm({ ...profileForm, portfolioUrl: e.target.value })}
                placeholder="Portfolio / GitHub URL"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={profileForm.skills}
                onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                placeholder="Skills (comma-separated)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                placeholder="Bio"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Saved Jobs ({data?.savedJobs.length || 0})</h2>
            <div className="mt-3 space-y-2">
              {data?.savedJobs.map((j) => (
                <Link
                  key={j.id}
                  href={`/jobs/${j.id}`}
                  className="block rounded-xl border border-slate-100 bg-slate-50 p-3 hover:border-teal-300"
                >
                  <p className="text-xs font-bold text-slate-900">{j.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {j.companyName} · {j.location}
                  </p>
                </Link>
              ))}
              {!data?.savedJobs.length && <p className="text-xs text-slate-500">No saved jobs yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
