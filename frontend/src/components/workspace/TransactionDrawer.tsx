'use client';

import React from 'react';
import { CheckCircle2, FileText, Plus, X } from 'lucide-react';
import { RiskBadge, StatusBadge } from '../ui/Badges';
import { formatInr } from '@/lib/format';
import type { EvidenceItem, TransactionItem } from '@/types/statesync';

interface TransactionDrawerProps {
  transaction: TransactionItem | null;
  relatedEvidence: EvidenceItem[];
  selectedEvidenceIds: string[];
  onClose: () => void;
  onToggleEvidence: (evidenceId: string) => void;
}

export function TransactionDrawer({
  transaction,
  relatedEvidence,
  selectedEvidenceIds,
  onClose,
  onToggleEvidence,
}: TransactionDrawerProps) {
  if (!transaction) return null;

  return (
    <aside
      aria-label="Transaction Inspection Drawer"
      className="bg-surface border border-hairline rounded-lg shadow-card flex flex-col overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-hairline bg-mutedSurface flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-primary font-mono-tabular">
              Inspection Drawer — {transaction.id}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <RiskBadge score={transaction.riskScore} />
            <StatusBadge status={transaction.status} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspection drawer"
          className="p-1 rounded-md text-ink-secondary hover:bg-white hover:text-ink-primary border border-transparent hover:border-hairline transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4 text-xs">
        {/* Key-Value Metadata */}
        <div className="grid grid-cols-2 gap-3 bg-mutedSurface/60 border border-hairline rounded-md p-3">
          <div>
            <div className="text-[11px] text-ink-secondary">Transaction ID</div>
            <div className="font-mono-tabular font-semibold text-ink-primary mt-0.5">
              {transaction.id}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-secondary">Amount</div>
            <div className="font-mono-tabular font-bold text-ink-primary mt-0.5">
              {formatInr(transaction.amountInr)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-secondary">Timestamp</div>
            <div className="font-mono-tabular text-ink-primary mt-0.5">
              {transaction.timestamp}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-secondary">Rail / Channel</div>
            <div className="font-mono-tabular font-medium text-ink-primary mt-0.5">
              {transaction.channel}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-[11px] text-ink-secondary">Source Account</div>
            <div className="font-mono-tabular text-ink-primary mt-0.5">
              {transaction.sourceAccount}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-[11px] text-ink-secondary">Destination Account</div>
            <div className="font-mono-tabular text-ink-primary mt-0.5">
              {transaction.destinationAccount}
            </div>
          </div>
        </div>

        {/* Related Evidence */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Related Evidence ({relatedEvidence.length})
            </h4>
          </div>

          {relatedEvidence.length === 0 ? (
            <div className="p-3 rounded-md border border-dashed border-hairline text-ink-secondary text-center">
              No artifacts attached to this transaction.
            </div>
          ) : (
            <div className="space-y-2">
              {relatedEvidence.map((ev) => {
                const isSelected = selectedEvidenceIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`p-3 rounded-md border transition-colors ${
                      isSelected
                        ? 'bg-brand-tint/60 border-brand-border'
                        : 'bg-surface border-hairline'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-brand shrink-0" />
                        <span className="font-semibold text-ink-primary truncate">
                          {ev.id}: {ev.title}
                        </span>
                      </div>
                      <StatusBadge status={ev.status} />
                    </div>
                    <p className="mt-1.5 text-[11px] text-ink-secondary leading-relaxed">
                      {ev.summary}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-[10px] font-mono-tabular text-ink-secondary">
                        {ev.category} • {ev.sizeLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleEvidence(ev.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                          isSelected
                            ? 'bg-sync-emeraldBg text-sync-emerald border border-sync-emeraldBorder'
                            : 'bg-brand text-white hover:bg-brand-hover'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Selected in Scratchpad</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Select Evidence</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
