'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  FolderKanban,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import type { DeviceId } from '@/types/statesync';

interface AppSidebarProps {
  deviceId?: DeviceId;
  actorName?: string;
  actorRole?: string;
}

export function AppSidebar({
  deviceId = 'device-A',
  actorName = 'Aarav Mehta',
  actorRole = 'Senior Fraud Analyst',
}: AppSidebarProps) {
  const pathname = usePathname();
  const deviceSuffix = `?device=${deviceId}`;

  const navItems = [
    {
      label: 'Overview',
      href: `/${deviceSuffix}`,
      match: (p: string) => p === '/',
      icon: LayoutDashboard,
    },
    {
      label: 'Investigations',
      href: `/workspace/fraud-case-4821${deviceSuffix}`,
      match: (p: string) => p.startsWith('/workspace/'),
      icon: ShieldAlert,
    },
    {
      label: 'My Workspaces',
      href: `/workspaces${deviceSuffix}`,
      match: (p: string) => p === '/workspaces',
      icon: FolderKanban,
    },
    {
      label: 'Activity History',
      href: `/activity${deviceSuffix}`,
      match: (p: string) => p === '/activity',
      icon: Activity,
    },
    {
      label: 'Settings',
      href: `/settings${deviceSuffix}`,
      match: (p: string) => p === '/settings',
      icon: Settings,
    },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-60 bg-navy-900 border-r border-slate-800 z-30 hidden md:flex flex-col justify-between py-4 px-3">
      <div>
        {/* Brand Header */}
        <Link
          href={`/${deviceSuffix}`}
          className="flex items-center gap-3 px-2.5 pb-4 mb-3 border-b border-slate-800/90 group"
        >
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center shrink-0 shadow-sm">
            <svg
              aria-label="StateSync logo"
              className="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
              viewBox="0 0 24 24"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-bold tracking-tight text-white leading-tight">
              StateSync
            </div>
            <div className="text-[11px] font-medium text-slate-400 truncate">
              Operational Continuity
            </div>
          </div>
        </Link>

        {/* Nav Links */}
        <nav aria-label="Main Navigation" className="space-y-1">
          {navItems.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 py-2 text-[13px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-navy-800 text-white font-semibold border-l-2 border-brand pl-3 rounded-r-md'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-navy-800/60 pl-3.5 rounded-md'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-brand' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Continuity Manifesto Pill */}
        <div className="mt-6 mx-1.5 p-2.5 rounded-md bg-navy-800/70 border border-slate-800">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Continuity Cycle
          </div>
          <div className="mt-1 text-[11px] font-mono-tabular text-slate-200 leading-relaxed">
            REMEMBER → RECONSTRUCT
            <br />
            RECONCILE → RESUME
          </div>
        </div>
      </div>

      {/* Analyst Profile */}
      <div className="pt-3 border-t border-slate-800">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-md bg-navy-800/40">
          <div className="w-7 h-7 rounded-full bg-brand/20 border border-brand/40 text-blue-300 flex items-center justify-center text-xs font-bold shrink-0">
            AM
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-100 truncate">
              {actorName}
            </div>
            <div className="text-[11px] text-slate-400 truncate flex items-center gap-1">
              <UserCheck className="w-3 h-3 text-sync-emerald shrink-0" />
              <span className="truncate">{actorRole}</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
