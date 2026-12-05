'use client';

import React from 'react';
import { formatInr } from '@/lib/format';
import type { FraudCase, TransactionItem } from '@/types/statesync';

interface TransactionGraphProps {
  fraudCase: FraudCase;
  transactions: TransactionItem[];
  selectedTxnIds: string[];
  inspectedTxnId: string | null;
  onInspectTransaction: (txnId: string) => void;
}

export function TransactionGraph({
  fraudCase,
  transactions,
  selectedTxnIds,
  inspectedTxnId,
  onInspectTransaction,
}: TransactionGraphProps) {
  const displayed = transactions.slice(0, 4);
  const svgHeight = Math.max(240, displayed.length * 64 + 40);
  const sourceY = svgHeight / 2;

  return (
    <div className="bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
      <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
            Transaction Relationship Graph
          </h3>
          <p className="text-[11px] text-ink-secondary mt-0.5">
            Click any flow edge or beneficiary node to open the Transaction Inspection Drawer
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sync-crimson" /> Critical (&ge;90)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sync-amber" /> Elevated
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-brand" /> Selected
          </span>
        </div>
      </div>

      <div className="p-4 bg-mutedSurface/40 overflow-x-auto">
        <svg
          viewBox={`0 0 720 ${svgHeight}`}
          className="w-full min-w-[600px] h-auto select-none"
          role="img"
          aria-label="Account and transaction relationship graph"
        >
          <defs>
            <marker
              id="arrow-default"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="#94A3B8" />
            </marker>
            <marker
              id="arrow-active"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="#3867E8" />
            </marker>
          </defs>

          {/* Directed Edges */}
          {displayed.map((txn, idx) => {
            const targetY = 42 + idx * 64;
            const isInspected = inspectedTxnId === txn.id;
            const isSelected = selectedTxnIds.includes(txn.id);
            const active = isInspected || isSelected;
            const midX = 345;
            const labelY = (sourceY + targetY) / 2 - 6;

            return (
              <g
                key={txn.id}
                onClick={() => onInspectTransaction(txn.id)}
                className="cursor-pointer group"
              >
                <path
                  d={`M 196 ${sourceY} C 280 ${sourceY}, 310 ${targetY}, 468 ${targetY}`}
                  fill="none"
                  stroke={active ? '#3867E8' : '#CBD5E1'}
                  strokeWidth={active ? 2.5 : 1.75}
                  strokeDasharray={txn.channel === 'IMPS' ? undefined : '5 3'}
                  markerEnd={active ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                />
                <rect
                  x={midX - 66}
                  y={labelY - 12}
                  width="132"
                  height="22"
                  rx="4"
                  fill={active ? '#EFF4FF' : '#FFFFFF'}
                  stroke={active ? '#3867E8' : '#E6EAF0'}
                />
                <text
                  x={midX}
                  y={labelY + 2}
                  textAnchor="middle"
                  className="text-[10px] font-mono-tabular font-semibold"
                  fill={active ? '#3867E8' : '#172033'}
                >
                  {txn.id} • {formatInr(txn.amountInr)}
                </text>
              </g>
            );
          })}

          {/* Source Account Node */}
          <g transform={`translate(16, ${sourceY - 34})`}>
            <rect
              width="180"
              height="68"
              rx="8"
              fill="#111827"
              stroke="#3867E8"
              strokeWidth="2"
            />
            <text
              x="12"
              y="22"
              className="text-[10px] font-semibold uppercase tracking-wider"
              fill="#94A3B8"
            >
              Originating Entity
            </text>
            <text
              x="12"
              y="40"
              className="text-[12px] font-semibold"
              fill="#FFFFFF"
            >
              {fraudCase.customerName.slice(0, 22)}
            </text>
            <text
              x="12"
              y="56"
              className="text-[11px] font-mono-tabular"
              fill="#93C5FD"
            >
              {fraudCase.accountNumber} • Risk {fraudCase.riskScore}
            </text>
          </g>

          {/* Beneficiary Nodes */}
          {displayed.map((txn, idx) => {
            const nodeY = 42 + idx * 64 - 24;
            const isInspected = inspectedTxnId === txn.id;
            const isSelected = selectedTxnIds.includes(txn.id);
            const ringColor =
              txn.riskScore >= 90
                ? '#DC4545'
                : txn.riskScore >= 80
                  ? '#D99A28'
                  : '#64748B';

            return (
              <g
                key={`node-${txn.id}`}
                transform={`translate(476, ${nodeY})`}
                onClick={() => onInspectTransaction(txn.id)}
                className="cursor-pointer"
              >
                <rect
                  width="228"
                  height="48"
                  rx="8"
                  fill={isInspected ? '#EFF4FF' : '#FFFFFF'}
                  stroke={isInspected || isSelected ? '#3867E8' : '#E6EAF0'}
                  strokeWidth={isInspected ? 2 : 1.25}
                />
                <circle cx="18" cy="24" r="6" fill={ringColor} />
                <text
                  x="32"
                  y="20"
                  className="text-[11px] font-semibold"
                  fill="#172033"
                >
                  {txn.counterparty}
                </text>
                <text
                  x="32"
                  y="36"
                  className="text-[10px] font-mono-tabular"
                  fill="#788397"
                >
                  {txn.channel} • Score {txn.riskScore} • {txn.status}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
