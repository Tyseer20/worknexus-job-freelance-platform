'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';
import type { UserRole } from '@/lib/types';

export default function AuthPage() {
  const router = useRouter();
  const { login, register, demoSwitch } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('layla@candidate.dev');
  const [password, setPassword] = useState('DemoPass123!');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('candidate');
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result =
      mode === 'login'
        ? await login(email, password)
        : await register({ name, email, password, role, title, companyName });
    if (!result.ok) {
      setError(result.error || 'Authentication failed');
      return;
    }
    router.push('/dashboard');
  };

  const quickDemo = async (r: UserRole) => {
    const res = await demoSwitch(r);
    if (res.ok) router.push('/dashboard');
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
        <div className="flex gap-2 border-b border-slate-100 pb-4">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-lg px-4 py-2 text-xs font-bold ${
              mode === 'login' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-lg px-4 py-2 text-xs font-bold ${
              mode === 'register' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          {mode === 'register' && (
            <>
              <input
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                <option value="candidate">Job Seeker / Candidate</option>
                <option value="recruiter">Employer / Company Recruiter</option>
                <option value="freelancer">Freelancer / Contractor</option>
                <option value="client">Client / Buyer</option>
                <option value="partner">Contributing Partner Company (شركة مساهمة)</option>
                <option value="supporter">Platform Supporter (داعم للموقع)</option>
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Headline / Role Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  placeholder="Company (optional)"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
            </>
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            {mode === 'login' ? 'Sign In to WorkNexus' : 'Create WorkNexus Account'}
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
        <h2 className="text-base font-bold text-slate-900">1-Click Seeded Demo Accounts</h2>
        <p className="mt-1 text-xs text-slate-500">
          All seeded accounts also work with password <code className="rounded bg-slate-100 px-1">DemoPass123!</code>
        </p>
        <div className="mt-4 space-y-2">
          {[
            { role: 'candidate' as const, label: 'Layla Al-Mansoor — Candidate', email: 'layla@candidate.dev' },
            { role: 'recruiter' as const, label: 'Marcus Vance — Recruiter', email: 'marcus@veridiancloud.io' },
            { role: 'freelancer' as const, label: 'Tariq Haddad — Freelancer', email: 'tariq@haddadstudio.dev' },
            { role: 'client' as const, label: 'Daniel Park — Client', email: 'daniel@novapay.co' },
            { role: 'partner' as const, label: 'Nadia Al-Harbi — Partner (شركة مساهمة)', email: 'nadia@qimmah.vc' },
            { role: 'supporter' as const, label: 'Omar Al-Zahrani — Supporter (داعم للموقع)', email: 'omar@atlasfoundation.org' },
          ].map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => quickDemo(d.role)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:border-teal-400 hover:bg-teal-50/50"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">{d.label}</p>
                <p className="text-[11px] text-slate-500">{d.email}</p>
              </div>
              <span className="text-xs font-semibold text-teal-700">Enter →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
