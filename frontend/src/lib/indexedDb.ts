import { openDB, type IDBPDatabase } from 'idb';
import type { DeviceId, SyncOperation, WorkspaceState } from '@/types/statesync';

export interface LocalWorkspaceSnapshot {
  caseId: string;
  state: WorkspaceState;
  lastKnownRevision: number;
  lastActiveAt: string;
  hadOfflineChanges: boolean;
}

export interface QueuedSyncOpRecord {
  opId: string;
  caseId: string;
  operation: SyncOperation;
  createdAt: string;
}

const DB_VERSION = 1;

function getDbName(deviceId: DeviceId): string {
  return `statesync-db-${deviceId}`;
}

async function openDeviceDb(deviceId: DeviceId): Promise<IDBPDatabase> {
  return openDB(getDbName(deviceId), DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'caseId' });
      }
      if (!db.objectStoreNames.contains('pendingOps')) {
        const store = db.createObjectStore('pendingOps', { keyPath: 'opId' });
        store.createIndex('byCaseId', 'caseId', { unique: false });
      }
    },
  });
}

export async function getLocalSnapshot(
  deviceId: DeviceId,
  caseId: string
): Promise<LocalWorkspaceSnapshot | null> {
  if (typeof window === 'undefined') return null;
  const db = await openDeviceDb(deviceId);
  const res = await db.get('snapshots', caseId);
  return (res as LocalWorkspaceSnapshot | undefined) ?? null;
}

export async function saveLocalSnapshot(
  deviceId: DeviceId,
  snapshot: LocalWorkspaceSnapshot
): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await openDeviceDb(deviceId);
  await db.put('snapshots', snapshot);
}

export async function enqueueLocalOp(
  deviceId: DeviceId,
  caseId: string,
  operation: SyncOperation
): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await openDeviceDb(deviceId);
  const record: QueuedSyncOpRecord = {
    opId: operation.opId,
    caseId,
    operation,
    createdAt: new Date().toISOString(),
  };
  await db.put('pendingOps', record);
}

export async function getPendingOps(
  deviceId: DeviceId,
  caseId: string
): Promise<SyncOperation[]> {
  if (typeof window === 'undefined') return [];
  const db = await openDeviceDb(deviceId);
  const records = (await db.getAllFromIndex('pendingOps', 'byCaseId', caseId)) as QueuedSyncOpRecord[];
  records.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return records.map((r) => r.operation);
}

export async function clearPendingOps(
  deviceId: DeviceId,
  opIds: string[]
): Promise<void> {
  if (typeof window === 'undefined' || opIds.length === 0) return;
  const db = await openDeviceDb(deviceId);
  const tx = db.transaction('pendingOps', 'readwrite');
  for (const id of opIds) {
    await tx.store.delete(id);
  }
  await tx.done;
}

export async function listAllDeviceSnapshots(
  deviceId: DeviceId
): Promise<LocalWorkspaceSnapshot[]> {
  if (typeof window === 'undefined') return [];
  const db = await openDeviceDb(deviceId);
  return (await db.getAll('snapshots')) as LocalWorkspaceSnapshot[];
}
