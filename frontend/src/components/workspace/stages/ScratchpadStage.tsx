'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2 } from 'lucide-react';
import { EvidenceCard } from '@/components/workspace/EvidenceCard';
import { CollaborativeNotesEditor } from '@/components/workspace/CollaborativeNotesEditor';
import { ExposureCalculator } from '@/components/workspace/ExposureCalculator';
import { formatInr } from '@/lib/format';
import type {
  DeviceId,
  ExposureCalculation,
  FraudCase,
  WorkspaceState,
} from '@/types/statesync';

interface ScratchpadStageProps {
  fraudCase: FraudCase;
  workspaceState: WorkspaceState;
  deviceId: DeviceId;
  isOffline: boolean;
  pendingCount: number;
  onToggleEvidence: (evId: string) => Promise<void>;
  onSendYjsDelta: (deltaBase64: string) => Promise<void>;
  onUpdateExposure: (calc: ExposureCalculation) => Promise<void>;
}

const CATEGORIES = ['All', 'Transaction Logs', 'KYC/Identity', 'Device/Network'];

export function ScratchpadStage({
  fraudCase,
  workspaceState,
  deviceId,
  isOffline,
  pendingCount,
  onToggleEvidence,
  onSendYjsDelta,
  onUpdateExposure,
}: ScratchpadStageProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const filteredEvidence = useMemo(() => {
    if (categoryFilter === 'All') return fraudCase.evidenceItems;
    return fraudCase.evidenceItems.filter((e) => e.category === categoryFilter);
  }, [fraudCase.evidenceItems, categoryFilter]);

  const selectedEvidence = filteredEvidence.filter((e) =>
    workspaceState.selectedEvidenceIds.includes(e.id)
  );
  const availableEvidence = filteredEvidence.filter(
    (e) => !workspaceState.selectedEvidenceIds.includes(e.id)
  );

  const selectedTxns = fraudCase.transactions.filter((t) =>
    workspaceState.selectedTransactionIds.includes(t.id)
  );

  return (
    <div className="grid grid-cols-12 gap-4 items-start">
      {/* Left 3 Columns: Evidence Repository */}
      <div className="col-span-12 lg:col-span-3 bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
            Evidence Repository
          </h3>
          <span className="text-[11px] font-mono-tabular text-ink-secondary">
            {workspaceState.selectedEvidenceIds.length}/{fraudCase.evidenceItems.length}
          </span>
        </div>

        {/* Category Pills */}
        <div className="px-3 py-2 border-b border-hairline bg-mutedSurface/60 flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-brand text-white'
                  : 'bg-surface border border-hairline text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="p-3 space-y-4 max-h-[540px] overflow-y-auto">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sync-emerald">
              Selected Evidence ({selectedEvidence.length})
            </div>
            {selectedEvidence.length === 0 ? (
              <div className="text-[11px] text-ink-secondary p-2.5 rounded border border-dashed border-hairline">
                Select artifacts below to attach them to the case escalation.
              </div>
            ) : (
              selectedEvidence.map((ev) => (
                <EvidenceCard
                  key={ev.id}
                  item={ev}
                  selected
                  onToggle={(id) => void onToggleEvidence(id)}
                />
              ))
            )}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Available Evidence ({availableEvidence.length})
            </div>
            {availableEvidence.map((ev) => (
              <EvidenceCard
                key={ev.id}
                item={ev}
                selected={false}
                onToggle={(id) => void onToggleEvidence(id)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Center 5 Columns: Collaborative Notes (Yjs) */}
      <div className="col-span-12 lg:col-span-5">
        <CollaborativeNotesEditor
          caseId={fraudCase.id}
          deviceId={deviceId}
          initialServerYjsUpdates={workspaceState.yjsUpdatesBase64}
          isOffline={isOffline}
          pendingCount={pendingCount}
          lastModifiedDevice={workspaceState.lastModifiedDevice}
          onSendYjsDelta={onSendYjsDelta}
        />
      </div>

      {/* Right 4 Columns: Exposure Calculator & Checklist */}
      <div className="col-span-12 lg:col-span-4 space-y-4">
        <ExposureCalculator
          calculation={workspaceState.exposureCalculation}
          isOffline={isOffline}
          onUpdate={onUpdateExposure}
        />

        {/* Selected Transactions & Evidence Checklist */}
        <div className="bg-surface border border-hairline rounded-lg shadow-card p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-brand" />
              <span>Evidence &amp; TXN Summary</span>
            </h3>
            <span className="font-mono-tabular text-[11px] text-ink-secondary">
              {selectedTxns.length} TXNs
            </span>
          </div>

          <div className="space-y-1.5">
            {selectedTxns.length === 0 ? (
              <div className="text-ink-secondary text-[11px]">
                No transactions selected yet.
              </div>
            ) : (
              selectedTxns.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded bg-mutedSurface border border-hairline"
                >
                  <span className="font-mono-tabular font-semibold text-brand">
                    {t.id}
                  </span>
                  <span className="text-ink-secondary truncate mx-2">
                    {t.counterparty}
                  </span>
                  <span className="font-mono-tabular font-semibold text-ink-primary">
                    {formatInr(t.amountInr)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-hairline space-y-1.5">
            <div className="flex items-center gap-2 text-[11px]">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  selectedTxns.length > 0 ? 'text-sync-emerald' : 'text-ink-secondary'
                }`}
              />
              <span>Flagged transactions correlated ({selectedTxns.length})</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  workspaceState.selectedEvidenceIds.length > 0
                    ? 'text-sync-emerald'
                    : 'text-ink-secondary'
                }`}
              />
              <span>
                Supporting evidence verified ({workspaceState.selectedEvidenceIds.length})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
