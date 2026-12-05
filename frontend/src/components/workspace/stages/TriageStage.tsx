'use client';

import React from 'react';
import { AlertCircle, ArrowRight, Eye, ShieldAlert } from 'lucide-react';
import { PriorityBadge, RiskBadge, StatusBadge } from '@/components/ui/Badges';
import { TransactionDrawer } from '@/components/workspace/TransactionDrawer';
import { formatInr } from '@/lib/format';
import type {
  AuditEvent,
  FraudCase,
  WorkspaceState,
} from '@/types/statesync';

interface TriageStageProps {
  fraudCase: FraudCase;
  workspaceState: WorkspaceState;
  auditEvents: AuditEvent[];
  onToggleTxn: (txnId: string) => Promise<void>;
  onOpenDrawer: (txnId: string | null) => Promise<void>;
  onToggleEvidence: (evId: string) => Promise<void>;
  onUpdateField: (field: 'caseStatus' | 'assignedAnalyst', value: string) => Promise<void>;
  onAdvanceStage: () => Promise<void>;
}

const ANALYST_OPTIONS = ['Analyst 17', 'Analyst 22', 'Analyst 31', 'Aarav Mehta'];
const STATUS_OPTIONS = ['Under Review', 'Triaged', 'Pending Info', 'Escalated', 'Resolved'];

