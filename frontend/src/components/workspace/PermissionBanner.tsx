'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { PermissionStatus } from '@/types/statesync';

interface PermissionBannerProps {
  permissionStatus: PermissionStatus;
  quarantinedCount: number;
  onRefreshPermissions: () => Promise<void>;
}

export function PermissionBanner({
  permissionStatus,
  quarantinedCount,
  onRefreshPermissions,
}: PermissionBannerProps) {
  const [refreshing, setRefreshing] = useState(false);

  if (permissionStatus.canApproveEscalation) return null;

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefreshPermissions();
    setRefreshing(false);
  };

  return (
    <section
      aria-label="Restricted Access Notice"
      className="bg-sync-crimsonBg/60 border border-sync-crimsonBorder border-l-4 border-l-sync-crimson rounded-lg p-4 shadow-card space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-md bg-sync-crimsonBg border border-sync-crimsonBorder flex items-center justify-center text-sync-crimson shrink-0 mt-0.5">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink-primary">
              Your access permissions have changed.
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Your workspace has been recovered, but your approval permission is no longer available.
              {permissionStatus.revokedReason
                ? ` (${permissionStatus.revokedReason})`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={handleRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface border border-hairline hover:bg-mutedSurface text-xs font-semibold text-ink-primary transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-brand ${refreshing ? 'animate-spin' : ''}`}
          />
          <span>Refresh Permissions</span>
        </button>
      </div>

      {/* 5-item state continuity checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1">
        <div className="bg-surface border border-hairline rounded px-2.5 py-2 flex items-center gap-2 text-[11px]">
          <CheckCircle2 className="w-3.5 h-3.5 text-sync-emerald shrink-0" />
          <span className="text-ink-secondary">
            Investigation notes: <strong className="text-ink-primary">Preserved</strong>
          </span>
        </div>
        <div className="bg-surface border border-hairline rounded px-2.5 py-2 flex items-center gap-2 text-[11px]">
          <CheckCircle2 className="w-3.5 h-3.5 text-sync-emerald shrink-0" />
          <span className="text-ink-secondary">
            Selected evidence: <strong className="text-ink-primary">Restored</strong>
          </span>
        </div>
        <div className="bg-surface border border-hairline rounded px-2.5 py-2 flex items-center gap-2 text-[11px]">
          <CheckCircle2 className="w-3.5 h-3.5 text-sync-emerald shrink-0" />
          <span className="text-ink-secondary">
            Workflow context: <strong className="text-ink-primary">Reconstructed</strong>
          </span>
        </div>
        <div className="bg-surface border border-sync-crimsonBorder rounded px-2.5 py-2 flex items-center gap-2 text-[11px]">
          <Lock className="w-3.5 h-3.5 text-sync-crimson shrink-0" />
          <span className="text-ink-secondary">
            Approval action: <strong className="text-sync-crimson">Blocked</strong>
          </span>
        </div>
        <div className="bg-surface border border-sync-amberBorder rounded px-2.5 py-2 flex items-center gap-2 text-[11px]">
          <AlertTriangle className="w-3.5 h-3.5 text-sync-amber shrink-0" />
          <span className="text-ink-secondary">
            Sensitive cmds:{' '}
            <strong className="text-sync-amber">
              Quarantined ({quarantinedCount})
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
