'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { ActivityTimeline } from '@/components/activity/ActivityTimeline';
import { TelemetryConsole } from '@/components/telemetry/TelemetryConsole';
import { fetchActivity } from '@/lib/api';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { AuditEvent, DeviceId } from '@/types/statesync';

function ActivityContent() {
  const searchParams = useSearchParams();
  const rawDevice = searchParams.get('device');
  const deviceId: DeviceId = rawDevice === 'device-B' ? 'device-B' : 'device-A';

  const { isOffline, syncing, pendingOps, serverRevision, setDeviceId } =
    useWorkspaceStore();

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [caseFilter, setCaseFilter] = useState<string>('ALL');

  useEffect(() => {
    setDeviceId(deviceId);
  }, [deviceId, setDeviceId]);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchActivity(
        caseFilter === 'ALL' ? undefined : caseFilter
      );
      setEvents(list);
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseFilter]);

  return (
    <div className="min-h-screen bg-canvas flex">
      <AppSidebar deviceId={deviceId} />

      <div className="flex-1 md:ml-60 flex flex-col min-h-screen pb-14">
        <AppHeader
          breadcrumbs={[{ label: 'Activity History' }]}
          isOffline={isOffline}
          syncing={syncing}
          pendingCount={pendingOps.length}
          serverRevision={serverRevision}
          deviceId={deviceId}
        />

        <main className="flex-1 px-4 md:px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink-primary">
                Operational Activity &amp; Sync Audit History
              </h1>
              <p className="text-xs text-ink-secondary mt-0.5">
                Immutable chronological stream of workspace initializations, offline queues, Yjs merges, conflicts, and permission changes
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by case"
                value={caseFilter}
                onChange={(e) => setCaseFilter(e.target.value)}
                className="h-8 text-xs bg-surface border border-hairline rounded-md px-2.5 text-ink-primary"
              >
                <option value="ALL">All Cases</option>
                <option value="fraud-case-4821">FRD-4821</option>
                <option value="fraud-case-4819">FRD-4819</option>
                <option value="fraud-case-4804">FRD-4804</option>
                <option value="fraud-case-4798">FRD-4798</option>
                <option value="fraud-case-4791">FRD-4791</option>
              </select>
              <button
                type="button"
                onClick={() => void load()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-hairline bg-surface hover:border-brand text-xs font-medium text-ink-primary"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="bg-surface border border-hairline rounded-lg p-6 space-y-3 shadow-card">
              <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
              <div className="h-44 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          ) : (
            <ActivityTimeline events={events} />
          )}
        </main>
      </div>

      <TelemetryConsole />
    </div>
  );
}

export default function ActivityPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-ink-secondary">
          Loading Activity History...
        </div>
      }
    >
      <ActivityContent />
    </Suspense>
  );
}
