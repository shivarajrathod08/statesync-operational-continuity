'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  History,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { ReconstructionResponse } from '@/types/statesync';

interface RecoveryBriefingProps {
  briefing: ReconstructionResponse;
  onResume: () => void;
  onViewHistory: () => void;
  onReviewConflicts: () => void;
}

export function RecoveryBriefing({
  briefing,
  onResume,
  onViewHistory,
  onReviewConflicts,
}: RecoveryBriefingProps) {
  const pendingConflicts = briefing.state.conflicts.filter(
    (c) => c.status === 'PENDING_REVIEW'
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-handoff-title"
      className="fixed inset-0 z-50 bg-navy-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-surface border border-hairline rounded-lg shadow-overlay overflow-hidden my-auto">
        {/* Top Metadata Bar */}
        <div className="px-6 py-3.5 bg-mutedSurface border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sync-emeraldBg border border-sync-emeraldBorder text-sync-emerald text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Cross-Device State Reconstructed • {briefing.deviceId}</span>
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-surface border border-hairline text-ink-secondary font-mono-tabular text-xs font-medium">
              Rev {briefing.fromRevision} → Rev {briefing.toRevision}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-tint border border-brand-border text-brand text-[11px] font-semibold tracking-wide">
            <Sparkles className="w-3 h-3" />
            REMEMBER • RECONSTRUCT • RECONCILE • RESUME
          </span>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div>
            <h2
              id="smart-handoff-title"
              className="text-xl font-bold text-ink-primary tracking-tight"
            >
              {briefing.heading}
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              {briefing.subheading}
            </p>
          </div>

          {/* Two-column Briefing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Section A */}
            <div className="bg-mutedSurface/60 border border-hairline rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-hairline">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  Section A — Restored Workspace
                </span>
                <span className="text-[11px] font-mono-tabular font-semibold text-sync-emerald">
                  {briefing.restoredItems.length}/{briefing.restoredItems.length} Restored
                </span>
              </div>
              <ul className="space-y-2 text-xs">
                {briefing.restoredItems.map((item) => (
                  <li key={item.label} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sync-emerald shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-ink-secondary">{item.label}: </span>
                      <strong className="text-ink-primary font-semibold font-mono-tabular">
                        {item.value}
                      </strong>
                      {item.detail && (
                        <div className="text-[11px] text-ink-secondary truncate">
                          {item.detail}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Section B */}
            <div className="bg-mutedSurface/60 border border-hairline rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-hairline">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  Section B — Changes Since Last Session
                </span>
                {pendingConflicts.length > 0 ? (
                  <span className="text-[11px] font-mono-tabular font-semibold text-sync-crimson">
                    {pendingConflicts.length} Conflict
                  </span>
                ) : (
                  <span className="text-[11px] font-mono-tabular font-semibold text-brand">
                    {briefing.changesSinceLastSession.length} Update(s)
                  </span>
                )}
              </div>

              <ul className="space-y-2.5 text-xs">
                {briefing.changesSinceLastSession.map((chg) => {
                  const isConflict = chg.category === 'CONFLICT';
                  const isRestricted = chg.category === 'RESTRICTED';
                  const isMerged = chg.category === 'MERGED';

                  return (
                    <li
                      key={chg.id}
                      className={`p-2.5 rounded-md border flex items-start justify-between gap-2 ${
                        isConflict
                          ? 'bg-sync-amberBg/70 border-sync-amberBorder'
                          : isRestricted
                            ? 'bg-sync-crimsonBg/70 border-sync-crimsonBorder'
                            : 'bg-surface border-hairline'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        {isConflict ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-sync-amber shrink-0 mt-0.5" />
                        ) : isRestricted ? (
                          <Lock className="w-3.5 h-3.5 text-sync-crimson shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-sync-emerald shrink-0 mt-0.5" />
                        )}
                        <span className="font-medium text-ink-primary leading-snug">
                          {chg.title}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-medium shrink-0 border ${
                          isConflict
                            ? 'bg-sync-amberBg text-sync-amber border-sync-amberBorder'
                            : isRestricted
                              ? 'bg-sync-crimsonBg text-sync-crimson border-sync-crimsonBorder'
                              : isMerged
                                ? 'bg-sync-emeraldBg text-sync-emerald border-sync-emeraldBorder'
                                : 'bg-brand-tint text-brand border-brand-border'
                        }`}
                      >
                        {chg.badgeText}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Section C */}
          <div className="bg-brand-tint/60 border border-brand-border rounded-md px-4 py-3 flex items-center gap-3 text-xs">
            <span className="font-semibold text-brand shrink-0">
              Recommended Next Step:
            </span>
            <span className="text-ink-primary">{briefing.recommendedNextStep}</span>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-semibold shadow-card transition-colors"
              >
                <span>Resume Investigation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onViewHistory}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-hairline bg-surface hover:bg-mutedSurface text-ink-primary text-xs font-medium transition-colors"
              >
                <History className="w-3.5 h-3.5 text-ink-secondary" />
                <span>View Change History</span>
              </button>
            </div>

            {pendingConflicts.length > 0 && (
              <button
                type="button"
                onClick={onReviewConflicts}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-sync-amberBorder bg-sync-amberBg hover:bg-amber-100 text-sync-amber text-xs font-semibold transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Review {pendingConflicts.length} Conflict</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
