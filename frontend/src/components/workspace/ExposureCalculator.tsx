'use client';

import React, { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { ExposureCalculation } from '@/types/statesync';

interface ExposureCalculatorProps {
  calculation: ExposureCalculation;
  isOffline: boolean;
  onUpdate: (next: ExposureCalculation) => Promise<void>;
}

export function ExposureCalculator({
  calculation,
  isOffline,
  onUpdate,
}: ExposureCalculatorProps) {
  const [selectedExp, setSelectedExp] = useState(
    String(calculation.selectedTransactionExposureInr)
  );
  const [layeringExp, setLayeringExp] = useState(
    String(calculation.layeringExposureInr)
  );
  const [recoveryOffset, setRecoveryOffset] = useState(
    String(calculation.recoveryOffsetInr)
  );

  useEffect(() => {
    setSelectedExp(String(calculation.selectedTransactionExposureInr));
    setLayeringExp(String(calculation.layeringExposureInr));
    setRecoveryOffset(String(calculation.recoveryOffsetInr));
  }, [calculation]);

  const applyUpdate = (selStr: string, layStr: string, recStr: string) => {
    const sel = Math.max(0, Number(selStr) || 0);
    const lay = Math.max(0, Number(layStr) || 0);
    const rec = Math.max(0, Number(recStr) || 0);
    void onUpdate({
      selectedTransactionExposureInr: sel,
      layeringExposureInr: lay,
      recoveryOffsetInr: rec,
      netCalculatedExposureInr: Math.max(0, sel + lay - rec),
    });
  };

  return (
    <div className="bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
      <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-brand" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
            Temporary Exposure Calculator
          </h3>
        </div>
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
            isOffline
              ? 'bg-sync-amberBg text-sync-amber border-sync-amberBorder'
              : 'bg-sync-emeraldBg text-sync-emerald border-sync-emeraldBorder'
          }`}
        >
          {isOffline ? 'Persisted locally' : 'Synced'}
        </span>
      </div>

      <div className="p-4 space-y-3 text-xs">
        <div>
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Selected Transaction Exposure (INR)
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={selectedExp}
            onChange={(e) => {
              setSelectedExp(e.target.value);
              applyUpdate(e.target.value, layeringExp, recoveryOffset);
            }}
            className="w-full h-8 px-2.5 font-mono-tabular text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Related Layering Exposure (INR)
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={layeringExp}
            onChange={(e) => {
              setLayeringExp(e.target.value);
              applyUpdate(selectedExp, e.target.value, recoveryOffset);
            }}
            className="w-full h-8 px-2.5 font-mono-tabular text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Lien / Recovery Offset (INR)
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={recoveryOffset}
            onChange={(e) => {
              setRecoveryOffset(e.target.value);
              applyUpdate(selectedExp, layeringExp, e.target.value);
            }}
            className="w-full h-8 px-2.5 font-mono-tabular text-xs bg-mutedSurface border border-hairline rounded-md text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>

        <div className="pt-3 border-t border-hairline flex items-baseline justify-between">
          <span className="text-[11px] font-semibold text-ink-secondary uppercase tracking-wider">
            Net Calculated Exposure
          </span>
          <span className="text-lg font-bold font-mono-tabular text-ink-primary">
            {formatInr(calculation.netCalculatedExposureInr)}
          </span>
        </div>
      </div>
    </div>
  );
}
