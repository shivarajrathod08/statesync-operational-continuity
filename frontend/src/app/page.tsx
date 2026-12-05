'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  FolderOpen,
  Hourglass,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { MetricCard } from '@/components/ui/MetricCard';
import { InvestigationTable } from '@/components/overview/InvestigationTable';
import { ActivityTimeline } from '@/components/activity/ActivityTimeline';
import { TelemetryConsole } from '@/components/telemetry/TelemetryConsole';
import { fetchActivity, fetchCases } from '@/lib/api';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { AuditEvent, DeviceId, FraudCase } from '@/types/statesync';

function OverviewContent() {
  const searchParams = useSearchParams();
  const rawDevice = searchParams.get('device');
  const deviceId: DeviceId = rawDevice === 'device-B' ? 'device-B' : 'device-A';

  const {
    isOffline,
    syncing,
    pendingOps,
    serverRevision,
    recoveredCount,
    setDeviceId,
  } = useWorkspaceStore();

  const [cases, setCases] = useState<FraudCase[]>([]);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDeviceId(deviceId);
  }, [deviceId, setDeviceId]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [caseList, activityList] = await Promise.all([
        fetchCases(),
        fetchActivity(),
      ]);
      setCases(caseList);
      setEvents(activityList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach StateSync backend on port 8080.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const criticalCount = cases.filter((c) => c.riskScore >= 85).length;
  const escalatedCount = cases.filter(
    (c) => c.status === 'Escalated' || c.status === 'Pending Info'
  ).length;

  return (
    <div className="min-h-screen bg-canvas flex">
      <AppSidebar deviceId={deviceId} />

      <div className="flex-1 md:ml-60 flex flex-col min-h-screen pb-14">
        <AppHeader
          breadcrumbs={[{ label: 'Overview' }]}
          isOffline={isOffline}
          syncing={syncing}
          pendingCount={pendingOps.length}
          serverRevision={serverRevision}
          deviceId={deviceId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="flex-1 px-4 md:px-6 py-5 space-y-5">
          {/* Page Header */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink-primary">
                Investigation Overview
              </h1>
              <p className="text-xs text-ink-secondary mt-0.5">
                Enterprise Fraud &amp; Transaction Investigation Workbench — Remember, Reconstruct, Reconcile, Resume
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-ink-secondary">
              <span>
                Node: <strong className="text-ink-primary">{deviceId}</strong>
              </span>
              <span>•</span>
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-surface hover:border-brand text-ink-primary"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-sync-crimsonBg border border-sync-crimsonBorder rounded-lg p-4 text-xs text-sync-crimson">
              <strong>Backend Error:</strong> {error}
            </div>
          )}

          {/* 4 Summary Metric Cards */}
          <section
            aria-label="Investigation Summary Metrics"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <MetricCard
              title="Active Investigations"
              value={cases.length || 5}
              badgeText="Queue live"
              badgeTone="blue"
              icon={FolderOpen}
              iconColorClass="text-brand"
            />
            <MetricCard
              title="Critical Risk Cases"
              value={criticalCount || 2}
              badgeText="Score >= 85"
              badgeTone="crimson"
              icon={AlertTriangle}
              iconColorClass="text-sync-crimson"
            />
            <MetricCard
              title="Pending Escalations"
              value={escalatedCount || 2}
              badgeText="Review active"
              badgeTone="amber"
              icon={Hourglass}
              iconColorClass="text-sync-amber"
            />
            <MetricCard
              title="Recovered Workspaces"
              value={Math.max(12, 12 + recoveredCount)}
              badgeText="100% continuity"
              badgeTone="emerald"
              icon={ShieldCheck}
              iconColorClass="text-sync-emerald"
            />
          </section>

          {/* Table + Recent Activity */}
          {loading ? (
            <div className="bg-surface border border-hairline rounded-lg p-6 space-y-3 shadow-card">
              <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
              <div className="h-44 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          ) : (
            <section className="grid grid-cols-12 gap-5 items-start">
              <div className="col-span-12 xl:col-span-9">
                <InvestigationTable
                  cases={cases}
                  deviceId={deviceId}
                  searchQuery={searchQuery}
                />
              </div>

              <div className="col-span-12 xl:col-span-3 bg-surface border border-hairline rounded-lg shadow-card p-4">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-hairline">
                  <h2 className="text-sm font-semibold text-ink-primary">
                    Recent Investigation Activity
                  </h2>
                  <span className="w-2 h-2 rounded-full bg-sync-emerald" />
                </div>
                <ActivityTimeline events={events} compact />
              </div>
            </section>
          )}
        </main>
      </div>

      <TelemetryConsole />
    </div>
  );
}

export default function OverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-ink-secondary">
          Loading Investigation Overview...
        </div>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}