export function TriageStage({
  fraudCase,
  workspaceState,
  auditEvents,
  onToggleTxn,
  onOpenDrawer,
  onToggleEvidence,
  onUpdateField,
  onAdvanceStage,
}: TriageStageProps) {
  const inspectedTxn =
    fraudCase.transactions.find(
      (t) => t.id === workspaceState.inspectedTransactionId
    ) ??
    fraudCase.transactions[0] ??
    null;

  const drawerOpen =
    workspaceState.expandedPanels.includes('inspectionDrawer') &&
    workspaceState.inspectedTransactionId !== null;

  const relatedEvidence = inspectedTxn
    ? fraudCase.evidenceItems.filter(
        (ev) =>
          inspectedTxn.relatedEvidenceIds.includes(ev.id) ||
          ev.transactionId === inspectedTxn.id
      )
    : [];

  return (
    <div className="grid grid-cols-12 gap-4 items-start">
      {/* Left 8 Columns */}
      <div className="col-span-12 xl:col-span-8 space-y-4">
        {/* Fraud Case Summary Card */}
        <div className="bg-surface border border-hairline rounded-lg shadow-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-brand bg-brand-tint border border-brand-border px-2 py-0.5 rounded">
                  {fraudCase.caseCode}
                </span>
                <h2 className="text-base font-bold text-ink-primary">
                  {fraudCase.customerName}
                </h2>
                <RiskBadge score={fraudCase.riskScore} />
                <PriorityBadge priority={fraudCase.priority} />
              </div>
              <p className="text-xs text-ink-secondary mt-1.5 leading-relaxed">
                {fraudCase.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void onAdvanceStage()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors shrink-0"
            >
              <span>Proceed to Deep Dive</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-hairline text-xs">
            <div>
              <div className="text-[11px] text-ink-secondary">Primary Account</div>
              <div className="font-mono-tabular font-semibold text-ink-primary mt-0.5">
                {fraudCase.accountNumber}
              </div>
              <div className="text-[11px] text-ink-secondary">
                {fraudCase.kycTier} • {fraudCase.location}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-ink-secondary">Flagged Exposure</div>
              <div className="font-mono-tabular font-bold text-base text-ink-primary mt-0.5">
                {formatInr(workspaceState.exposureCalculation.netCalculatedExposureInr)}
              </div>
            </div>

            <div>
              <label
                htmlFor="triage-case-status"
                className="block text-[11px] text-ink-secondary mb-1"
              >
                Case Status
              </label>
              <select
                id="triage-case-status"
                value={workspaceState.caseStatus}
                onChange={(e) => void onUpdateField('caseStatus', e.target.value)}
                className="w-full h-8 px-2 text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary font-medium focus:outline-none focus:ring-1 focus:ring-brand"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="triage-assigned-analyst"
                className="block text-[11px] text-ink-secondary mb-1"
              >
                Assigned Analyst
              </label>
              <select
                id="triage-assigned-analyst"
                value={workspaceState.assignedAnalyst}
                onChange={(e) =>
                  void onUpdateField('assignedAnalyst', e.target.value)
                }
                className="w-full h-8 px-2 text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary font-medium focus:outline-none focus:ring-1 focus:ring-brand"
              >
                {ANALYST_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Flagged Transactions Table */}
        <div className="bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">
                Flagged Transactions
              </h3>
              <p className="text-[11px] text-ink-secondary">
                Select transactions to include in exposure calculation and scratchpad evidence
              </p>
            </div>
            <span className="text-[11px] font-mono-tabular font-semibold px-2 py-0.5 rounded bg-brand-tint text-brand border border-brand-border">
              {workspaceState.selectedTransactionIds.length} selected
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-mutedSurface text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 px-4 w-10">Sel</th>
                  <th className="py-2.5 px-3">TXN ID</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Counterparty</th>
                  <th className="py-2.5 px-3">Channel</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3">Risk</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {fraudCase.transactions.map((txn) => {
                  const selected = workspaceState.selectedTransactionIds.includes(
                    txn.id
                  );
                  return (
                    <tr
                      key={txn.id}
                      className={`h-11 transition-colors ${
                        selected
                          ? 'bg-brand-tint/45'
                          : 'hover:bg-mutedSurface/70'
                      }`}
                    >
                      <td className="py-2 px-4">
                        <input
                          type="checkbox"
                          aria-label={`Select ${txn.id}`}
                          checked={selected}
                          onChange={() => void onToggleTxn(txn.id)}
                          className="rounded border-hairline text-brand focus:ring-brand"
                        />
                      </td>
                      <td className="py-2 px-3 font-mono-tabular font-semibold text-brand">
                        {txn.id}
                      </td>
                      <td className="py-2 px-3 font-mono-tabular text-ink-secondary whitespace-nowrap">
                        {txn.timestamp}
                      </td>
                      <td className="py-2 px-3 font-medium text-ink-primary">
                        {txn.counterparty}
                      </td>
                      <td className="py-2 px-3 font-mono-tabular text-ink-secondary">
                        {txn.channel}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-ink-primary">
                        {formatInr(txn.amountInr)}
                      </td>
                      <td className="py-2 px-3">
                        <RiskBadge score={txn.riskScore} />
                      </td>
                      <td className="py-2 px-3">
                        <StatusBadge status={txn.status} />
                      </td>
                      <td className="py-2 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void onOpenDrawer(txn.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-surface hover:border-brand hover:text-brand text-[11px] font-medium transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right 4 Columns */}
      <div className="col-span-12 xl:col-span-4 space-y-4">
        {drawerOpen && inspectedTxn && (
          <TransactionDrawer
            transaction={inspectedTxn}
            relatedEvidence={relatedEvidence}
            selectedEvidenceIds={workspaceState.selectedEvidenceIds}
            onClose={() => void onOpenDrawer(null)}
            onToggleEvidence={onToggleEvidence}
          />
        )}

        {/* Risk Signals */}
        <div className="bg-surface border border-hairline rounded-lg shadow-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-sync-crimson" />
              <span>Automated Risk Signals</span>
            </h3>
            <span className="text-[11px] font-mono-tabular text-ink-secondary">
              {fraudCase.riskSignals.length} active
            </span>
          </div>
          <div className="space-y-2">
            {fraudCase.riskSignals.map((sig) => (
              <div
                key={sig.id}
                className="p-2.5 rounded-md bg-mutedSurface border border-hairline text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink-primary">
                    {sig.title}
                  </span>
                  <span className="font-mono-tabular text-[11px] font-semibold text-sync-crimson">
                    {sig.metric}
                  </span>
                </div>
                <p className="text-[11px] text-ink-secondary mt-1">
                  {sig.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Transaction Quick Preview (when drawer closed) */}
        {!drawerOpen && inspectedTxn && (
          <div className="bg-surface border border-hairline rounded-lg shadow-card p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                Selected Transaction Preview
              </h3>
              <span className="font-mono-tabular text-brand font-semibold">
                {inspectedTxn.id}
              </span>
            </div>
            <div className="text-ink-secondary">
              Counterparty:{' '}
              <strong className="text-ink-primary">
                {inspectedTxn.counterparty}
              </strong>
            </div>
            <div className="text-ink-secondary">
              Amount:{' '}
              <strong className="font-mono-tabular text-ink-primary">
                {formatInr(inspectedTxn.amountInr)}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => void onOpenDrawer(inspectedTxn.id)}
              className="w-full h-8 rounded-md bg-brand-tint border border-brand-border text-brand font-semibold hover:bg-blue-100 transition-colors"
            >
              Inspect in Drawer
            </button>
          </div>
        )}

        {/* Mini Investigation Timeline */}
        <div className="bg-surface border border-hairline rounded-lg shadow-card p-4 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-brand" />
            <span>Recent Case Events</span>
          </h3>
          <div className="space-y-2 text-[11px]">
            {auditEvents.slice(0, 4).map((evt) => (
              <div
                key={evt.id}
                className="flex items-start justify-between gap-2 pb-2 border-b border-hairline last:border-b-0 last:pb-0"
              >
                <span className="text-ink-primary">{evt.description}</span>
                <span className="font-mono-tabular text-ink-secondary shrink-0">
                  Rev {evt.revision}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
