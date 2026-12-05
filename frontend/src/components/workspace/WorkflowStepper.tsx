'use client';

import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import type { WorkflowStage } from '@/types/statesync';

const STAGES: { id: WorkflowStage; num: number; label: string }[] = [
  { id: 'TRIAGE', num: 1, label: 'Triage' },
  { id: 'DEEP_DIVE', num: 2, label: 'Deep Dive' },
  { id: 'EVIDENCE_SCRATCHPAD', num: 3, label: 'Evidence Scratchpad' },
  { id: 'ESCALATION', num: 4, label: 'Escalation' },
];

interface WorkflowStepperProps {
  activeStage: WorkflowStage;
  onSelectStage: (stage: WorkflowStage) => void;
  selectedTxnCount: number;
  selectedEvidenceCount: number;
}

export function WorkflowStepper({
  activeStage,
  onSelectStage,
  selectedTxnCount,
  selectedEvidenceCount,
}: WorkflowStepperProps) {
  const activeIdx = STAGES.findIndex((s) => s.id === activeStage);

  return (
    <div className="bg-surface border-b border-hairline px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div className="flex items-center flex-wrap gap-1.5" role="tablist" aria-label="Investigation Workflow Stages">
        {STAGES.map((stage, idx) => {
          const isActive = stage.id === activeStage;
          const isCompleted = idx < activeIdx;

          return (
            <React.Fragment key={stage.id}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-secondary shrink-0" />}
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectStage(stage.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-all focus:outline-none focus:ring-2 focus:ring-brand/40 ${
                  isActive
                    ? 'bg-brand-tint text-brand font-semibold border border-brand-border shadow-card'
                    : isCompleted
                      ? 'text-sync-emerald hover:bg-sync-emeraldBg/60 font-medium border border-transparent'
                      : 'text-ink-secondary hover:text-ink-primary hover:bg-mutedSurface font-medium border border-transparent'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono-tabular font-semibold ${
                    isActive
                      ? 'bg-brand text-white'
                      : isCompleted
                        ? 'bg-sync-emeraldBg text-sync-emerald border border-sync-emeraldBorder'
                        : 'bg-slate-100 text-ink-secondary border border-hairline'
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3" /> : stage.num}
                </span>
                <span>{stage.label}</span>
              </button>
            </React.Fragment>
          );
        })}
      </div>

      <div className="hidden md:flex items-center gap-3 text-[11px] font-mono-tabular text-ink-secondary">
        <span>
          TXNs Selected: <strong className="text-ink-primary">{selectedTxnCount}</strong>
        </span>
        <span>•</span>
        <span>
          Evidence Linked: <strong className="text-ink-primary">{selectedEvidenceCount}</strong>
        </span>
      </div>
    </div>
  );
}
