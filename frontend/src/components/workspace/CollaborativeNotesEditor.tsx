'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Flag,
  HardDrive,
  List,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  createYjsWorkspace,
  type YjsWorkspaceHandle,
} from '@/lib/yjsManager';
import { formatTimeIst } from '@/lib/format';
import { registerRemoteYjsCallback } from '@/store/useWorkspaceStore';
import type { DeviceId } from '@/types/statesync';

interface CollaborativeNotesEditorProps {
  caseId: string;
  deviceId: DeviceId;
  initialServerYjsUpdates: string[];
  isOffline: boolean;
  pendingCount: number;
  lastModifiedDevice: string;
  onSendYjsDelta: (deltaBase64: string) => Promise<void>;
}

const DEFAULT_NOTE =
  'Multiple transfers detected between related accounts. Transaction timing and beneficiary overlap indicate suspicious activity.';

export function CollaborativeNotesEditor({
  caseId,
  deviceId,
  initialServerYjsUpdates,
  isOffline,
  pendingCount,
  lastModifiedDevice,
  onSendYjsDelta,
}: CollaborativeNotesEditorProps) {
  const [noteText, setNoteText] = useState<string>('');
  const [idbReady, setIdbReady] = useState<boolean>(false);
  const [remoteHighlight, setRemoteHighlight] = useState<boolean>(false);
  const yjsRef = useRef<YjsWorkspaceHandle | null>(null);

  useEffect(() => {
    const handle = createYjsWorkspace(
      caseId,
      deviceId,
      (deltaB64) => {
        void onSendYjsDelta(deltaB64);
      },
      (fullText, origin) => {
        setNoteText(fullText);
        if (origin === 'remote') {
          setRemoteHighlight(true);
          setTimeout(() => setRemoteHighlight(false), 2200);
        }
      }
    );
    yjsRef.current = handle;

    registerRemoteYjsCallback((updates) => {
      handle.applyRemoteUpdates(updates);
      setNoteText(handle.getTextValue());
    });

    handle.persistence.once('synced', () => {
      setIdbReady(true);
      if (initialServerYjsUpdates.length > 0) {
        handle.applyRemoteUpdates(initialServerYjsUpdates);
      }
      if (handle.getTextValue().trim().length === 0) {
        handle.doc.transact(() => {
          handle.text.insert(0, DEFAULT_NOTE);
        }, 'seed');
      }
      setNoteText(handle.getTextValue());
    });

    return () => {
      registerRemoteYjsCallback(null);
      handle.destroy();
      yjsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, deviceId]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNoteText(val);
    yjsRef.current?.setLocalText(val);
  };

  const insertTimestamp = () => {
    const ts = formatTimeIst(new Date().toISOString());
    yjsRef.current?.insertSnippet(`[${ts} • ${deviceId}] `);
  };

  const insertBullet = () => {
    yjsRef.current?.insertSnippet('• ');
  };

  const insertFlag = () => {
    yjsRef.current?.insertSnippet(
      `[FLAG • ${deviceId}] Verified layering correlation across TXN-9041 and TXN-9042.`
    );
  };

  return (
    <div className="bg-surface border border-hairline rounded-lg shadow-card flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
            Collaborative Investigation Notes (Yjs CRDT)
          </h3>
          <p className="text-[11px] text-ink-secondary mt-0.5">
            Real-time CRDT text state persisted per device in IndexedDB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-sync-emeraldBg text-sync-emerald border border-sync-emeraldBorder">
            <HardDrive className="w-3 h-3" />
            {idbReady ? 'Local draft saved (IndexedDB)' : 'Loading IndexedDB...'}
          </span>

          {isOffline || pendingCount > 0 ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-sync-amberBg text-sync-amber border border-sync-amberBorder font-mono-tabular">
              <RefreshCw className="w-3 h-3" />
              Pending sync: {pendingCount} op(s)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-brand-tint text-brand border border-brand-border">
              <Users className="w-3 h-3" />
              {remoteHighlight
                ? 'Remote CRDT delta merged'
                : `Last synced: ${lastModifiedDevice}`}
            </span>
          )}
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="px-4 py-2 border-b border-hairline bg-mutedSurface/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={insertTimestamp}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-surface border border-hairline text-ink-primary hover:border-brand hover:text-brand transition-colors"
          >
            <Clock className="w-3 h-3" />
            <span>Insert Timestamp</span>
          </button>
          <button
            type="button"
            onClick={insertBullet}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-surface border border-hairline text-ink-primary hover:border-brand hover:text-brand transition-colors"
          >
            <List className="w-3 h-3" />
            <span>Bullet Point</span>
          </button>
          <button
            type="button"
            onClick={insertFlag}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-surface border border-hairline text-ink-primary hover:border-brand hover:text-brand transition-colors"
          >
            <Flag className="w-3 h-3 text-sync-crimson" />
            <span>Flag Finding</span>
          </button>
        </div>

        <span className="text-[11px] font-mono-tabular text-ink-secondary">
          {noteText.length} chars • Y.Text(&quot;investigationNotes&quot;)
        </span>
      </div>

      {/* Textarea */}
      <div className="p-4 flex-1 flex flex-col">
        <textarea
          aria-label="Collaborative investigation notes"
          value={noteText}
          onChange={handleChange}
          rows={11}
          placeholder="Document transaction timing anomalies, beneficiary overlaps, and corroborating evidence..."
          className={`w-full flex-1 min-h-[240px] p-3.5 text-sm leading-relaxed text-ink-primary bg-mutedSurface/40 border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-colors ${
            remoteHighlight ? 'border-brand ring-2 ring-brand/20' : 'border-hairline'
          }`}
        />
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-secondary">
          <span>
            Edits made while offline merge conflict-free via Yjs CRDT on reconnect.
          </span>
          <span className="font-mono-tabular">DB: statesync-yjs-{caseId}-{deviceId}</span>
        </div>
      </div>
    </div>
  );
}
