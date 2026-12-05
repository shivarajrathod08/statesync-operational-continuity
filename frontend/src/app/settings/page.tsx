'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { HardDrive, Server, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { TelemetryConsole } from '@/components/telemetry/TelemetryConsole';
import { getApiBaseUrl, getWsBaseUrl } from '@/lib/format';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { DeviceId } from '@/types/statesync';

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawDevice = searchParams.get('device');
  const deviceId: DeviceId = rawDevice === 'device-B' ? 'device-B' : 'device-A';

  const {
    actor,
    isOffline,
    syncing,
    pendingOps,
    serverRevision,
    permissionStatus,
    setDeviceId,
    refreshPermissions,
    revokeCurrentPermission,
    restoreCurrentPermission,
  } = useWorkspaceStore();

  useEffect(() => {
    setDeviceId(deviceId);
    void refreshPermissions();
  }, [deviceId, setDeviceId, refreshPermissions]);

  const canApprove = permissionStatus?.canApproveEscalation ?? true;

  return (
    <div className="min-h-screen bg-canvas flex">
      <AppSidebar deviceId={deviceId} />

      <div className="flex-1 md:ml-60 flex flex-col min-h-screen pb-14">
        <AppHeader
          breadcrumbs={[{ label: 'Settings' }]}
          isOffline={isOffline}
          syncing={syncing}
          pendingCount={pendingOps.length}
          serverRevision={serverRevision}
          deviceId={deviceId}
        />

        <main className="flex-1 px-4 md:px-6 py-5 space-y-5 max-w-4xl">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink-primary">
              Device Continuity &amp; Policy Settings
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Inspect per-device IndexedDB isolation, WebSocket sync endpoints, and analyst RBAC policy state
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface border border-hairline rounded-lg shadow-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-primary">
                <HardDrive className="w-4 h-4 text-brand" />
                <span>Device Persistence Profile</span>
              </div>
              <div className="text-xs text-ink-secondary space-y-1.5 font-mono-tabular">
                <div>Active Device ID: {deviceId}</div>
                <div>Operational DB: statesync-db-{deviceId}</div>
                <div>Yjs CRDT DB: statesync-yjs-*</div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => router.push('/settings?device=device-A')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold border ${
                    deviceId === 'device-A'
                      ? 'bg-brand text-white border-brand'
                      : 'bg-mutedSurface text-ink-primary border-hairline'
                  }`}
                >
                  Use Device A
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/settings?device=device-B')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold border ${
                    deviceId === 'device-B'
                      ? 'bg-brand text-white border-brand'
                      : 'bg-mutedSurface text-ink-primary border-hairline'
                  }`}
                >
                  Use Device B
                </button>
              </div>
            </div>

            <div className="bg-surface border border-hairline rounded-lg shadow-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-primary">
                <Server className="w-4 h-4 text-sync-emerald" />
                <span>Sync &amp; Policy Engine</span>
              </div>
              <div className="text-xs text-ink-secondary space-y-1.5 font-mono-tabular">
                <div>REST Endpoint: {getApiBaseUrl()}</div>
                <div>WebSocket Endpoint: {getWsBaseUrl()}</div>
                <div>Actor: {actor}</div>
                <div>
                  Approval Permission:{' '}
                  <strong className={canApprove ? 'text-sync-emerald' : 'text-sync-crimson'}>
                    {canApprove ? 'ACTIVE' : 'REVOKED'}
                  </strong>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => void revokeCurrentPermission()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold border border-sync-crimsonBorder bg-sync-crimsonBg text-sync-crimson"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Revoke Approval</span>
                </button>
                <button
                  type="button"
                  onClick={() => void restoreCurrentPermission()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold border border-sync-emeraldBorder bg-sync-emeraldBg text-sync-emerald"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Restore Approval</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      <TelemetryConsole />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-ink-secondary">
          Loading Settings...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
