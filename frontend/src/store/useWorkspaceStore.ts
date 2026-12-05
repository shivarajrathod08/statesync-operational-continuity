import { create } from 'zustand';
import {
  approveEscalation,
  fetchCase,
  fetchPermissions,
  fetchWorkspace,
  postAuditEvent,
  reconstructWorkspace,
  resolveConflict,
  restorePermissions,
  revokePermissions,
  submitEscalation,
  syncWorkspace,
} from '@/lib/api';
import {
  clearPendingOps,
  enqueueLocalOp,
  getLocalSnapshot,
  getPendingOps,
  saveLocalSnapshot,
} from '@/lib/indexedDb';
import { formatTimeIst, getWsBaseUrl } from '@/lib/format';
import type {
  ActiveFilters,
  DeviceId,
  EscalationDraft,
  ExposureCalculation,
  FraudCase,
  PermissionStatus,
  ReconstructionResponse,
  SyncOperation,
  TelemetryLogItem,
  WorkflowStage,
  WorkspaceState,
} from '@/types/statesync';

interface WorkspaceStore {
  caseId: string;
  deviceId: DeviceId;
  actor: string;
  isOffline: boolean;
  wsStatus: 'CONNECTED' | 'DISCONNECTED' | 'PAUSED';
  loading: boolean;
  syncing: boolean;
  error: string | null;
  lastSyncAt: string | null;
  localRevision: number;
  serverRevision: number;
  pendingOps: SyncOperation[];
  fraudCase: FraudCase | null;
  workspaceState: WorkspaceState | null;
  permissionStatus: PermissionStatus | null;
  reconstructionBriefing: ReconstructionResponse | null;
  showBriefing: boolean;
  showConflictDialog: boolean;
  telemetryExpanded: boolean;
  telemetryLogs: TelemetryLogItem[];
  recoveredCount: number;
  rejectedCount: number;
  remoteUpdateBanner: string | null;

  // Actions
  setDeviceId: (deviceId: DeviceId) => void;
  setTelemetryExpanded: (expanded: boolean) => void;
  setShowBriefing: (show: boolean) => void;
  setShowConflictDialog: (show: boolean) => void;
  dismissRemoteBanner: () => void;
  appendTelemetry: (
    event: string,
    detail: string,
    tone?: TelemetryLogItem['tone']
  ) => void;
  initializeWorkspace: (caseId: string, deviceId: DeviceId) => Promise<void>;
  toggleOfflineMode: () => Promise<void>;
  flushPendingOperations: () => Promise<void>;
  dispatchOperation: (
    type: string,
    opts?: {
      field?: string;
      value?: unknown;
      previousValue?: unknown;
      yjsUpdateBase64?: string;
    },
    optimisticUpdater?: (state: WorkspaceState) => WorkspaceState
  ) => Promise<void>;
  setWorkflowStage: (stage: WorkflowStage) => Promise<void>;
  toggleTransactionSelection: (txnId: string) => Promise<void>;
  openTransactionDrawer: (txnId: string | null) => Promise<void>;
  toggleEvidenceSelection: (evId: string) => Promise<void>;
  updateFilters: (filters: ActiveFilters) => Promise<void>;
  togglePanel: (panelId: string) => Promise<void>;
  updateScrollPosition: (pos: number) => Promise<void>;
  updateExposure: (calc: ExposureCalculation) => Promise<void>;
  updateEscalationDraft: (draft: Partial<EscalationDraft>) => Promise<void>;
  updateCaseField: (
    field: 'caseStatus' | 'assignedAnalyst',
    value: string
  ) => Promise<void>;
  sendYjsDelta: (deltaBase64: string) => Promise<void>;
  resolveFieldConflict: (
    conflictId: string,
    strategy: 'KEEP_SERVER' | 'USE_LOCAL' | 'SELECT_ALTERNATIVE',
    chosenValue: string
  ) => Promise<void>;
  submitCurrentEscalation: () => Promise<{ ok: boolean; message: string }>;
  approveCurrentEscalation: () => Promise<{ ok: boolean; message: string }>;
  revokeCurrentPermission: () => Promise<void>;
  restoreCurrentPermission: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
  triggerReconstructionCheck: () => Promise<void>;
}

let activeWs: WebSocket | null = null;
let wsReconnectTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let onRemoteYjsHandler: ((updates: string[]) => void) | null = null;

