'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Lock, WifiOff } from 'lucide-react';

export function RiskBadge({ score }: { score: number }) {
  if (score >= 85) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-sync-crimsonBg text-sync-crimson border border-sync-crimsonBorder font-mono-tabular">
        {score} Critical
      </span>
    );
  }
  if (score >= 70) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-sync-amberBg text-sync-amber border border-sync-amberBorder font-mono-tabular">
        {score} High
      </span>
    );
  }
  if (score >= 50) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-ink-primary border border-hairline font-mono-tabular">
        {score} Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-sync-emeraldBg text-sync-emerald border border-sync-emeraldBorder font-mono-tabular">
      {score} Low
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles =
    priority === 'P1'
      ? 'bg-sync-crimsonBg text-sync-crimson border-sync-crimsonBorder'
      : priority === 'P2'
        ? 'bg-sync-amberBg text-sync-amber border-sync-amberBorder'
        : 'bg-slate-100 text-ink-secondary border-hairline';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border font-mono-tabular ${styles}`}>
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let style = 'bg-slate-100 text-ink-secondary border-hairline';
  if (normalized.includes('escalated') || normalized.includes('flagged') || normalized.includes('rejected') || normalized.includes('restricted') || normalized.includes('conflicted')) {
    style = 'bg-sync-crimsonBg text-sync-crimson border-sync-crimsonBorder';
  } else if (normalized.includes('pending') || normalized.includes('queued') || normalized.includes('offline') || normalized.includes('quarantined')) {
    style = 'bg-sync-amberBg text-sync-amber border-sync-amberBorder';
  } else if (normalized.includes('resolved') || normalized.includes('approved') || normalized.includes('synced') || normalized.includes('verified') || normalized.includes('cleared')) {
    style = 'bg-sync-emeraldBg text-sync-emerald border-sync-emeraldBorder';
  } else if (normalized.includes('review') || normalized.includes('triaged') || normalized.includes('submitted')) {
    style = 'bg-brand-tint text-brand border-brand-border';
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap ${style}`}>
      {status}
    </span>
  );
}

interface SyncIndicatorProps {
  isOffline: boolean;
  syncing: boolean;
  pendingCount: number;
  serverRevision: number;
  hasConflict?: boolean;
  isRestricted?: boolean;
}

export function SyncIndicator({
  isOffline,
  syncing,
  pendingCount,
  serverRevision,
  hasConflict = false,
  isRestricted = false,
}: SyncIndicatorProps) {
  if (isOffline) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sync-amberBg border border-sync-amberBorder text-sync-amber text-xs font-medium">
        <WifiOff className="w-3.5 h-3.5" />
        <span className="font-mono-tabular">
          Offline • {pendingCount} Queued
        </span>
      </div>
    );
  }

  if (isRestricted) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sync-crimsonBg border border-sync-crimsonBorder text-sync-crimson text-xs font-medium">
        <Lock className="w-3.5 h-3.5" />
        <span className="font-mono-tabular">Restricted • Rev {serverRevision}</span>
      </div>
    );
  }

  if (hasConflict) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sync-amberBg border border-sync-amberBorder text-sync-amber text-xs font-medium">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span className="font-mono-tabular">Conflict Pending • Rev {serverRevision}</span>
      </div>
    );
  }

  if (syncing || pendingCount > 0) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-tint border border-brand-border text-brand text-xs font-medium">
        <Clock className="w-3.5 h-3.5 animate-spin" />
        <span className="font-mono-tabular">Syncing • Rev {serverRevision}</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sync-emeraldBg border border-sync-emeraldBorder text-sync-emerald text-xs font-medium">
      <CheckCircle2 className="w-3.5 h-3.5" />
      <span className="font-mono-tabular">Online • Synced (Rev {serverRevision})</span>
    </div>
  );
}
