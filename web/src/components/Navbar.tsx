'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, Building2, ChevronDown, HeartHandshake, Laptop, LayoutDashboard, LogOut, Menu, UserCheck, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import type { UserRole } from '@/lib/types';

const ROLE_LABELS: Record<UserRole, { label: string; color: string }> = {
  candidate: { label: 'Job Seeker', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  recruiter: { label: 'Recruiter', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  freelancer: { label: 'Freelancer', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  client: { label: 'Client / Buyer', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  partner: { label: 'Partner · شركة مساهمة', color: 'bg-teal-50 text-teal-800 border-teal-200' },
  supporter: { label: 'Supporter · داعم للموقع', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const DEMO_ROLES: { role: UserRole; label: string }[] = [
  { role: 'candidate', label: 'Candidate (Layla)' },
  { role: 'recruiter', label: 'Recruiter (Veridian)' },
  { role: 'freelancer', label: 'Freelancer (Tariq)' },
  { role: 'client', label: 'Client (NovaPay)' },
  { role: 'partner', label: 'Partner · شركة مساهمة' },
  { role: 'supporter', label: 'Supporter · داعم للموقع' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, demoSwitch, logout } = useAuth();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '/jobs', label: 'Jobs', icon: Briefcase },
    { href: '/freelance', label: 'Freelance', icon: Laptop },
    { href: '/partners', label: 'Partners · شركة مساهمة', icon: Building2 },
    { href: '/sponsors', label: 'Supporters · داعم للموقع', icon: HeartHandshake },
    { href: '/dashboard', label: 'Workspace', icon: LayoutDashboard },
  ];

  const handleSwitch = async (role: UserRole) => {
    setRoleMenuOpen(false);
    await demoSwitch(role);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white shadow-sm">
              WN
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">WorkNexus</span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Hiring · Freelance · Partners
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <button
              onClick={() => setRoleMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              type="button"
            >
              <UserCheck className="h-3.5 w-3.5 text-teal-700" />
              <span>{user ? ROLE_LABELS[user.role].label : 'Demo Role Switch'}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>
            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Instant Demo Persona
                </div>
                {DEMO_ROLES.map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleSwitch(item.role)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                      user?.role === item.role
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{item.label}</span>
                    {user?.role === item.role && <span className="text-[10px] font-bold">Active</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                  {user.avatarInitials}
                </span>
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Icon className="h-4 w-4 text-teal-700" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {!user && (
              <Link
                href="/auth"
                onClick={() => setMobileOpen(false)}
                className="mt-2 rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-semibold text-white"
              >
                Sign In / Create Account
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