export function registerRemoteYjsCallback(
  cb: ((updates: string[]) => void) | null
) {
  onRemoteYjsHandler = cb;
}

function makeOpId(deviceId: DeviceId): string {
  return `op-${deviceId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useWorkspaceStore = create<WorkspaceStore>((set, get) => ({
  caseId: 'fraud-case-4821',
  deviceId: 'device-A',
  actor: 'Aarav Mehta',
  isOffline: false,
  wsStatus: 'DISCONNECTED',
  loading: true,
  syncing: false,
  error: null,
  lastSyncAt: null,
  localRevision: 1,
  serverRevision: 1,
  pendingOps: [],
  fraudCase: null,
  workspaceState: null,
  permissionStatus: null,
  reconstructionBriefing: null,
  showBriefing: false,
  showConflictDialog: false,
  telemetryExpanded: false,
  telemetryLogs: [],
  recoveredCount: 0,
  rejectedCount: 0,
  remoteUpdateBanner: null,

  setDeviceId: (deviceId) => set({ deviceId }),
  setTelemetryExpanded: (telemetryExpanded) => set({ telemetryExpanded }),
  setShowBriefing: (showBriefing) => set({ showBriefing }),
  setShowConflictDialog: (showConflictDialog) => set({ showConflictDialog }),
  dismissRemoteBanner: () => set({ remoteUpdateBanner: null }),

  appendTelemetry: (event, detail, tone = 'slate') => {
    const entry: TelemetryLogItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatTimeIst(new Date().toISOString()).replace(' IST', ''),
      event,
      detail,
      tone,
    };
    set((s) => ({
      telemetryLogs: [entry, ...s.telemetryLogs].slice(0, 40),
    }));
  },

  initializeWorkspace: async (caseId, deviceId) => {
    set({ caseId, deviceId, loading: true, error: null });
    const { actor, appendTelemetry } = get();

    try {
      const localSnap = await getLocalSnapshot(deviceId, caseId);
      const pending = await getPendingOps(deviceId, caseId);

      if (localSnap) {
        set({
          workspaceState: localSnap.state,
          localRevision: localSnap.lastKnownRevision,
          pendingOps: pending,
        });
      }

      const [fc, remoteWs, perm] = await Promise.all([
        fetchCase(caseId),
        fetchWorkspace(caseId),
        fetchPermissions(actor),
      ]);

      // Apply Yjs updates from server into local Y.Doc if handler registered
      if (remoteWs.yjsUpdatesBase64.length > 0 && onRemoteYjsHandler) {
        onRemoteYjsHandler(remoteWs.yjsUpdatesBase64);
      }

      const lastKnownRev = localSnap?.lastKnownRevision ?? remoteWs.serverRevision;
      const hadOffline = Boolean(localSnap?.hadOfflineChanges) || pending.length > 0;

      let recon: ReconstructionResponse | null = null;
      if (
        (localSnap && localSnap.lastKnownRevision < remoteWs.serverRevision) ||
        hadOffline ||
        remoteWs.conflicts.some((c) => c.status === 'PENDING_REVIEW') ||
        perm.status === 'REVOKED' ||
        (remoteWs.lastModifiedDevice !== 'server' &&
          remoteWs.lastModifiedDevice !== deviceId)
      ) {
        recon = await reconstructWorkspace(caseId, {
          deviceId,
          actor,
          lastKnownRevision: lastKnownRev,
          localPendingCount: pending.length,
          hadOfflineChanges: hadOffline,
          lastActiveAt: localSnap?.lastActiveAt ?? null,
        });
      }

      // If there were pending local ops and we are online, flush them automatically
      set({
        fraudCase: fc,
        workspaceState: recon?.state ?? remoteWs,
        permissionStatus: perm,
        serverRevision: remoteWs.serverRevision,
        localRevision:
          pending.length === 0 ? remoteWs.serverRevision : lastKnownRev,
        pendingOps: pending,
        lastSyncAt: new Date().toISOString(),
        loading: false,
        reconstructionBriefing: recon,
        showBriefing: Boolean(recon?.showBriefing),
        recoveredCount: recon?.showBriefing ? get().recoveredCount + 1 : get().recoveredCount,
      });

      await saveLocalSnapshot(deviceId, {
        caseId,
        state: recon?.state ?? remoteWs,
        lastKnownRevision: (recon?.state ?? remoteWs).serverRevision,
        lastActiveAt: new Date().toISOString(),
        hadOfflineChanges: pending.length > 0,
      });

      appendTelemetry(
        'RECONSTRUCT_OK',
        `${caseId} on ${deviceId} (Rev ${(recon?.state ?? remoteWs).serverRevision})`,
        'emerald'
      );

      // Connect WebSocket for live multi-tab synchronization
      connectWebSocket(caseId, deviceId, get, set);

      if (pending.length > 0 && !get().isOffline) {
        await get().flushPendingOperations();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load workspace';
      set({ loading: false, error: msg });
      appendTelemetry('INIT_ERROR', msg, 'crimson');
    }
  },

  toggleOfflineMode: async () => {
    const { isOffline, caseId, deviceId, actor, localRevision, appendTelemetry } = get();
    const nextOffline = !isOffline;
    set({
      isOffline: nextOffline,
      wsStatus: nextOffline ? 'PAUSED' : 'CONNECTED',
    });

    if (nextOffline) {
      if (wsReconnectTimer) {
        clearTimeout(wsReconnectTimer);
        wsReconnectTimer = null;
      }
      if (activeWs) {
        activeWs.close();
        activeWs = null;
      }
      appendTelemetry('NETWORK_GATE_CLOSED', `${deviceId} entered simulated offline mode`, 'amber');
      try {
        await postAuditEvent({
          caseId,
          eventType: 'DEVICE_OFFLINE',
          description: `Simulated network gate closed on ${deviceId}`,
          deviceId,
          actor,
          revision: localRevision,
          status: 'Offline',
        });
      } catch {
        // Ignore if backend unreachable
      }
    } else {
      appendTelemetry('NETWORK_GATE_OPENED', `${deviceId} reconnected; reconciling state...`, 'emerald');
      connectWebSocket(caseId, deviceId, get, set);
      await get().flushPendingOperations();
      await get().triggerReconstructionCheck();
    }
  },

  flushPendingOperations: async () => {
    const { isOffline, caseId, deviceId, actor, localRevision, pendingOps, appendTelemetry } = get();
    if (isOffline || isFlushing) return;

    const opsToFlush = pendingOps.length > 0 ? pendingOps : await getPendingOps(deviceId, caseId);
    if (opsToFlush.length === 0) return;

    isFlushing = true;
    set({ syncing: true });
    try {
      const res = await syncWorkspace(caseId, {
        deviceId,
        actor,
        baseRevision: localRevision,
        operations: opsToFlush,
      });

      await clearPendingOps(
        deviceId,
        opsToFlush.map((o) => o.opId)
      );

      const conflictsCount = res.outcomes.filter((o) => o.outcome === 'CONFLICT').length;
      const quarantinedCount = res.outcomes.filter((o) => o.outcome === 'QUARANTINED').length;

      if (res.state.yjsUpdatesBase64.length > 0 && onRemoteYjsHandler) {
        onRemoteYjsHandler(res.state.yjsUpdatesBase64);
      }

      set((s) => ({
        syncing: false,
        workspaceState: res.state,
        serverRevision: res.serverRevision,
        localRevision: res.serverRevision,
        pendingOps: [],
        lastSyncAt: new Date().toISOString(),
        rejectedCount: s.rejectedCount + quarantinedCount,
      }));

      await saveLocalSnapshot(deviceId, {
        caseId,
        state: res.state,
        lastKnownRevision: res.serverRevision,
        lastActiveAt: new Date().toISOString(),
        hadOfflineChanges: false,
      });

      appendTelemetry(
        'OP_FLUSHED',
        `${opsToFlush.length} op(s) -> Rev ${res.serverRevision}` +
          (conflictsCount > 0 ? ` (${conflictsCount} conflict)` : ''),
        conflictsCount > 0 ? 'amber' : 'emerald'
      );
    } catch (err) {
      set({ syncing: false });
      appendTelemetry(
        'FLUSH_RETRY',
        err instanceof Error ? err.message : 'Sync flush deferred',
        'amber'
      );
    } finally {
      isFlushing = false;
    }
  },

  dispatchOperation: async (type, opts = {}, optimisticUpdater) => {
    const {
      caseId,
      deviceId,
      actor,
      isOffline,
      localRevision,
      workspaceState,
      appendTelemetry,
    } = get();

    const op: SyncOperation = {
      opId: makeOpId(deviceId),
      type,
      field: opts.field,
      value: opts.value,
      previousValue: opts.previousValue,
      yjsUpdateBase64: opts.yjsUpdateBase64,
      timestamp: new Date().toISOString(),
    };

    const nextState =
      workspaceState && optimisticUpdater
        ? optimisticUpdater(workspaceState)
        : workspaceState;

    if (nextState) {
      set({ workspaceState: nextState });
      await saveLocalSnapshot(deviceId, {
        caseId,
        state: nextState,
        lastKnownRevision: localRevision,
        lastActiveAt: new Date().toISOString(),
        hadOfflineChanges: isOffline,
      });
    }

    if (isOffline) {
      await enqueueLocalOp(deviceId, caseId, op);
      const updatedQueue = [...get().pendingOps, op];
      set({ pendingOps: updatedQueue });
      appendTelemetry(
        type === 'YJS_UPDATE' ? 'YJS_DELTA_QUEUED' : 'OP_QUEUED_OFFLINE',
        `${type}${opts.field ? ` (${opts.field})` : ''} buffered in IndexedDB`,
        'amber'
      );
      return;
    }

    set({ syncing: true });
    try {
      const res = await syncWorkspace(caseId, {
        deviceId,
        actor,
        baseRevision: localRevision,
        operations: [op],
      });

      if (res.state.yjsUpdatesBase64.length > 0 && onRemoteYjsHandler) {
        onRemoteYjsHandler(res.state.yjsUpdatesBase64);
      }

      const conflicted = res.outcomes.some((o) => o.outcome === 'CONFLICT');
      const quarantined = res.outcomes.some((o) => o.outcome === 'QUARANTINED');

      set((s) => ({
        syncing: false,
        workspaceState: res.state,
        serverRevision: res.serverRevision,
        localRevision: res.serverRevision,
        lastSyncAt: new Date().toISOString(),
        rejectedCount: s.rejectedCount + (quarantined ? 1 : 0),
        showConflictDialog: conflicted ? true : s.showConflictDialog,
      }));

      await saveLocalSnapshot(deviceId, {
        caseId,
        state: res.state,
        lastKnownRevision: res.serverRevision,
        lastActiveAt: new Date().toISOString(),
        hadOfflineChanges: false,
      });

      appendTelemetry(
        conflicted ? 'CONFLICT_DETECTED' : type === 'YJS_UPDATE' ? 'YJS_SYNCED' : 'STATE_SYNCED',
        `${type} -> Rev ${res.serverRevision}`,
        conflicted ? 'crimson' : 'emerald'
      );
    } catch {
      // Network failure fallback: queue locally just like offline mode
      await enqueueLocalOp(deviceId, caseId, op);
      set({
        syncing: false,
        pendingOps: [...get().pendingOps, op],
      });
      appendTelemetry('OP_QUEUED_FALLBACK', `${type} queued locally`, 'amber');
    }
  },

  setWorkflowStage: async (stage) => {
    await get().dispatchOperation(
      'SET_WORKFLOW_STAGE',
      { value: stage },
      (s) => ({ ...s, workflowStage: stage })
    );
  },

  toggleTransactionSelection: async (txnId) => {
    const cur = get().workspaceState;
    if (!cur) return;
    const exists = cur.selectedTransactionIds.includes(txnId);
    const nextIds = exists
      ? cur.selectedTransactionIds.filter((id) => id !== txnId)
      : [...cur.selectedTransactionIds, txnId];

    // Recompute selected transaction exposure dynamically from case transactions
    const fc = get().fraudCase;
    let selectedSum = cur.exposureCalculation.selectedTransactionExposureInr;
    if (fc) {
      selectedSum = fc.transactions
        .filter((t) => nextIds.includes(t.id))
        .reduce((acc, t) => acc + t.amountInr, 0);
    }

    await get().dispatchOperation(
      'SET_SELECTED_TRANSACTIONS',
      { value: nextIds },
      (s) => ({ ...s, selectedTransactionIds: nextIds })
    );

    if (fc) {
      const nextCalc: ExposureCalculation = {
        ...cur.exposureCalculation,
        selectedTransactionExposureInr: selectedSum,
        netCalculatedExposureInr: Math.max(
          0,
          selectedSum +
            cur.exposureCalculation.layeringExposureInr -
            cur.exposureCalculation.recoveryOffsetInr
        ),
      };
      await get().updateExposure(nextCalc);
    }
  },

  openTransactionDrawer: async (txnId) => {
    const cur = get().workspaceState;
    if (!cur) return;
    const expanded = txnId
      ? Array.from(new Set([...cur.expandedPanels, 'inspectionDrawer']))
      : cur.expandedPanels.filter((p) => p !== 'inspectionDrawer');

    await get().dispatchOperation(
      'SET_INSPECTED_TRANSACTION',
      { value: txnId },
      (s) => ({
        ...s,
        inspectedTransactionId: txnId,
        expandedPanels: expanded,
      })
    );
    await get().dispatchOperation(
      'SET_EXPANDED_PANELS',
      { value: expanded },
      (s) => ({ ...s, expandedPanels: expanded })
    );
  },

  toggleEvidenceSelection: async (evId) => {
    const cur = get().workspaceState;
    if (!cur) return;
    const exists = cur.selectedEvidenceIds.includes(evId);
    const next = exists
      ? cur.selectedEvidenceIds.filter((id) => id !== evId)
      : [...cur.selectedEvidenceIds, evId];
    await get().dispatchOperation(
      'SELECT_EVIDENCE',
      { value: next },
      (s) => ({ ...s, selectedEvidenceIds: next })
    );
  },

  updateFilters: async (filters) => {
    await get().dispatchOperation(
      'SET_FILTERS',
      { value: filters },
      (s) => ({ ...s, activeFilters: filters })
    );
  },

  togglePanel: async (panelId) => {
    const cur = get().workspaceState;
    if (!cur) return;
    const exists = cur.expandedPanels.includes(panelId);
    const next = exists
      ? cur.expandedPanels.filter((p) => p !== panelId)
      : [...cur.expandedPanels, panelId];
    await get().dispatchOperation(
      'SET_EXPANDED_PANELS',
      { value: next },
      (s) => ({ ...s, expandedPanels: next })
    );
  },

  updateScrollPosition: async (pos) => {
    await get().dispatchOperation(
      'SET_SCROLL_POSITION',
      { value: Math.round(pos) },
      (s) => ({ ...s, scrollPosition: Math.round(pos) })
    );
  },

  updateExposure: async (calc) => {
    const net = Math.max(
      0,
      calc.selectedTransactionExposureInr +
        calc.layeringExposureInr -
        calc.recoveryOffsetInr
    );
    const normalized: ExposureCalculation = {
      ...calc,
      netCalculatedExposureInr: net,
    };
    await get().dispatchOperation(
      'SET_EXPOSURE_CALC',
      { value: normalized },
      (s) => ({ ...s, exposureCalculation: normalized })
    );
  },

  updateEscalationDraft: async (partial) => {
    const cur = get().workspaceState;
    if (!cur) return;
    const merged: EscalationDraft = {
      ...cur.escalationDraft,
      ...partial,
    };
    let completed = 0;
    if (merged.reason.trim()) completed++;
    if (merged.supportingEvidenceIds.length > 0) completed++;
    if (merged.summary.trim() && merged.recommendedAction.trim()) completed++;
    if (merged.complianceReference.trim()) completed++;
    merged.completionPercentage = Math.round((completed / 4) * 100);

    await get().dispatchOperation(
      'SET_ESCALATION_DRAFT',
      { value: merged },
      (s) => ({ ...s, escalationDraft: merged })
    );
  },

  updateCaseField: async (field, value) => {
    const cur = get().workspaceState;
    if (!cur) return;
    const prev = field === 'assignedAnalyst' ? cur.assignedAnalyst : cur.caseStatus;
    await get().dispatchOperation(
      'UPDATE_FIELD',
      { field, value, previousValue: prev },
      (s) => ({
        ...s,
        assignedAnalyst: field === 'assignedAnalyst' ? value : s.assignedAnalyst,
        caseStatus: field === 'caseStatus' ? value : s.caseStatus,
      })
    );
  },

  sendYjsDelta: async (deltaBase64) => {
    await get().dispatchOperation('YJS_UPDATE', { yjsUpdateBase64: deltaBase64 });
  },

  resolveFieldConflict: async (conflictId, strategy, chosenValue) => {
    const { caseId, deviceId, actor, serverRevision, appendTelemetry } = get();
    set({ syncing: true });
    try {
      const updated = await resolveConflict(caseId, conflictId, {
        deviceId,
        actor,
        strategy,
        chosenValue,
        expectedServerRevision: serverRevision,
      });
      set({
        syncing: false,
        workspaceState: updated,
        serverRevision: updated.serverRevision,
        localRevision: updated.serverRevision,
        showConflictDialog: updated.conflicts.some((c) => c.status === 'PENDING_REVIEW'),
      });
      await saveLocalSnapshot(deviceId, {
        caseId,
        state: updated,
        lastKnownRevision: updated.serverRevision,
        lastActiveAt: new Date().toISOString(),
        hadOfflineChanges: false,
      });
      appendTelemetry(
        'CONFLICT_RESOLVED',
        `Resolved to '${chosenValue}' -> Rev ${updated.serverRevision}`,
        'emerald'
      );
    } catch (err) {
      set({ syncing: false });
      appendTelemetry(
        'CONFLICT_ERR',
        err instanceof Error ? err.message : 'Resolution validation failed',
        'crimson'
      );
    }
  },

  submitCurrentEscalation: async () => {
    const { caseId, deviceId, actor, workspaceState, isOffline, appendTelemetry } = get();
    if (!workspaceState) return { ok: false, message: 'Workspace not loaded' };
    if (isOffline) {
      await get().updateEscalationDraft({ status: 'PENDING_SUBMISSION' });
      appendTelemetry('ESCALATION_QUEUED', 'Escalation queued locally (offline)', 'amber');
      return { ok: true, message: 'Escalation saved locally as Pending Submission.' };
    }
    const res = await submitEscalation(caseId, {
      deviceId,
      actor,
      draft: workspaceState.escalationDraft,
    });
    set({
      workspaceState: res.state,
      serverRevision: res.state.serverRevision,
      localRevision: res.state.serverRevision,
    });
    appendTelemetry('ESCALATION_SUBMITTED', `Rev ${res.state.serverRevision}`, 'blue');
    return { ok: res.accepted, message: res.message };
  },

  approveCurrentEscalation: async () => {
    const { caseId, deviceId, actor, workspaceState, isOffline, appendTelemetry } = get();
    if (!workspaceState) return { ok: false, message: 'Workspace not loaded' };
    if (isOffline) {
      await get().dispatchOperation('APPROVE_ESCALATION', {
        value: workspaceState.escalationDraft,
      });
      return { ok: false, message: 'Queued offline — backend authorization required on reconnect.' };
    }
    const { status, data } = await approveEscalation(caseId, {
      deviceId,
      actor,
      draft: workspaceState.escalationDraft,
    });
    set((s) => ({
      workspaceState: data.state,
      serverRevision: data.state.serverRevision,
      localRevision: data.state.serverRevision,
      rejectedCount: status === 403 ? s.rejectedCount + 1 : s.rejectedCount,
    }));
    await get().refreshPermissions();
    appendTelemetry(
      status === 403 ? 'APPROVAL_REJECTED_403' : 'ESCALATION_APPROVED',
      data.message,
      status === 403 ? 'crimson' : 'emerald'
    );
    return { ok: data.accepted, message: data.message };
  },

  revokeCurrentPermission: async () => {
    const { actor, caseId, appendTelemetry } = get();
    const updated = await revokePermissions(
      actor,
      caseId,
      'Approval authority revoked by Risk Governance Policy (Dual-Control Review).'
    );
    set({ permissionStatus: updated });
    appendTelemetry('PERMISSION_REVOKED', `${actor} -> ${updated.role}`, 'crimson');
  },

  restoreCurrentPermission: async () => {
    const { actor, caseId, appendTelemetry } = get();
    const updated = await restorePermissions(actor, caseId);
    set({ permissionStatus: updated });
    appendTelemetry('PERMISSION_RESTORED', `${actor} -> ${updated.role}`, 'emerald');
  },

  refreshPermissions: async () => {
    const { actor } = get();
    const perm = await fetchPermissions(actor);
    set({ permissionStatus: perm });
  },

  triggerReconstructionCheck: async () => {
    const { caseId, deviceId, actor, localRevision, pendingOps, appendTelemetry } = get();
    const localSnap = await getLocalSnapshot(deviceId, caseId);
    const recon = await reconstructWorkspace(caseId, {
      deviceId,
      actor,
      lastKnownRevision: localRevision,
      localPendingCount: pendingOps.length,
      hadOfflineChanges: true,
      lastActiveAt: localSnap?.lastActiveAt ?? null,
    });
    if (recon.state.yjsUpdatesBase64.length > 0 && onRemoteYjsHandler) {
      onRemoteYjsHandler(recon.state.yjsUpdatesBase64);
    }
    set((s) => ({
      reconstructionBriefing: recon,
      showBriefing: recon.showBriefing,
      workspaceState: recon.state,
      permissionStatus: recon.permissionStatus,
      serverRevision: recon.state.serverRevision,
      localRevision: recon.state.serverRevision,
      recoveredCount: s.recoveredCount + 1,
    }));
    appendTelemetry(
      'SMART_HANDOFF',
      `Reconstructed Rev ${recon.fromRevision} -> Rev ${recon.toRevision}`,
      'blue'
    );
  },
}));

function connectWebSocket(
  caseId: string,
  deviceId: DeviceId,
  get: () => WorkspaceStore,
  set: (partial: Partial<WorkspaceStore> | ((s: WorkspaceStore) => Partial<WorkspaceStore>)) => void
) {
  if (typeof window === 'undefined') return;
  if (get().isOffline) return;

  if (activeWs) {
    activeWs.close();
    activeWs = null;
  }

  try {
    const ws = new WebSocket(`${getWsBaseUrl()}/ws/workspace/${caseId}?deviceId=${deviceId}`);
    activeWs = ws;

    ws.onopen = () => {
      if (wsReconnectTimer) {
        clearTimeout(wsReconnectTimer);
        wsReconnectTimer = null;
      }
      set({ wsStatus: 'CONNECTED' });
      get().appendTelemetry('WS_CONNECTED', `Subscribed to ${caseId}`, 'emerald');
    };

    ws.onerror = () => {
      if (!get().isOffline) {
        get().appendTelemetry('WS_ERROR', 'WebSocket transport error; will retry', 'amber');
      }
    };

    ws.onclose = () => {
      if (!get().isOffline) {
        set({ wsStatus: 'DISCONNECTED' });
        if (!wsReconnectTimer) {
          wsReconnectTimer = setTimeout(() => {
            wsReconnectTimer = null;
            if (!get().isOffline && get().caseId === caseId && get().deviceId === deviceId) {
              connectWebSocket(caseId, deviceId, get, set);
            }
          }, 3000);
        }
      }
    };

    ws.onmessage = (event) => {
      if (get().isOffline) return;
      try {
        const msg = JSON.parse(event.data as string) as {
          type: string;
          payload: Record<string, unknown>;
        };

        if (msg.type === 'WORKSPACE_SYNCED') {
          const payload = msg.payload as {
            deviceId: string;
            serverRevision: number;
            newYjsUpdates?: string[];
            state: WorkspaceState;
          };
          if (payload.deviceId === get().deviceId) return;

          if (payload.newYjsUpdates && payload.newYjsUpdates.length > 0 && onRemoteYjsHandler) {
            onRemoteYjsHandler(payload.newYjsUpdates);
          } else if (payload.state?.yjsUpdatesBase64?.length > 0 && onRemoteYjsHandler) {
            onRemoteYjsHandler(payload.state.yjsUpdatesBase64);
          }

          set({
            workspaceState: payload.state,
            serverRevision: payload.serverRevision,
            localRevision: payload.serverRevision,
            lastSyncAt: new Date().toISOString(),
            remoteUpdateBanner: `Live remote update merged from ${payload.deviceId} (Rev ${payload.serverRevision})`,
          });
          get().appendTelemetry(
            'REMOTE_WS_MERGE',
            `Merged update from ${payload.deviceId} (Rev ${payload.serverRevision})`,
            'blue'
          );
        } else if (msg.type === 'CONFLICT_RESOLVED') {
          const payload = msg.payload as { state: WorkspaceState };
          set({
            workspaceState: payload.state,
            serverRevision: payload.state.serverRevision,
            localRevision: payload.state.serverRevision,
            showConflictDialog: false,
          });
        } else if (msg.type === 'PERMISSION_CHANGED') {
          set({ permissionStatus: msg.payload as unknown as PermissionStatus });
          get().appendTelemetry('PERMISSION_PUSH', 'Policy state updated from server', 'amber');
        } else if (msg.type === 'PERMISSION_DENIED') {
          const payload = msg.payload as { state?: WorkspaceState };
          if (payload.state) {
            set({ workspaceState: payload.state });
          }
        }
      } catch {
        // Ignore malformed WS message
      }
    };
  } catch {
    set({ wsStatus: 'DISCONNECTED' });
  }
}
