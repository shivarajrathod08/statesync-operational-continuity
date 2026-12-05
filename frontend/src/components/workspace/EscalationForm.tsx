'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { formatInr } from '@/lib/format';
import type {
  EscalationDraft,
  EvidenceItem,
  PermissionStatus,
  QuarantinedCommand,
} from '@/types/statesync';

interface EscalationFormProps {
  draft: EscalationDraft;
  evidenceItems: EvidenceItem[];
  selectedEvidenceIds: string[];
  netExposureInr: number;
  permissionStatus: PermissionStatus | null;
  quarantinedCommands: QuarantinedCommand[];
  isOffline: boolean;
  onChangeDraft: (partial: Partial<EscalationDraft>) => Promise<void>;
  onSubmit: () => Promise<{ ok: boolean; message: string }>;
  onApprove: () => Promise<{ ok: boolean; message: string }>;
}

const STATUS_STEPS: { key: EscalationDraft['status']; label: string }[] = [
  { key: 'DRAFT_LOCAL', label: 'Draft saved locally' },
  { key: 'PENDING_SUBMISSION', label: 'Pending submission' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export function EscalationForm({
  draft,
  evidenceItems,
  selectedEvidenceIds,
  netExposureInr,
  permissionStatus,
  quarantinedCommands,
  isOffline,
  onChangeDraft,
  onSubmit,
  onApprove,
}: EscalationFormProps) {
  const [feedback, setFeedback] = useState<{
    tone: 'emerald' | 'amber' | 'crimson';
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canApprove = permissionStatus?.canApproveEscalation ?? true;
  const effectiveStatus: EscalationDraft['status'] =
    quarantinedCommands.length > 0 && draft.status !== 'APPROVED'
      ? 'REJECTED'
      : draft.status;

  const handleSubmit = async () => {
    setSubmitting(true);
    const res = await onSubmit();
    setFeedback({
      tone: res.ok ? 'emerald' : 'amber',
      text: res.message,
    });
    setSubmitting(false);
  };

  const handleApprove = async () => {
    setSubmitting(true);
    const res = await onApprove();
    setFeedback({
      tone: res.ok ? 'emerald' : 'crimson',
      text: res.message,
    });
    setSubmitting(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Completion & Status Legend Strip */}
      <div className="bg-surface border border-hairline rounded-lg p-4 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[240px]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-ink-primary">
              Escalation Readiness Progress
            </span>
            <span className="font-mono-tabular font-semibold text-brand">
              {draft.completionPercentage}% complete
            </span>
          </div>
          <div className="h-2 bg-mutedSurface rounded-full overflow-hidden border border-hairline">
            <div
              className="h-full bg-brand transition-all duration-300"
              style={{ width: `${draft.completionPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_STEPS.map((st) => {
            const active = effectiveStatus === st.key;
            let activeStyle = 'bg-brand-tint text-brand border-brand-border font-semibold';
            if (active && (st.key === 'DRAFT_LOCAL' || st.key === 'PENDING_SUBMISSION')) {
              activeStyle = 'bg-sync-amberBg text-sync-amber border-sync-amberBorder font-semibold';
            } else if (active && st.key === 'APPROVED') {
              activeStyle = 'bg-sync-emeraldBg text-sync-emerald border-sync-emeraldBorder font-semibold';
            } else if (active && st.key === 'REJECTED') {
              activeStyle = 'bg-sync-crimsonBg text-sync-crimson border-sync-crimsonBorder font-semibold';
            }

            return (
              <span
                key={st.key}
                className={`px-2 py-0.5 rounded text-[11px] border ${
                  active
                    ? activeStyle
                    : 'bg-mutedSurface text-ink-secondary border-hairline opacity-65'
                }`}
              >
                {st.label}
              </span>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-md border text-xs flex items-center gap-2 ${
            feedback.tone === 'crimson'
              ? 'bg-sync-crimsonBg border-sync-crimsonBorder text-sync-crimson'
              : feedback.tone === 'amber'
                ? 'bg-sync-amberBg border-sync-amberBorder text-sync-amber'
                : 'bg-sync-emeraldBg border-sync-emeraldBorder text-sync-emerald'
          }`}
        >
          {feedback.tone === 'crimson' ? (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{feedback.text}</span>
        </div>
      )}

      {/* Main 12-col Form + Permission Panel */}
      <div className="grid grid-cols-12 gap-4 items-start">
        <div className="col-span-12 lg:col-span-8 bg-surface border border-hairline rounded-lg shadow-card p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                1. Escalation Reason
              </label>
              <select
                value={draft.reason}
                onChange={(e) => void onChangeDraft({ reason: e.target.value })}
                className="w-full h-9 px-3 text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
              >
                <option value="Coordinated Mule Layering & Rapid Pass-Through">
                  Coordinated Mule Layering &amp; Rapid Pass-Through
                </option>
                <option value="Velocity Anomaly & Account Takeover">
                  Velocity Anomaly &amp; Account Takeover
                </option>
                <option value="Round-Trip Shell Settlement">
                  Round-Trip Shell Settlement
                </option>
                <option value="Sanctions / High-Risk Beneficiary Match">
                  Sanctions / High-Risk Beneficiary Match
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                Severity Classification
              </label>
              <select
                value={draft.severity}
                onChange={(e) => void onChangeDraft({ severity: e.target.value })}
                className="w-full h-9 px-3 text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
              >
                <option value="P1 - Critical Immediate Freeze">
                  P1 - Critical Immediate Freeze
                </option>
                <option value="P2 - High Priority Compliance Review">
                  P2 - High Priority Compliance Review
                </option>
                <option value="P3 - Standard Enhanced Monitoring">
                  P3 - Standard Enhanced Monitoring
                </option>
              </select>
            </div>
          </div>

          {/* Step 2: Supporting Evidence */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-ink-primary">
                2. Supporting Evidence Linked from Scratchpad
              </label>
              <span className="text-[11px] font-mono-tabular text-ink-secondary">
                Net Exposure: <strong className="text-ink-primary">{formatInr(netExposureInr)}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2 p-3 rounded-md bg-mutedSurface border border-hairline">
              {selectedEvidenceIds.length === 0 ? (
                <span className="text-xs text-ink-secondary">
                  No evidence selected yet. Link items in Deep Dive or Evidence Scratchpad.
                </span>
              ) : (
                selectedEvidenceIds.map((id) => {
                  const item = evidenceItems.find((e) => e.id === id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface border border-brand-border text-xs font-medium text-ink-primary"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-sync-emerald" />
                      <span className="font-mono-tabular text-brand">{id}</span>
                      {item && <span>• {item.title}</span>}
                    </span>
                  );
                })
              )}
            </div>
          </div>

          {/* Step 3: Investigation Summary */}
          <div>
            <label className="block text-xs font-semibold text-ink-primary mb-1.5">
              3. Investigation Summary
            </label>
            <textarea
              rows={4}
              value={draft.summary}
              onChange={(e) => void onChangeDraft({ summary: e.target.value })}
              className="w-full p-3 text-xs leading-relaxed bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>

          {/* Step 4: Recommended Action & Approval Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                4. Recommended Action
              </label>
              <select
                value={draft.recommendedAction}
                onChange={(e) =>
                  void onChangeDraft({ recommendedAction: e.target.value })
                }
                className="w-full h-9 px-3 text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
              >
                <option value="Temporary Debit Freeze + FIU STR Filing">
                  Temporary Debit Freeze + FIU STR Filing
                </option>
                <option value="Permanent Account Lien + Law Enforcement Referral">
                  Permanent Account Lien + Law Enforcement Referral
                </option>
                <option value="Customer Step-Up KYC Verification Hold">
                  Customer Step-Up KYC Verification Hold
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                Compliance Reference ID
              </label>
              <input
                type="text"
                value={draft.complianceReference}
                onChange={(e) =>
                  void onChangeDraft({ complianceReference: e.target.value })
                }
                className="w-full h-9 px-3 font-mono-tabular text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
          </div>
        </div>

        {/* Right 4 cols: Permission-Aware Approval Panel */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-surface border border-hairline rounded-lg shadow-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                Approval Authority Check
              </h3>
              {canApprove ? (
                <ShieldCheck className="w-4 h-4 text-sync-emerald" />
              ) : (
                <Lock className="w-4 h-4 text-sync-crimson" />
              )}
            </div>

            <div className="p-3 rounded-md bg-mutedSurface border border-hairline text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">Active Actor</span>
                <span className="font-semibold text-ink-primary">
                  {permissionStatus?.actor ?? 'Aarav Mehta'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">Policy Role</span>
                <span className="font-mono-tabular text-[11px] font-medium text-ink-primary">
                  {permissionStatus?.role ?? 'ROLE_SENIOR_APPROVER_L3'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">Approval Permission</span>
                <span
                  className={`font-semibold ${
                    canApprove ? 'text-sync-emerald' : 'text-sync-crimson'
                  }`}
                >
                  {canApprove ? 'Authorized' : 'Revoked / Blocked'}
                </span>
              </div>
            </div>

            {!canApprove && (
              <div className="p-3 rounded-md bg-sync-crimsonBg border border-sync-crimsonBorder text-[11px] text-sync-crimson flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Approval action unavailable</div>
                  <div className="mt-0.5">
                    {permissionStatus?.revokedReason ??
                      'Your approval permission is no longer available.'}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="w-full h-9 px-3 rounded-md border border-hairline bg-surface hover:bg-mutedSurface text-ink-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-brand" />
                <span>
                  {isOffline ? 'Queue Submission (Offline)' : 'Submit Escalation for Review'}
                </span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleApprove}
                className={`w-full h-9 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  canApprove
                    ? 'bg-brand hover:bg-brand-hover text-white'
                    : 'bg-sync-crimsonBg text-sync-crimson border border-sync-crimsonBorder hover:bg-red-100'
                }`}
              >
                {canApprove ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Approve &amp; Execute Freeze</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Attempt Approval (Will Quarantine)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quarantined Commands */}
          {quarantinedCommands.length > 0 && (
            <div className="bg-surface border border-sync-amberBorder rounded-lg shadow-card p-4 space-y-2">
              <h4 className="text-xs font-semibold text-sync-amber flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Quarantined Sensitive Commands</span>
              </h4>
              {quarantinedCommands.map((qc) => (
                <div
                  key={qc.id}
                  className="p-2.5 rounded bg-sync-amberBg/60 border border-sync-amberBorder text-[11px]"
                >
                  <div className="font-mono-tabular font-semibold text-ink-primary">
                    {qc.id} ({qc.commandType})
                  </div>
                  <div className="text-ink-secondary mt-0.5">{qc.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
