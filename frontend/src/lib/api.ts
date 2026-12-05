import { getApiBaseUrl } from './format';
import type {
  AuditEvent,
  DeviceId,
  EscalationActionResponse,
  EscalationDraft,
  FraudCase,
  PermissionStatus,
  ReconstructionResponse,
  SyncOperation,
  SyncResponse,
  WorkspaceState,
} from '@/types/statesync';

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function fetchCases(): Promise<FraudCase[]> {
  return apiJson<FraudCase[]>('/api/cases');
}

export async function fetchCase(caseId: string): Promise<FraudCase> {
  return apiJson<FraudCase>(`/api/cases/${encodeURIComponent(caseId)}`);
}

export async function fetchWorkspace(caseId: string): Promise<WorkspaceState> {
  return apiJson<WorkspaceState>(`/api/workspaces/${encodeURIComponent(caseId)}`);
}

export async function syncWorkspace(
  caseId: string,
  payload: {
    deviceId: DeviceId;
    actor: string;
    baseRevision: number;
    operations: SyncOperation[];
  }
): Promise<SyncResponse> {
  return apiJson<SyncResponse>(`/api/workspaces/${encodeURIComponent(caseId)}/sync`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function reconstructWorkspace(
  caseId: string,
  payload: {
    deviceId: DeviceId;
    actor: string;
    lastKnownRevision: number;
    localPendingCount: number;
    hadOfflineChanges: boolean;
    lastActiveAt: string | null;
  }
): Promise<ReconstructionResponse> {
  return apiJson<ReconstructionResponse>(`/api/workspaces/${encodeURIComponent(caseId)}/reconstruct`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function resolveConflict(
  caseId: string,
  conflictId: string,
  payload: {
    deviceId: DeviceId;
    actor: string;
    strategy: 'KEEP_SERVER' | 'USE_LOCAL' | 'SELECT_ALTERNATIVE';
    chosenValue: string;
    expectedServerRevision: number;
  }
): Promise<WorkspaceState> {
  return apiJson<WorkspaceState>(
    `/api/workspaces/${encodeURIComponent(caseId)}/conflicts/${encodeURIComponent(conflictId)}/resolve`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function submitEscalation(
  caseId: string,
  payload: { deviceId: DeviceId; actor: string; draft: EscalationDraft }
): Promise<EscalationActionResponse> {
  return apiJson<EscalationActionResponse>(
    `/api/workspaces/${encodeURIComponent(caseId)}/escalation/submit`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function approveEscalation(
  caseId: string,
  payload: { deviceId: DeviceId; actor: string; draft: EscalationDraft }
): Promise<{ status: number; data: EscalationActionResponse }> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/workspaces/${encodeURIComponent(caseId)}/escalation/approve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  const data = (await res.json()) as EscalationActionResponse;
  return { status: res.status, data };
}

export async function fetchPermissions(actor: string): Promise<PermissionStatus> {
  return apiJson<PermissionStatus>(`/api/permissions?actor=${encodeURIComponent(actor)}`);
}

export async function revokePermissions(
  actor: string,
  caseId: string,
  reason?: string
): Promise<PermissionStatus> {
  return apiJson<PermissionStatus>('/api/permissions/revoke', {
    method: 'POST',
    body: JSON.stringify({ actor, caseId, reason }),
  });
}

export async function restorePermissions(
  actor: string,
  caseId: string
): Promise<PermissionStatus> {
  return apiJson<PermissionStatus>('/api/permissions/restore', {
    method: 'POST',
    body: JSON.stringify({ actor, caseId }),
  });
}

export async function fetchActivity(caseId?: string): Promise<AuditEvent[]> {
  const q = caseId ? `?caseId=${encodeURIComponent(caseId)}` : '';
  return apiJson<AuditEvent[]>(`/api/activity${q}`);
}

export async function postAuditEvent(event: Partial<AuditEvent>): Promise<AuditEvent> {
  return apiJson<AuditEvent>('/api/activity', {
    method: 'POST',
    body: JSON.stringify(event),
  });
}
