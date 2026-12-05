'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, History, Server, Smartphone, X } from 'lucide-react';
import { formatTimeIst } from '@/lib/format';
import type { AuditEvent, FieldConflict } from '@/types/statesync';

interface ConflictResolutionDialogProps {
  conflict: FieldConflict;
  auditEvents: AuditEvent[];
  onClose: () => void;
  onResolve: (
    conflictId: string,
    strategy: 'KEEP_SERVER' | 'USE_LOCAL' | 'SELECT_ALTERNATIVE',
    chosenValue: string
  ) => Promise<void>;
}

const AUTHORIZED_ANALYSTS = [
  'Analyst 17',
  'Analyst 22',
  'Analyst 31',
  'Analyst 09 — Lead Investigator',
];

export function ConflictResolutionDialog({
  conflict,
  auditEvents,
  onClose,
  onResolve,
}: ConflictResolutionDialogProps) {
  const [strategy, setStrategy] = useState<
    'KEEP_SERVER' | 'USE_LOCAL' | 'SELECT_ALTERNATIVE'
  >('KEEP_SERVER');
  const [alternativeValue, setAlternativeValue] = useState<string>(
    conflict.serverValue
  );
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const handleConfirm = async () => {
    setSaving(true);
    const chosen =
      strategy === 'KEEP_SERVER'
        ? conflict.serverValue
        : strategy === 'USE_LOCAL'
          ? conflict.localValue
          : alternativeValue;
    await onResolve(conflict.id, strategy, chosen);
    setSaving(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-dialog-title"
      className="fixed inset-0 z-50 bg-navy-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-surface border border-hairline rounded-lg shadow-overlay overflow-hidden my-auto">
        <div className="h-1 bg-sync-amber" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-hairline flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-sync-amber" />
              <h2
                id="conflict-dialog-title"
                className="text-base font-bold text-ink-primary"
              >
                Business-Field Conflict Detected — {conflict.fieldLabel}
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono-tabular font-semibold bg-sync-amberBg text-sync-amber border border-sync-amberBorder">
                CONFLICT_PENDING_REVIEW
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-1">
              Concurrent offline and remote modifications cannot be auto-merged without explicit analyst confirmation and backend validation.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close conflict dialog"
            className="p-1 rounded text-ink-secondary hover:bg-mutedSurface hover:text-ink-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Context Strip */}
        <div className="px-6 py-3 bg-mutedSurface border-b border-hairline grid grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-[11px] text-ink-secondary">Conflicting Field</div>
            <div className="font-semibold text-ink-primary mt-0.5">
              {conflict.fieldLabel}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-secondary">
              Original Value (Base Rev {conflict.baseRevision})
            </div>
            <div className="font-mono-tabular font-medium text-ink-primary mt-0.5">
              {conflict.originalValue}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-secondary">
              Server Current Value (Rev {conflict.serverRevision})
            </div>
            <div className="font-mono-tabular font-semibold text-brand mt-0.5">
              {conflict.serverValue}
            </div>
          </div>
        </div>

        {/* Comparison Cards */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local Proposal Card */}
            <label
              className={`p-4 rounded-lg border cursor-pointer transition-all block ${
                strategy === 'USE_LOCAL'
                  ? 'border-brand bg-brand-tint/40 ring-1 ring-brand'
                  : 'border-hairline bg-surface hover:bg-mutedSurface/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                  <Smartphone className="w-4 h-4 text-sync-amber" />
                  <span>{conflict.localDeviceId} — Local Proposal</span>
                </div>
                <input
                  type="radio"
                  name="conflict-strategy"
                  checked={strategy === 'USE_LOCAL'}
                  onChange={() => setStrategy('USE_LOCAL')}
                  className="text-brand focus:ring-brand"
                />
              </div>
              <div className="text-base font-bold text-ink-primary font-mono-tabular">
                {conflict.localValue}
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-ink-secondary font-mono-tabular">
                <div>Base Revision: Rev {conflict.baseRevision}</div>
                <div>Timestamp: {formatTimeIst(conflict.localTimestamp)}</div>
                <div>Status: Queued Offline</div>
              </div>
            </label>

            {/* Server Value Card */}
            <label
              className={`p-4 rounded-lg border cursor-pointer transition-all block ${
                strategy === 'KEEP_SERVER'
                  ? 'border-brand bg-brand-tint/40 ring-1 ring-brand'
                  : 'border-hairline bg-surface hover:bg-mutedSurface/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                  <Server className="w-4 h-4 text-sync-emerald" />
                  <span>{conflict.serverDeviceId} / Server Current</span>
                </div>
                <input
                  type="radio"
                  name="conflict-strategy"
                  checked={strategy === 'KEEP_SERVER'}
                  onChange={() => setStrategy('KEEP_SERVER')}
                  className="text-brand focus:ring-brand"
                />
              </div>
              <div className="text-base font-bold text-ink-primary font-mono-tabular">
                {conflict.serverValue}
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-ink-secondary font-mono-tabular">
                <div>Server Revision: Rev {conflict.serverRevision}</div>
                <div>Timestamp: {formatTimeIst(conflict.serverTimestamp)}</div>
                <div className="text-sync-emerald font-semibold">
                  Committed on Server (Recommended)
                </div>
              </div>
            </label>
          </div>

          {/* Authorized Alternative */}
          <div className="p-3.5 rounded-md bg-mutedSurface border border-hairline flex flex-wrap items-center justify-between gap-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="conflict-strategy"
                checked={strategy === 'SELECT_ALTERNATIVE'}
                onChange={() => setStrategy('SELECT_ALTERNATIVE')}
                className="text-brand focus:ring-brand"
              />
              <span className="font-semibold text-ink-primary">
                Select an authorized alternative:
              </span>
            </label>

            <select
              disabled={strategy !== 'SELECT_ALTERNATIVE'}
              value={alternativeValue}
              onChange={(e) => setAlternativeValue(e.target.value)}
              className="h-8 px-2.5 text-xs bg-surface border border-hairline rounded-md text-ink-primary disabled:opacity-50"
            >
              {AUTHORIZED_ANALYSTS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Collapsible Operation History */}
          {showHistory && (
            <div className="border border-hairline rounded-md overflow-hidden">
              <div className="px-3 py-2 bg-mutedSurface border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Recent Operation History
              </div>
              <div className="max-h-40 overflow-y-auto divide-y divide-hairline text-xs">
                {auditEvents.slice(0, 6).map((evt) => (
                  <div
                    key={evt.id}
                    className="px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-ink-primary truncate">
                      {evt.description}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-ink-secondary shrink-0">
                      {evt.deviceId} • Rev {evt.revision}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-hairline text-xs font-medium text-ink-primary hover:bg-mutedSurface"
            >
              <History className="w-3.5 h-3.5 text-ink-secondary" />
              <span>{showHistory ? 'Hide Operation History' : 'View Operation History'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-md border border-hairline text-xs font-medium text-ink-secondary hover:text-ink-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {strategy === 'KEEP_SERVER'
                    ? 'Validate & Keep Server Value'
                    : 'Validate & Apply Resolution'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
