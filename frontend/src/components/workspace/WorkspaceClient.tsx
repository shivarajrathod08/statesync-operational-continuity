'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { WorkflowStepper } from '@/components/workspace/WorkflowStepper';
import { PermissionBanner } from '@/components/workspace/PermissionBanner';
import { RecoveryBriefing } from '@/components/workspace/RecoveryBriefing';
import { ConflictResolutionDialog } from '@/components/workspace/ConflictResolutionDialog';
import { TelemetryConsole } from '@/components/telemetry/TelemetryConsole';
import { TriageStage } from '@/components/workspace/stages/TriageStage';
import { DeepDiveStage } from '@/components/workspace/stages/DeepDiveStage';
import { ScratchpadStage } from '@/components/workspace/stages/ScratchpadStage';
import { EscalationStage } from '@/components/workspace/stages/EscalationStage';
import { fetchActivity } from '@/lib/api';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { AuditEvent, DeviceId } from '@/types/statesync';

interface WorkspaceClientProps {
  caseId: string;
}

export function WorkspaceClient({ caseId }: WorkspaceClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawDevice = searchParams.get('device');
  const deviceId: DeviceId = rawDevice === 'device-B' ? 'device-B' : 'device-A';

  const {
    actor,
    isOffline,
    syncing,
    loading,
    error,
    pendingOps,
    serverRevision,
    fraudCase,
    workspaceState,
    permissionStatus,
    reconstructionBriefing,
    showBriefing,
    showConflictDialog,
    telemetryExpanded,
    remoteUpdateBanner,
    initializeWorkspace,
    setWorkflowStage,
    toggleTransactionSelection,
    openTransactionDrawer,
    toggleEvidenceSelection,
    updateFilters,
    updateExposure,
    updateEscalationDraft,
    updateCaseField,
    sendYjsDelta,
    resolveFieldConflict,
    submitCurrentEscalation,
    approveCurrentEscalation,
    refreshPermissions,
    triggerReconstructionCheck,
    setShowBriefing,
    setShowConflictDialog,
    dismissRemoteBanner,
    updateScrollPosition,
  } = useWorkspaceStore();

  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void initializeWorkspace(caseId, deviceId);
  }, [caseId, deviceId, initializeWorkspace]);

  useEffect(() => {
    if (isOffline) return;
    let active = true;
    fetchActivity(caseId)
      .then((evts) => {
        if (active) setAuditEvents(evts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [caseId, serverRevision, isOffline]);

  // Restore scroll position when workspace reconstructs
  useEffect(() => {
    if (workspaceState && mainScrollRef.current && workspaceState.scrollPosition > 0) {
      mainScrollRef.current.scrollTop = workspaceState.scrollPosition;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleMainScroll = () => {
    if (!mainScrollRef.current) return;
    const pos = mainScrollRef.current.scrollTop;
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      void updateScrollPosition(pos);
    }, 650);
  };

  const pendingConflicts =
    workspaceState?.conflicts.filter((c) => c.status === 'PENDING_REVIEW') ?? [];
  const isRestricted = permissionStatus ? !permissionStatus.canApproveEscalation : false;

  return (
    <div className="min-h-screen bg-canvas flex">
      <AppSidebar
        deviceId={deviceId}
        actorName={actor}
        actorRole={
          isRestricted ? 'Analyst L2 (Restricted)' : 'Senior Fraud Analyst'
        }
      />

      <div
        className={`flex-1 md:ml-60 flex flex-col min-h-screen ${
          telemetryExpanded ? 'pb-[390px]' : 'pb-12'
        }`}
      >
        <AppHeader
          breadcrumbs={[
            { label: 'Investigations', href: `/?device=${deviceId}` },
            { label: fraudCase?.caseCode ?? caseId, mono: true },
          ]}
          caseStatus={workspaceState?.caseStatus ?? fraudCase?.status}
          riskScore={fraudCase?.riskScore}
          isOffline={isOffline}
          syncing={syncing}
          pendingCount={pendingOps.length}
          serverRevision={serverRevision}
          lastSavedAt={workspaceState?.lastSavedAt}
          hasConflict={pendingConflicts.length > 0}
          isRestricted={isRestricted}
          deviceId={deviceId}
          actorName={actor}
        />

        {workspaceState && (
          <WorkflowStepper
            activeStage={workspaceState.workflowStage}
            onSelectStage={(stage) => void setWorkflowStage(stage)}
            selectedTxnCount={workspaceState.selectedTransactionIds.length}
            selectedEvidenceCount={workspaceState.selectedEvidenceIds.length}
          />
        )}

        <main
          ref={mainScrollRef}
          onScroll={handleMainScroll}
          className="flex-1 px-4 md:px-6 py-5 space-y-4 overflow-y-auto"
        >
          {/* Loading / Error states */}
          {loading && (
            <div className="bg-surface border border-hairline rounded-lg p-8 space-y-4 shadow-card">
              <div className="h-5 w-64 bg-slate-200 rounded animate-pulse" />
              <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-48 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          )}

          {!loading && error && (
            <div className="bg-sync-crimsonBg border border-sync-crimsonBorder rounded-lg p-4 text-xs text-sync-crimson flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold">Backend Connection Error</div>
                <div className="mt-0.5">{error}</div>
              </div>
              <button
                type="button"
                onClick={() => void initializeWorkspace(caseId, deviceId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-hairline text-ink-primary font-medium"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {!loading && fraudCase && workspaceState && (
            <>
              {/* Restricted Access Banner (Screen 8) */}
              {permissionStatus && (
                <PermissionBanner
                  permissionStatus={permissionStatus}
                  quarantinedCount={workspaceState.quarantinedCommands.length}
                  onRefreshPermissions={refreshPermissions}
                />
              )}

              {/* Live Remote WebSocket Merge Banner */}
              {remoteUpdateBanner && (
                <div className="bg-brand-tint border border-brand-border rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-brand">
                  <div className="flex items-center gap-2 font-medium">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{remoteUpdateBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={dismissRemoteBanner}
                    aria-label="Dismiss notification"
                    className="p-0.5 rounded hover:bg-blue-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Conflict Alert Strip */}
              {pendingConflicts.length > 0 && (
                <div className="bg-sync-amberBg border border-sync-amberBorder rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-sync-amber font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {pendingConflicts.length} business-field conflict(s) detected (
                      {pendingConflicts.map((c) => c.fieldLabel).join(', ')}) — manual confirmation required.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowConflictDialog(true)}
                    className="px-3 py-1.5 rounded-md bg-sync-amber text-white font-semibold hover:bg-amber-600 transition-colors"
                  >
                    Resolve Conflict
                  </button>
                </div>
              )}

              {/* Continuity Utility Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-secondary">
                <div className="flex items-center gap-2 font-mono-tabular">
                  <span>
                    Active Device:{' '}
                    <strong className="text-ink-primary">{deviceId}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Analyst:{' '}
                    <strong className="text-ink-primary">
                      {workspaceState.assignedAnalyst}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Last Modified:{' '}
                    <strong className="text-ink-primary">
                      {workspaceState.lastModifiedDevice}
                    </strong>
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => void triggerReconstructionCheck()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-hairline bg-surface hover:border-brand hover:text-brand text-ink-primary font-medium transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3 text-brand" />
                  <span>Open Smart Handoff Briefing</span>
                </button>
              </div>

              {/* Active Stage View */}
              {workspaceState.workflowStage === 'TRIAGE' && (
                <TriageStage
                  fraudCase={fraudCase}
                  workspaceState={workspaceState}
                  auditEvents={auditEvents}
                  onToggleTxn={toggleTransactionSelection}
                  onOpenDrawer={openTransactionDrawer}
                  onToggleEvidence={toggleEvidenceSelection}
                  onUpdateField={updateCaseField}
                  onAdvanceStage={() => setWorkflowStage('DEEP_DIVE')}
                />
              )}

              {workspaceState.workflowStage === 'DEEP_DIVE' && (
                <DeepDiveStage
                  fraudCase={fraudCase}
                  workspaceState={workspaceState}
                  onToggleTxn={toggleTransactionSelection}
                  onOpenDrawer={openTransactionDrawer}
                  onToggleEvidence={toggleEvidenceSelection}
                  onUpdateFilters={updateFilters}
                />
              )}

              {workspaceState.workflowStage === 'EVIDENCE_SCRATCHPAD' && (
                <ScratchpadStage
                  fraudCase={fraudCase}
                  workspaceState={workspaceState}
                  deviceId={deviceId}
                  isOffline={isOffline}
                  pendingCount={pendingOps.length}
                  onToggleEvidence={toggleEvidenceSelection}
                  onSendYjsDelta={sendYjsDelta}
                  onUpdateExposure={updateExposure}
                />
              )}

              {workspaceState.workflowStage === 'ESCALATION' && (
                <EscalationStage
                  fraudCase={fraudCase}
                  workspaceState={workspaceState}
                  permissionStatus={permissionStatus}
                  isOffline={isOffline}
                  onChangeDraft={updateEscalationDraft}
                  onSubmit={submitCurrentEscalation}
                  onApprove={approveCurrentEscalation}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Screen 6: Smart Handoff Recovery Briefing */}
      {showBriefing && reconstructionBriefing && (
        <RecoveryBriefing
          briefing={reconstructionBriefing}
          onResume={() => setShowBriefing(false)}
          onViewHistory={() => {
            setShowBriefing(false);
            router.push(`/activity?device=${deviceId}`);
          }}
          onReviewConflicts={() => {
            setShowBriefing(false);
            setShowConflictDialog(true);
          }}
        />
      )}

      {/* Screen 7: Conflict Resolution Dialog */}
      {showConflictDialog && pendingConflicts.length > 0 && (
        <ConflictResolutionDialog
          conflict={pendingConflicts[0]}
          auditEvents={auditEvents}
          onClose={() => setShowConflictDialog(false)}
          onResolve={resolveFieldConflict}
        />
      )}

      {/* Screen 10: Fixed Collapsible Demo & Telemetry Console */}
      <TelemetryConsole />
    </div>
  );
}
