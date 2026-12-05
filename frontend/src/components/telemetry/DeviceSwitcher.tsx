'use client';

import React from 'react';
import { MonitorSmartphone } from 'lucide-react';
import type { DeviceId } from '@/types/statesync';

interface DeviceSwitcherProps {
  activeDevice: DeviceId;
  onSelectDevice: (deviceId: DeviceId) => void;
}

export function DeviceSwitcher({
  activeDevice,
  onSelectDevice,
}: DeviceSwitcherProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          A. Device Switcher
        </span>
        <MonitorSmartphone className="w-3.5 h-3.5 text-blue-400" />
      </div>
      <div className="grid grid-cols-2 gap-1.5 bg-navy-950 p-1 rounded-md border border-slate-800">
        <button
          type="button"
          onClick={() => onSelectDevice('device-A')}
          className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
            activeDevice === 'device-A'
              ? 'bg-brand text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Device A {activeDevice === 'device-A' ? '(Active)' : ''}
        </button>
        <button
          type="button"
          onClick={() => onSelectDevice('device-B')}
          className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
            activeDevice === 'device-B'
              ? 'bg-brand text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Device B {activeDevice === 'device-B' ? '(Active)' : ''}
        </button>
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-400">IndexedDB:</span>
        <span className="font-mono-tabular text-blue-300">
          statesync-db-{activeDevice}
        </span>
      </div>
    </div>
  );
}
