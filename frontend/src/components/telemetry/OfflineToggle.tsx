'use client';

import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';

interface OfflineToggleProps {
  isOffline: boolean;
  onToggle: () => void;
  compact?: boolean;
}

export function OfflineToggle({
  isOffline,
  onToggle,
  compact = false,
}: OfflineToggleProps) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isOffline}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono-tabular font-semibold transition-colors ${
          isOffline
            ? 'bg-sync-amber/20 border-sync-amber text-amber-300'
            : 'bg-navy-800 border-slate-700 text-slate-200 hover:border-slate-500'
        }`}
      >
        {isOffline ? (
          <WifiOff className="w-3 h-3 text-amber-300" />
        ) : (
          <Wifi className="w-3 h-3 text-emerald-400" />
        )}
        <span>OFFLINE MODE: {isOffline ? 'ON' : 'OFF'}</span>
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          B. Simulate Offline Mode
        </span>
        <span
          className={`font-mono-tabular text-[10px] px-1.5 py-0.5 rounded border ${
            isOffline
              ? 'bg-sync-amber/20 text-amber-300 border-sync-amber/60'
              : 'bg-sync-emerald/20 text-emerald-300 border-sync-emerald/60'
          }`}
        >
          {isOffline ? 'GATE: BLOCKED' : 'GATE: OPEN'}
        </span>
      </div>

      <div className="flex items-center justify-between bg-navy-950 px-3 py-2 rounded-md border border-slate-800">
        <span className="font-mono-tabular text-xs font-semibold text-slate-100">
          OFFLINE MODE: {isOffline ? 'ON' : 'OFF'}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={isOffline}
          aria-label="Toggle simulated offline mode"
          onClick={onToggle}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            isOffline ? 'bg-sync-amber' : 'bg-slate-600'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isOffline ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-400">Local Queueing:</span>
        <span
          className={`font-mono-tabular ${
            isOffline ? 'text-amber-300' : 'text-emerald-300'
          }`}
        >
          {isOffline ? 'IndexedDB Buffering' : 'Immediate Flush'}
        </span>
      </div>
    </div>
  );
}
