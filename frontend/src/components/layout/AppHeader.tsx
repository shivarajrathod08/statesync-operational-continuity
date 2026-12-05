'use client';

import React from 'react';
import { Bell, Search } from 'lucide-react';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';
import { RiskBadge, StatusBadge, SyncIndicator } from '../ui/Badges';
import { formatTimeIst } from '@/lib/format';
import type { DeviceId } from '@/types/statesync';

interface AppHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  caseStatus?: string;
  riskScore?: number;
  isOffline?: boolean;
  syncing?: boolean;
  pendingCount?: number;
  serverRevision?: number;
  lastSavedAt?: string | null;
  hasConflict?: boolean;
  isRestricted?: boolean;
  deviceId?: DeviceId;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  actorName?: string;
}

export function AppHeader({
  breadcrumbs,
  caseStatus,
  riskScore,
  isOffline = false,
  syncing = false,
  pendingCount = 0,
  serverRevision = 1,
  lastSavedAt,
  hasConflict = false,
  isRestricted = false,
  deviceId = 'device-A',
  searchQuery,
  onSearchChange,
  actorName = 'Aarav Mehta',
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 h-14 bg-surface border-b border-hairline px-4 md:px-6 flex items-center justify-between gap-4 z-20 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <Breadcrumbs items={breadcrumbs} />
        {caseStatus && <StatusBadge status={caseStatus} />}
        {typeof riskScore === 'number' && <RiskBadge score={riskScore} />}
        {onSearchChange && (
          <div className="relative hidden lg:block w-72 ml-3">
            <Search className="w-3.5 h-3.5 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Case ID, customer, or TXN..."
              aria-label="Global search"
              className="w-full h-8 pl-8 pr-3 text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded bg-mutedSurface border border-hairline text-[11px] font-mono-tabular text-ink-secondary">
          {deviceId}
        </span>

        <SyncIndicator
          isOffline={isOffline}
          syncing={syncing}
          pendingCount={pendingCount}
          serverRevision={serverRevision}
          hasConflict={hasConflict}
          isRestricted={isRestricted}
        />

        {lastSavedAt && (
          <span className="hidden lg:inline text-[11px] font-mono-tabular text-ink-secondary">
            Saved {formatTimeIst(lastSavedAt)}
          </span>
        )}

        <button
          type="button"
          aria-label="Notifications"
          className="relative p-1.5 rounded-md text-ink-secondary hover:bg-mutedSurface hover:text-ink-primary transition-colors"
        >
          <Bell className="w-4 h-4" />
          {(hasConflict || isRestricted) && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-sync-crimson" />
          )}
        </button>

        <div className="flex items-center gap-2 pl-2 border-l border-hairline">
          <div className="w-7 h-7 rounded-full bg-brand-tint border border-brand-border text-brand flex items-center justify-center text-xs font-bold">
            AM
          </div>
          <span className="hidden sm:inline text-xs font-medium text-ink-primary">
            {actorName}
          </span>
        </div>
      </div>
    </header>
  );
}
