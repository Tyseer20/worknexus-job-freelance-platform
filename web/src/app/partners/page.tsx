'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, Building2, CheckCircle2, Globe, Plus, Sparkles, Users } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { PartnerOrganization } from '@/lib/types';

export default function PartnersPage() {
  const { user, apiFetch } = useAuth();
  const [partners, setPartners] = useState<PartnerOrganization[]>([]);
  const [feedback, setFeedback] = useState('');
  const [initiativeInputs, setInitiativeInputs] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    companyName: '',
    tier: 'Strategic Partner',
    industry: 'FinTech & Cloud',
    headquarters: 'Riyadh / Remote',
    contributionSummary: '',
    initiativeTitle: '',
    openRolesCount: '5',
  });

  const loadPartners = useCallback(async () => {
    const res = await apiFetch('/partners');
    const data = await res.json();
    setPartners(data.partners || []);
  }, [apiFetch]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const registerPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setFeedback('Sign in or activate the Partner (شركة مساهمة) persona in the header first.');
      return;
    }
    const res = await apiFetch('/partners', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        openRolesCount: Number(form.openRolesCount),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not register partner organization.');
      return;
    }
    setForm({
      companyName: '',
      tier: 'Strategic Partner',
      industry: 'FinTech & Cloud',
      headquarters: 'Riyadh / Remote',
      contributionSummary: '',
      initiativeTitle: '',
      openRolesCount: '5',
    });
    setFeedback(data.message);
    loadPartners();
  };

  const addInitiative = async (partnerId: string) => {
    if (!user) return setFeedback('Sign in or activate a demo role to add an initiative.');
    const title = (initiativeInputs[partnerId] || '').trim();
    if (!title) return;
    const res = await apiFetch(`/partners/${partnerId}/initiatives`, {
      method: 'POST',
      body: JSON.stringify({ initiativeTitle: title }),
    });
    if (res.ok) {
      setInitiativeInputs((prev) => ({ ...prev, [partnerId]: '' }));
      setFeedback('Co-hosted hiring initiative added!');
      loadPartners();
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Banner */}
      <div className="overflow-hidden rounded-3xl border border-teal-200 bg-white shadow-xs">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-8 lg:col-span-7 lg:p-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
              <Building2 className="h-3.5 w-3.5" />
              Contributing Partner Portal · شركة مساهمة
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Co-host hiring initiatives & build verified talent cohorts.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Partner organizations (<span className="font-semibold text-slate-900">شركة مساهمة</span>) contribute
              sponsored engineering fellowships, open-source bounties, and priority hiring tracks across our global
              job & freelance network.
            </p>
          </div>
          <div className="h-full lg:col-span-5">
            <img src="/images/partner-summit.jpg" alt="Partner boardroom" className="h-64 w-full object-cover lg:h-full" />
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900">
          {feedback}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Partner Directory */}
        <div className="space-y-5 lg:col-span-7">
          <h2 className="text-xl font-bold text-slate-900">Verified Contributing Partners ({partners.length})</h2>
          {partners.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{p.companyName}</h3>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 border border-teal-200">
                      {p.arabicLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {p.industry} · {p.headquarters} · Contact: {p.contactName}
                  </p>
                </div>
                <div className="text-right">
                  <span className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                    {p.tier}
                  </span>
                  <p className="mt-1 text-xs font-semibold text-teal-700">{p.openRolesCount} Partner Roles</p>
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-700">{p.contributionSummary}</p>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Co-Hosted Initiatives</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {p.coHostedInitiatives.map((init, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900">
                      <Sparkles className="h-3 w-3" />
                      {init}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={initiativeInputs[p.id] || ''}
                    onChange={(e) => setInitiativeInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Add co-hosted hiring initiative..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => addInitiative(p.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Register Partner Form */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Join as a Partner Company (شركة مساهمة)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Contribute open positions, co-host engineering cohorts, and receive the verified Partner badge.
            </p>
            <form onSubmit={registerPartner} className="mt-4 space-y-3">
              <input
                required
                placeholder="Company / Organization Name"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.tier}
                  onChange={(e) => setForm({ ...form, tier: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Strategic Partner">Strategic Partner</option>
                  <option value="Hiring Cohort">Hiring Cohort</option>
                  <option value="Ecosystem Contributor">Ecosystem Contributor</option>
                </select>
                <input
                  type="number"
                  placeholder="Open Roles"
                  value={form.openRolesCount}
                  onChange={(e) => setForm({ ...form, openRolesCount: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Industry"
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Headquarters"
                  value={form.headquarters}
                  onChange={(e) => setForm({ ...form, headquarters: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <input
                placeholder="Initial Co-Hosted Initiative Title"
                value={form.initiativeTitle}
                onChange={(e) => setForm({ ...form, initiativeTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                placeholder="Describe your company's hiring or fellowship contribution..."
                value={form.contributionSummary}
                onChange={(e) => setForm({ ...form, contributionSummary: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Register Contributing Partner
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
