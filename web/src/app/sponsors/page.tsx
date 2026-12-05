'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { SupporterItem } from '@/lib/types';

const TIERS = [
  { name: 'Community Backer', amount: 150, perk: 'Recognition badge (داعم للموقع) & supporter wall listing' },
  { name: 'Silver Patron', amount: 500, perk: 'Featured patron spotlight + quarterly ecosystem report' },
  { name: 'Gold Patron', amount: 1500, perk: 'Co-branded engineering fellowship & priority recognition' },
  { name: 'Founding Sponsor', amount: 5000, perk: 'Top-tier Founding Sponsor placement & advisory seat' },
];

export default function SponsorsPage() {
  const { user, apiFetch } = useAuth();
  const [supporters, setSupporters] = useState<SupporterItem[]>([]);
  const [totalPledged, setTotalPledged] = useState(0);
  const [selectedTier, setSelectedTier] = useState(TIERS[1]);
  const [supporterName, setSupporterName] = useState('');
  const [organization, setOrganization] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSponsors = useCallback(async () => {
    const res = await apiFetch('/sponsors');
    const data = await res.json();
    setSupporters(data.supporters || []);
    setTotalPledged(data.totalPledged || 0);
  }, [apiFetch]);

  useEffect(() => {
    loadSponsors();
  }, [loadSponsors]);

  useEffect(() => {
    if (user && !supporterName) {
      setSupporterName(user.name);
      setOrganization(user.companyName || '');
    }
  }, [user, supporterName]);

  const handlePledge = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/sponsors', {
      method: 'POST',
      body: JSON.stringify({
        supporterName: supporterName || user?.name,
        organization,
        tier: selectedTier.name,
        amount: selectedTier.amount,
        message,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not record pledge.');
      return;
    }
    setMessage('');
    setFeedback(data.message);
    loadSponsors();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-amber-50/40 p-8 sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-bold text-rose-700">
              <HeartHandshake className="h-4 w-4" />
              Platform Supporters & Sponsors · داعم للموقع
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Fuel transparent hiring & open opportunity for independent builders.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every contribution from a <span className="font-semibold text-slate-900">داعم للموقع</span> keeps core job
              discovery free for candidates, funds mentorship cohorts, and supports community engineering grants.
            </p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Community Backing Total</p>
            <p className="mt-1 text-4xl font-extrabold text-rose-700">${totalPledged.toLocaleString()}</p>
            <p className="mt-1 text-xs font-medium text-slate-600">{supporters.length} verified supporters</p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
          {feedback}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Sponsorship Flow */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Become a Supporter (داعم للموقع)</h2>
            <p className="mt-1 text-xs text-slate-500">Select a sponsorship tier and publish your recognition card.</p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {TIERS.map((tier) => (
                <button
                  key={tier.name}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`rounded-xl border p-3 text-left transition ${
                    selectedTier.name === tier.name
                      ? 'border-rose-500 bg-rose-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">{tier.name}</p>
                  <p className="mt-1 text-lg font-extrabold text-rose-700">${tier.amount.toLocaleString()}</p>
                </button>
              ))}
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{selectedTier.perk}</p>

            <form onSubmit={handlePledge} className="mt-4 space-y-3">
              <input
                required
                placeholder="Your Full Name"
                value={supporterName}
                onChange={(e) => setSupporterName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Organization / Collective (optional)"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                placeholder="Public message of support for the community..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-rose-700 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
              >
                Pledge ${selectedTier.amount.toLocaleString()} · داعم للموقع
              </button>
            </form>
          </div>
        </div>

        {/* Supporter Wall */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-xl font-bold text-slate-900">Supporter Recognition Wall</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {supporters.map((s) => (
              <div key={s.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 border border-rose-200">
                      <Award className="h-3 w-3" /> {s.tier}
                    </span>
                    <span className="text-xs font-bold text-slate-500">{s.arabicLabel}</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{s.supporterName}</h3>
                  {s.organization && <p className="text-xs font-medium text-slate-500">{s.organization}</p>}
                  <p className="mt-2 text-sm text-slate-600">“{s.message}”</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Patron
                  </span>
                  <span className="font-extrabold text-slate-900">${s.amount.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
