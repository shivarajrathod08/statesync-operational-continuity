'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, Filter } from 'lucide-react';
import { RiskBadge, StatusBadge } from '@/components/ui/Badges';
import { TransactionGraph } from '@/components/workspace/TransactionGraph';
import { TransactionDrawer } from '@/components/workspace/TransactionDrawer';
import { EvidenceCard } from '@/components/workspace/EvidenceCard';
import { formatInr } from '@/lib/format';
import type {
  ActiveFilters,
  FraudCase,
  WorkspaceState,
} from '@/types/statesync';

interface DeepDiveStageProps {
  fraudCase: FraudCase;
  workspaceState: WorkspaceState;
  onToggleTxn: (txnId: string) => Promise<void>;
  onOpenDrawer: (txnId: string | null) => Promise<void>;
  onToggleEvidence: (evId: string) => Promise<void>;
  onUpdateFilters: (filters: ActiveFilters) => Promise<void>;
}

export function DeepDiveStage({
  fraudCase,
  workspaceState,
  onToggleTxn,
  onOpenDrawer,
  onToggleEvidence,
  onUpdateFilters,
}: DeepDiveStageProps) {
  const [activeTab, setActiveTab] = useState<'TXNS' | 'EVIDENCE' | 'SIGNALS'>('TXNS');
  const [expandedTxnId, setExpandedTxnId] = useState<string | null>(null);

  const filters = workspaceState.activeFilters;

  const filteredTxns = useMemo(() => {
    return fraudCase.transactions.filter((t) => {
      if (t.riskScore < filters.minRiskScore) return false;
      if (filters.channel !== 'ALL' && t.channel !== filters.channel) return false;
      if (filters.status !== 'ALL' && t.status !== filters.status) return false;
      return true;
    });
  }, [fraudCase.transactions, filters]);

  const inspectedTxn =
    fraudCase.transactions.find(
      (t) => t.id === workspaceState.inspectedTransactionId
    ) ?? null;

  const drawerOpen =
    workspaceState.expandedPanels.includes('inspectionDrawer') &&
    inspectedTxn !== null;

  const relatedEvidence = inspectedTxn
    ? fraudCase.evidenceItems.filter(
        (ev) =>
          inspectedTxn.relatedEvidenceIds.includes(ev.id) ||
          ev.transactionId === inspectedTxn.id
      )
    : [];

  return (
    <div className="space-y-4">
      {/* Customer Profile & Persisted Filter Strip */}
      <div className="bg-surface border border-hairline rounded-lg shadow-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-ink-primary">
            {fraudCase.customerName}
          </span>
          <span className="font-mono-tabular text-ink-secondary">
            {fraudCase.entityId}
          </span>
          <span className="px-2 py-0.5 rounded bg-mutedSurface border border-hairline text-ink-secondary font-mono-tabular">
            {fraudCase.transactions.length} linked transfers
          </span>
          <RiskBadge score={fraudCase.riskScore} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-ink-secondary" />
          <select
            aria-label="Channel filter"
            value={filters.channel}
            onChange={(e) =>
              void onUpdateFilters({ ...filters, channel: e.target.value })
            }
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2 text-ink-primary"
          >
            <option value="ALL">Channel: All</option>
            <option value="IMPS">IMPS</option>
            <option value="RTGS">RTGS</option>
            <option value="NEFT">NEFT</option>
          </select>

          <select
            aria-label="Minimum risk filter"
            value={filters.minRiskScore}
            onChange={(e) =>
              void onUpdateFilters({
                ...filters,
                minRiskScore: Number(e.target.value),
              })
            }
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2 text-ink-primary"
          >
            <option value={0}>Risk: All</option>
            <option value={80}>Critical (80+)</option>
            <option value={90}>Severe (90+)</option>
          </select>

          <span className="px-2.5 py-1 rounded bg-brand-tint text-brand border border-brand-border text-[11px] font-mono-tabular font-semibold">
            {workspaceState.selectedTransactionIds.length} transactions selected
          </span>
        </div>
      </div>

      {/* Main Grid: Graph + Tabs on Left, Inspection Drawer on Right */}
      <div className="grid grid-cols-12 gap-4 items-start">
        <div
          className={`space-y-4 ${
            drawerOpen ? 'col-span-12 xl:col-span-7' : 'col-span-12'
          }`}
        >
          <TransactionGraph
            fraudCase={fraudCase}
            transactions={filteredTxns}
            selectedTxnIds={workspaceState.selectedTransactionIds}
            inspectedTxnId={workspaceState.inspectedTransactionId}
            onInspectTransaction={(id) => void onOpenDrawer(id)}
          />

          {/* Tabbed History & Evidence Card */}
          <div className="bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
            <div className="px-4 border-b border-hairline flex items-center justify-between">
              <div className="flex items-center gap-4">
                {(
                  [
                    { id: 'TXNS', label: `All Transactions (${filteredTxns.length})` },
                    {
                      id: 'EVIDENCE',
                      label: `Linked Evidence (${fraudCase.evidenceItems.length})`,
                    },
                    {
                      id: 'SIGNALS',
                      label: `Risk Indicators (${fraudCase.riskSignals.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-brand text-brand'
                        : 'border-transparent text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'TXNS' && (
              <div className="divide-y divide-hairline text-xs">
                {filteredTxns.map((txn) => {
                  const selected = workspaceState.selectedTransactionIds.includes(
                    txn.id
                  );
                  const expanded = expandedTxnId === txn.id;
                  return (
                    <div key={txn.id} className={selected ? 'bg-brand-tint/30' : ''}>
                      <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={selected}
                            aria-label={`Select ${txn.id}`}
                            onChange={() => void onToggleTxn(txn.id)}
                            className="rounded border-hairline text-brand"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTxnId(expanded ? null : txn.id)
                            }
                            aria-label={`Toggle details for ${txn.id}`}
                            className="text-ink-secondary hover:text-ink-primary"
                          >
                            {expanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                          <span className="font-mono-tabular font-semibold text-brand">
                            {txn.id}
                          </span>
                          <span className="font-medium text-ink-primary truncate">
                            {txn.counterparty}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono-tabular font-semibold text-ink-primary">
                            {formatInr(txn.amountInr)}
                          </span>
                          <RiskBadge score={txn.riskScore} />
                          <button
                            type="button"
                            onClick={() => void onOpenDrawer(txn.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline bg-surface hover:border-brand hover:text-brand text-[11px] font-medium"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="px-12 pb-3 pt-1 text-[11px] text-ink-secondary grid grid-cols-2 gap-2 bg-mutedSurface/50">
                          <div>
                            Source:{' '}
                            <span className="font-mono-tabular text-ink-primary">
                              {txn.sourceAccount}
                            </span>
                          </div>
                          <div>
                            Destination:{' '}
                            <span className="font-mono-tabular text-ink-primary">
                              {txn.destinationAccount}
                            </span>
                          </div>
                          <div>
                            Timestamp:{' '}
                            <span className="font-mono-tabular text-ink-primary">
                              {txn.timestamp}
                            </span>
                          </div>
                          <div>
                            Status: <StatusBadge status={txn.status} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'EVIDENCE' && (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {fraudCase.evidenceItems.map((ev) => (
                  <EvidenceCard
                    key={ev.id}
                    item={ev}
                    selected={workspaceState.selectedEvidenceIds.includes(ev.id)}
                    onToggle={(id) => void onToggleEvidence(id)}
                  />
                ))}
              </div>
            )}

            {activeTab === 'SIGNALS' && (
              <div className="p-4 space-y-2.5 text-xs">
                {fraudCase.riskSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="p-3 rounded-md bg-mutedSurface border border-hairline flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-ink-primary">
                        {sig.title}
                      </div>
                      <div className="text-[11px] text-ink-secondary mt-0.5">
                        {sig.detail}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sync-crimson font-semibold">
                      {sig.metric}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {drawerOpen && inspectedTxn && (
          <div className="col-span-12 xl:col-span-5">
            <TransactionDrawer
              transaction={inspectedTxn}
              relatedEvidence={relatedEvidence}
              selectedEvidenceIds={workspaceState.selectedEvidenceIds}
              onClose={() => void onOpenDrawer(null)}
              onToggleEvidence={onToggleEvidence}
            />
          </div>
        )}
      </div>
    </div>
  );
}
