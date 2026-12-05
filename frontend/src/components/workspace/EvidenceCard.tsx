'use client';

import React from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { StatusBadge } from '../ui/Badges';
import type { EvidenceItem } from '@/types/statesync';

interface EvidenceCardProps {
  item: EvidenceItem;
  selected: boolean;
  onToggle: (id: string) => void;
}

export function EvidenceCard({ item, selected, onToggle }: EvidenceCardProps) {
  return (
    <div
      className={`p-3 rounded-md border transition-colors ${
        selected
          ? 'bg-brand-tint/50 border-brand-border'
          : 'bg-surface border-hairline hover:bg-mutedSurface/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-ink-primary truncate">
            {item.id} • {item.title}
          </div>
          <div className="text-[11px] text-ink-secondary mt-0.5 font-mono-tabular">
            {item.category} • {item.sizeLabel} • {item.capturedAt}
          </div>
        </div>
        <StatusBadge status={item.status} />
      </div>
      <p className="mt-1.5 text-[11px] text-ink-secondary leading-relaxed">
        {item.summary}
      </p>
      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-[10px] font-mono-tabular text-ink-secondary">
          Linked TXN: {item.transactionId}
        </span>
        <button
          type="button"
          onClick={() => onToggle(item.id)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
            selected
              ? 'bg-sync-emeraldBg text-sync-emerald border border-sync-emeraldBorder'
              : 'bg-mutedSurface text-ink-primary border border-hairline hover:border-brand hover:text-brand'
          }`}
        >
          {selected ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              <span>Selected</span>
            </>
          ) : (
            <>
              <Plus className="w-3 h-3" />
              <span>Add to Case</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
