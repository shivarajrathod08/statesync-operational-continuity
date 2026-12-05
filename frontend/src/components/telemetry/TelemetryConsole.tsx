'use client';

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ChevronDown, ChevronUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DeviceSwitcher } from './DeviceSwitcher';
import { OfflineToggle } from './OfflineToggle';
import { formatTimeIst } from '@/lib/format';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { DeviceId } from '@/types/statesync';

export function TelemetryConsole() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    deviceId,
    isOffline,
    wsStatus,
    localRevision,
    serverRevision,
    pendingOps,
    lastSyncAt,
    permissionStatus,
    workspaceState,
    telemetryExpanded,
    telemetryLogs,
    recoveredCount,
    rejectedCount,
    setTelemetryExpanded,
    toggleOfflineMode,
    revokeCurrentPermission,
    restoreCurrentPermission,
  } = useWorkspaceStore();

  const canApprove = permissionStatus?.canApproveEscalation ?? true;
  const activeConflicts =
    workspaceState?.conflicts.filter((c) => c.status === 'PENDING_REVIEW')
      .length ?? 0;

  const switchDevice = (nextDevice: DeviceId) => {
    if (nextDevice === deviceId) return;
    const base = pathname || '/workspace/fraud-case-4821';
    router.push(`${base}?device=${nextDevice}`);
  };

  return (
    <section
      aria-label="Demo and Telemetry Control Panel"
      className="fixed bottom-0 left-0 md:left-60 right-0 z-40 bg-navy-950 text-slate-100 border-t border-slate-800 shadow-overlay"
    >
      {/* Collapsed Compact Bar / Header */}
      <div className="h-11 px-4 md:px-6 bg-navy-900 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 shrink-0">
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isOffline ? 'bg-sync-amber' : 'bg-sync-emerald'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isOffline ? 'bg-sync-amber' : 'bg-sync-emerald'
                }`}
              />
            </span>
            <span className="text-xs font-semibold tracking-wide text-white hidden sm:inline">
              Demo &amp; Telemetry
            </span>
          </div>

          {/* Quick Device Switcher */}
          <div className="flex items-center bg-navy-950 rounded p-0.5 border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => switchDevice('device-A')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                deviceId === 'device-A'
                  ? 'bg-brand text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Device A
            </button>
            <button
              type="button"
              onClick={() => switchDevice('device-B')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                deviceId === 'device-B'
                  ? 'bg-brand text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Device B
            </button>
          </div>

          <OfflineToggle
            compact
            isOffline={isOffline}
            onToggle={() => void toggleOfflineMode()}
          />

          <button
            type="button"
            onClick={() =>
              void (canApprove
                ? revokeCurrentPermission()
                : restoreCurrentPermission())
            }
            className={`hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors shrink-0 ${
              canApprove
                ? 'border-sync-crimson/60 bg-sync-crimson/15 text-red-300 hover:bg-sync-crimson/25'
                : 'border-sync-emerald/60 bg-sync-emerald/15 text-emerald-300 hover:bg-sync-emerald/25'
            }`}
          >
            {canApprove ? (
              <>
                <ShieldAlert className="w-3 h-3" />
                <span>Revoke Approval Permission</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3 h-3" />
                <span>Restore Permission</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden xl:flex items-center gap-3 text-[11px] font-mono-tabular text-slate-300">
            <span className={wsStatus === 'CONNECTED' ? 'text-emerald-300' : 'text-amber-300'}>
              WS: {wsStatus}
            </span>
            <span className="text-slate-600">|</span>
            <span>
              Local Rev {localRevision} / Server Rev {serverRevision}
            </span>
            <span className="text-slate-600">|</span>
            <span className={pendingOps.length > 0 ? 'text-amber-300' : 'text-slate-300'}>
              Pending Ops {pendingOps.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setTelemetryExpanded(!telemetryExpanded)}
            aria-expanded={telemetryExpanded}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-navy-800 hover:bg-slate-700 text-[11px] font-medium text-slate-100 transition-colors"
          >
            <span>{telemetryExpanded ? 'Collapse' : 'Console'}</span>
            {telemetryExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded 6-Section Console Body */}
      {telemetryExpanded && (
        <div className="p-4 border-t border-slate-800 grid grid-cols-12 gap-3 max-h-[340px] overflow-y-auto bg-navy-950">
          {/* A. Device Switcher */}
          <div className="col-span-12 md:col-span-4 bg-navy-900 border border-slate-800 rounded-lg p-3">
            <DeviceSwitcher
              activeDevice={deviceId}
              onSelectDevice={switchDevice}
            />
          </div>

          {/* B. Simulate Offline Mode */}
          <div className="col-span-12 md:col-span-4 bg-navy-900 border border-slate-800 rounded-lg p-3">
            <OfflineToggle
              isOffline={isOffline}
              onToggle={() => void toggleOfflineMode()}
            />
          </div>

          {/* C. Permission Simulation */}
          <div className="col-span-12 md:col-span-4 bg-navy-900 border border-slate-800 rounded-lg p-3 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                C. Permission Simulation
              </span>
              <span
                className={`font-mono-tabular text-[10px] px-1.5 py-0.5 rounded border truncate ${
                  canApprove
                    ? 'bg-brand/20 text-blue-300 border-brand/50'
                    : 'bg-sync-crimson/20 text-red-300 border-sync-crimson/60'
                }`}
              >
                {permissionStatus?.role ?? 'ROLE_SENIOR_APPROVER_L3'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void revokeCurrentPermission()}
                className="px-2 py-1.5 rounded-md text-[11px] font-semibold border border-sync-crimson/70 text-red-300 hover:bg-sync-crimson/20 transition-colors"
              >
                Revoke Approval Permission
              </button>
              <button
                type="button"
                onClick={() => void restoreCurrentPermission()}
                className="px-2 py-1.5 rounded-md text-[11px] font-semibold border border-sync-emerald/70 text-emerald-300 hover:bg-sync-emerald/20 transition-colors"
              >
                Restore Permission
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">RBAC Policy:</span>
              <span
                className={`font-mono-tabular ${
                  canApprove ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {canApprove ? 'WRITE + APPROVE' : 'APPROVAL REVOKED'}
              </span>
            </div>
          </div>

          {/* D. Sync Status */}
          <div className="col-span-12 lg:col-span-5 bg-navy-900 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                D. Sync Status
              </span>
              <span className="font-mono-tabular text-[10px] text-slate-400">
                Last Sync: {lastSyncAt ? formatTimeIst(lastSyncAt) : '--:--:--'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-navy-950 px-2.5 py-1.5 rounded border border-slate-800">
                <div className="text-[10px] text-slate-400">Connection</div>
                <div
                  className={`font-mono-tabular text-xs font-semibold ${
                    isOffline ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {isOffline ? 'Offline' : 'Online'}
                </div>
              </div>
              <div className="bg-navy-950 px-2.5 py-1.5 rounded border border-slate-800">
                <div className="text-[10px] text-slate-400">WebSocket</div>
                <div
                  className={`font-mono-tabular text-xs font-semibold ${
                    wsStatus === 'CONNECTED' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {wsStatus}
                </div>
              </div>
              <div className="bg-navy-950 px-2.5 py-1.5 rounded border border-slate-800">
                <div className="text-[10px] text-slate-400">Pending Ops</div>
                <div className="font-mono-tabular text-xs font-semibold text-blue-300">
                  {pendingOps.length} queued
                </div>
              </div>
              <div className="bg-navy-950 px-2.5 py-1.5 rounded border border-slate-800">
                <div className="text-[10px] text-slate-400">Local Rev</div>
                <div className="font-mono-tabular text-xs font-semibold text-white">
                  Rev {localRevision}
                </div>
              </div>
              <div className="col-span-2 bg-navy-950 px-2.5 py-1.5 rounded border border-slate-800">
                <div className="text-[10px] text-slate-400">Server Revision</div>
                <div className="font-mono-tabular text-xs font-semibold text-white">
                  Rev {serverRevision} ({pendingOps.length === 0 ? 'Converged' : 'Diverged'})
                </div>
              </div>
            </div>
          </div>

          {/* E. Activity Stream */}
          <div className="col-span-12 lg:col-span-4 bg-navy-900 border border-slate-800 rounded-lg p-3 flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                E. Activity Stream
              </span>
              <span className="font-mono-tabular text-[10px] text-blue-300">
                live sync engine
              </span>
            </div>
            <div className="flex-1 max-h-28 overflow-y-auto bg-navy-950 rounded p-2 border border-slate-800 font-mono-tabular text-[11px] space-y-1">
              {telemetryLogs.length === 0 ? (
                <div className="text-slate-500">Waiting for sync events...</div>
              ) : (
                telemetryLogs.map((log) => (
                  <div key={log.id} className="flex items-center gap-2">
                    <span className="text-slate-500 shrink-0">{log.timestamp}</span>
                    <span
                      className={`font-semibold shrink-0 ${
                        log.tone === 'emerald'
                          ? 'text-emerald-300'
                          : log.tone === 'amber'
                            ? 'text-amber-300'
                            : log.tone === 'crimson'
                              ? 'text-red-300'
                              : 'text-blue-300'
                      }`}
                    >
                      {log.event}
                    </span>
                    <span className="text-slate-300 truncate">{log.detail}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* F. Reconstruction Status */}
          <div className="col-span-12 lg:col-span-3 bg-navy-900 border border-slate-800 rounded-lg p-3 flex flex-col justify-between space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              F. Reconstruction Status
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-sync-emerald/15 border border-sync-emerald/40 rounded px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] text-emerald-300">Recovered</span>
                <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                  {recoveredCount}
                </span>
              </div>
              <div className="bg-sync-amber/15 border border-sync-amber/40 rounded px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] text-amber-300">Pending</span>
                <span className="font-mono-tabular text-xs font-bold text-amber-300">
                  {pendingOps.length}
                </span>
              </div>
              <div className="bg-sync-crimson/15 border border-sync-crimson/40 rounded px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] text-red-300">Conflicted</span>
                <span className="font-mono-tabular text-xs font-bold text-red-300">
                  {activeConflicts}
                </span>
              </div>
              <div className="bg-navy-950 border border-slate-700 rounded px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] text-slate-300">Rejected</span>
                <span className="font-mono-tabular text-xs font-bold text-slate-300">
                  {rejectedCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
