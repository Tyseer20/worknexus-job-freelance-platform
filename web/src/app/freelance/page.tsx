'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileText, Laptop, Plus, Send, Star, X } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { FreelanceProject, FreelanceService } from '@/lib/types';

export default function FreelancePage() {
  const { user, apiFetch } = useAuth();
  const [tab, setTab] = useState<'services' | 'projects'>('services');
  const [services, setServices] = useState<FreelanceService[]>([]);
  const [projects, setProjects] = useState<FreelanceProject[]>([]);
  const [feedback, setFeedback] = useState('');

  const [showServiceModal, setShowServiceModal] = useState(false);
  const [srvForm, setSrvForm] = useState({
    title: '',
    category: 'Mobile Engineering',
    tagline: '',
    description: '',
    deliverables: 'Architecture spec,Production build,Test suite & handoff',
    price: '3200',
    deliveryDays: '12',
  });

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [prjForm, setPrjForm] = useState({
    title: '',
    category: 'Mobile Engineering',
    description: '',
    budgetMin: '3000',
    budgetMax: '5500',
    timelineDays: '14',
    skills: 'Flutter,TypeScript,REST APIs',
  });

  const [proposalProjectId, setProposalProjectId] = useState<string | null>(null);
  const [propForm, setPropForm] = useState({
    coverLetter: '',
    proposedPrice: '4200',
    deliveryDays: '14',
    deliverables: 'Milestone 1: Architecture & UI,Milestone 2: Final Integration & QA',
  });

  const loadData = useCallback(async () => {
    const [sRes, pRes] = await Promise.all([
      apiFetch('/freelance/services'),
      apiFetch('/freelance/projects'),
    ]);
    const [sData, pData] = await Promise.all([sRes.json(), pRes.json()]);
    setServices(sData.services || []);
    setProjects(pData.projects || []);
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const orderService = async (serviceId: string) => {
    if (!user) {
      setFeedback('Sign in or switch to Client persona in the header to order a service.');
      return;
    }
    const res = await apiFetch(`/freelance/services/${serviceId}/order`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Order failed');
      return;
    }
    setFeedback(`Contract ${data.contractId} created! Track milestones in Workspace.`);
    loadData();
  };

  const createService = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/freelance/services', {
      method: 'POST',
      body: JSON.stringify({
        ...srvForm,
        price: Number(srvForm.price),
        deliveryDays: Number(srvForm.deliveryDays),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not publish service');
      return;
    }
    setShowServiceModal(false);
    setFeedback('Fixed-scope freelance service published!');
    loadData();
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/freelance/projects', {
      method: 'POST',
      body: JSON.stringify({
        ...prjForm,
        budgetMin: Number(prjForm.budgetMin),
        budgetMax: Number(prjForm.budgetMax),
        timelineDays: Number(prjForm.timelineDays),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not post brief');
      return;
    }
    setShowProjectModal(false);
    setTab('projects');
    setFeedback('Custom client brief published!');
    loadData();
  };

  const submitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposalProjectId) return;
    const res = await apiFetch(`/freelance/projects/${proposalProjectId}/proposals`, {
      method: 'POST',
      body: JSON.stringify({
        ...propForm,
        proposedPrice: Number(propForm.proposedPrice),
        deliveryDays: Number(propForm.deliveryDays),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not submit proposal');
      return;
    }
    setProposalProjectId(null);
    setFeedback('Proposal submitted to client!');
    loadData();
  };

  const hireProposal = async (projectId: string, proposalId: string) => {
    if (!user) {
      setFeedback('Sign in or activate Client persona to hire a freelancer.');
      return;
    }
    const res = await apiFetch(`/freelance/projects/${projectId}/hire`, {
      method: 'POST',
      body: JSON.stringify({ proposalId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Hire failed');
      return;
    }
    setFeedback(`Freelancer hired! Contract ${data.contractId} is now active in Workspace.`);
    loadData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Freelance & Contract Marketplace</h1>
          <p className="mt-1 text-sm text-slate-600">
            Book fixed-scope contractor packages or post custom project briefs and compare proposals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (!user) return setFeedback('Activate Freelancer persona or sign in to publish a service.');
              setShowServiceModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-teal-700" />
            Offer Freelance Service
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) return setFeedback('Activate Client persona or sign in to post a custom brief.');
              setShowProjectModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <FileText className="h-4 w-4" />
            Post Custom Brief
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('services')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'services' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Laptop className="h-4 w-4" />
          Fixed-Scope Services ({services.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('projects')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'projects' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="h-4 w-4" />
          Custom Client Briefs ({projects.length})
        </button>
      </div>

      {tab === 'services' ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((srv) => (
            <div key={srv.id} className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div>
                <img src={srv.coverImage} alt={srv.title} className="h-44 w-full object-cover" />
                <div className="p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-teal-700">{srv.category}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> {srv.rating} ({srv.completedCount})
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">{srv.title}</h2>
                  <p className="mt-1.5 text-sm text-slate-600">{srv.description}</p>
                  <ul className="mt-4 space-y-1.5">
                    {srv.deliverables.map((d, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{srv.freelancer.name}</p>
                    <p className="text-[11px] text-slate-500">{srv.deliveryDays} days delivery</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => orderService(srv.id)}
                    className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Order · ${srv.price.toLocaleString()}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {projects.map((prj) => (
            <div key={prj.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                      {prj.category}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                      {prj.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">{prj.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{prj.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>Posted by {prj.clientName}{prj.clientCompany ? ` · ${prj.clientCompany}` : ''}</span>
                    <span className="font-bold text-slate-900">
                      Budget: ${prj.budgetMin.toLocaleString()} – ${prj.budgetMax.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {prj.timelineDays} days
                    </span>
                  </div>
                </div>
                {prj.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) return setFeedback('Activate Freelancer persona or sign in to submit a proposal.');
                      setProposalProjectId(prj.id);
                    }}
                    className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Submit Proposal
                  </button>
                )}
              </div>

              {/* Proposals comparison */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Proposals ({prj.proposals.length})
                </h3>
                {prj.proposals.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No proposals submitted yet.</p>
                ) : (
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {prj.proposals.map((prop) => (
                      <div key={prop.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{prop.freelancerName}</p>
                            <p className="text-xs text-slate-500">{prop.freelancerTitle}</p>
                          </div>
                          <span className="text-sm font-extrabold text-teal-800">
                            ${prop.proposedPrice.toLocaleString()} · {prop.deliveryDays}d
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-700">{prop.coverLetter}</p>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700 border border-slate-200">
                            {prop.status}
                          </span>
                          {prj.status === 'open' && prop.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => hireProposal(prj.id, prop.id)}
                              className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                            >
                              Hire & Start Contract
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offer Service Modal */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Publish Fixed-Scope Service</h2>
              <button type="button" onClick={() => setShowServiceModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={createService} className="mt-4 space-y-3">
              <input required placeholder="Service title" value={srvForm.title} onChange={(e) => setSrvForm({ ...srvForm, title: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input placeholder="Category" value={srvForm.category} onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input placeholder="Short tagline" value={srvForm.tagline} onChange={(e) => setSrvForm({ ...srvForm, tagline: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <textarea required rows={3} placeholder="Scope & description" value={srvForm.description} onChange={(e) => setSrvForm({ ...srvForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input placeholder="Deliverables (comma-separated)" value={srvForm.deliverables} onChange={(e) => setSrvForm({ ...srvForm, deliverables: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" required placeholder="Price USD" value={srvForm.price} onChange={(e) => setSrvForm({ ...srvForm, price: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <input type="number" required placeholder="Delivery days" value={srvForm.deliveryDays} onChange={(e) => setSrvForm({ ...srvForm, deliveryDays: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                Publish Service
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Post Brief Modal */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Post Custom Client Brief</h2>
              <button type="button" onClick={() => setShowProjectModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={createProject} className="mt-4 space-y-3">
              <input required placeholder="Project title" value={prjForm.title} onChange={(e) => setPrjForm({ ...prjForm, title: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input placeholder="Category" value={prjForm.category} onChange={(e) => setPrjForm({ ...prjForm, category: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <textarea required rows={3} placeholder="Requirements & success criteria" value={prjForm.description} onChange={(e) => setPrjForm({ ...prjForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" placeholder="Min $" value={prjForm.budgetMin} onChange={(e) => setPrjForm({ ...prjForm, budgetMin: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <input type="number" placeholder="Max $" value={prjForm.budgetMax} onChange={(e) => setPrjForm({ ...prjForm, budgetMax: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <input type="number" placeholder="Days" value={prjForm.timelineDays} onChange={(e) => setPrjForm({ ...prjForm, timelineDays: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <input placeholder="Skills (comma-separated)" value={prjForm.skills} onChange={(e) => setPrjForm({ ...prjForm, skills: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                Publish Brief
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Submit Proposal Modal */}
      {proposalProjectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Submit Proposal</h2>
              <button type="button" onClick={() => setProposalProjectId(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={submitProposal} className="mt-4 space-y-3">
              <textarea required rows={3} placeholder="Explain your implementation plan and relevant work..." value={propForm.coverLetter} onChange={(e) => setPropForm({ ...propForm, coverLetter: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" required placeholder="Bid USD" value={propForm.proposedPrice} onChange={(e) => setPropForm({ ...propForm, proposedPrice: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <input type="number" required placeholder="Delivery days" value={propForm.deliveryDays} onChange={(e) => setPropForm({ ...propForm, deliveryDays: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <input placeholder="Milestone deliverables (comma-separated)" value={propForm.deliverables} onChange={(e) => setPropForm({ ...propForm, deliverables: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
                <Send className="h-4 w-4" />
                Submit Proposal
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
