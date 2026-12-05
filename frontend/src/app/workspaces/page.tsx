'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, HardDrive, Layers } from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { StatusBadge } from '@/components/ui/Badges';
import { TelemetryConsole } from '@/components/telemetry/TelemetryConsole';
import { fetchCases } from '@/lib/api';
import {
  listAllDeviceSnapshots,
  type LocalWorkspaceSnapshot,
} from '@/lib/indexedDb';
import { formatInr, formatStageLabel, formatTimeIst } from '@/lib/format';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { DeviceId, FraudCase } from '@/types/statesync';

function WorkspacesContent() {
  const searchParams = useSearchParams();
  const rawDevice = searchParams.get('device');
  const deviceId: DeviceId = rawDevice === 'device-B' ? 'device-B' : 'device-A';

  const { isOffline, syncing, pendingOps, serverRevision, setDeviceId } =
    useWorkspaceStore();

  const [cases, setCases] = useState<FraudCase[]>([]);
  const [snapshots, setSnapshots] = useState<LocalWorkspaceSnapshot[]>([]);

  useEffect(() => {
    setDeviceId(deviceId);
    Promise.all([fetchCases(), listAllDeviceSnapshots(deviceId)])
      .then(([caseList, localList]) => {
        setCases(caseList);
        setSnapshots(localList);
      })
      .catch(() => {});
  }, [deviceId, setDeviceId]);

  return (
    <div className="min-h-screen bg-canvas flex">
      <AppSidebar deviceId={deviceId} />

      <div className="flex-1 md:ml-60 flex flex-col min-h-screen pb-14">
        <AppHeader
          breadcrumbs={[{ label: 'My Workspaces' }]}
          isOffline={isOffline}
          syncing={syncing}
          pendingCount={pendingOps.length}
          serverRevision={serverRevision}
          deviceId={deviceId}
        />

        <main className="flex-1 px-4 md:px-6 py-5 space-y-5">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink-primary">
              My Recovered &amp; Active Workspaces
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Device-local IndexedDB snapshots ({`statesync-db-${deviceId}`}) paired with server investigation workspaces
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cases.map((fc) => {
              const snap = snapshots.find((s) => s.caseId === fc.id);
              return (
                <div
                  key={fc.id}
                  className="bg-surface border border-hairline rounded-lg shadow-card p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-semibold text-brand">
                        {fc.caseCode}
                      </span>
                      <StatusBadge status={snap?.state.caseStatus ?? fc.status} />
                    </div>
                    <h2 className="text-sm font-bold text-ink-primary">
                      {fc.customerName}
                    </h2>
                    <div className="text-xs font-mono-tabular text-ink-primary font-semibold">
                      {formatInr(
                        snap?.state.exposureCalculation.netCalculatedExposureInr ??
                          fc.transactionAmountInr
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 rounded bg-mutedSurface border border-hairline text-[11px] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary flex items-center gap-1">
                        <Layers className="w-3 h-3" /> Stage
                      </span>
                      <span className="font-medium text-ink-primary">
                        {snap
                          ? formatStageLabel(snap.state.workflowStage)
                          : 'Triage'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary flex items-center gap-1">
                        <HardDrive className="w-3 h-3" /> Local Cache
                      </span>
                      <span className="font-mono-tabular text-ink-primary">
                        {snap
                          ? `Rev ${snap.lastKnownRevision} • ${formatTimeIst(snap.lastActiveAt)}`
                          : 'Not cached on this device'}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/workspace/${fc.id}?device=${deviceId}`}
                    className="w-full h-8 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Resume Workspace</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </main>
      </div>

      <TelemetryConsole />
    </div>
  );
}

export default function WorkspacesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-ink-secondary">
          Loading Workspaces...
        </div>
      }
    >
      <WorkspacesContent />
    </Suspense>
  );
}
