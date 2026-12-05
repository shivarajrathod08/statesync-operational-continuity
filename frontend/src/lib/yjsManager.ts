import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import type { DeviceId } from '@/types/statesync';

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface YjsWorkspaceHandle {
  doc: Y.Doc;
  text: Y.Text;
  persistence: IndexeddbPersistence;
  applyRemoteUpdates: (updatesBase64: string[]) => void;
  setLocalText: (nextValue: string) => void;
  insertSnippet: (snippet: string) => void;
  getTextValue: () => string;
  destroy: () => void;
}

export function createYjsWorkspace(
  caseId: string,
  deviceId: DeviceId,
  onLocalDelta: (updateBase64: string, fullText: string) => void,
  onTextChange: (fullText: string, origin: unknown) => void
): YjsWorkspaceHandle {
  const doc = new Y.Doc();
  const text = doc.getText('investigationNotes');
  const dbName = `statesync-yjs-${caseId}-${deviceId}`;
  const persistence = new IndexeddbPersistence(dbName, doc);

  const updateHandler = (update: Uint8Array, origin: unknown) => {
    if (origin !== 'remote' && origin !== persistence && origin !== 'seed') {
      const b64 = uint8ToBase64(update);
      onLocalDelta(b64, text.toString());
    }
  };

  const textObserver = (event: Y.YTextEvent) => {
    onTextChange(text.toString(), event.transaction.origin);
  };

  doc.on('update', updateHandler);
  text.observe(textObserver);

  return {
    doc,
    text,
    persistence,
    applyRemoteUpdates(updatesBase64: string[]) {
      if (!updatesBase64 || updatesBase64.length === 0) return;
      doc.transact(() => {
        for (const b64 of updatesBase64) {
          if (!b64) continue;
          try {
            Y.applyUpdate(doc, base64ToUint8(b64), 'remote');
          } catch {
            // Ignore malformed delta
          }
        }
      }, 'remote');
    },
    setLocalText(nextValue: string) {
      const current = text.toString();
      if (current === nextValue) return;
      // Compute minimal prefix/suffix diff to preserve concurrent CRDT edits cleanly
      let prefix = 0;
      const minLen = Math.min(current.length, nextValue.length);
      while (prefix < minLen && current[prefix] === nextValue[prefix]) {
        prefix++;
      }
      let currentEnd = current.length;
      let nextEnd = nextValue.length;
      while (
        currentEnd > prefix &&
        nextEnd > prefix &&
        current[currentEnd - 1] === nextValue[nextEnd - 1]
      ) {
        currentEnd--;
        nextEnd--;
      }
      doc.transact(() => {
        if (currentEnd > prefix) {
          text.delete(prefix, currentEnd - prefix);
        }
        if (nextEnd > prefix) {
          text.insert(prefix, nextValue.slice(prefix, nextEnd));
        }
      }, 'local-editor');
    },
    insertSnippet(snippet: string) {
      doc.transact(() => {
        const cur = text.toString();
        const prefix = cur.length > 0 && !cur.endsWith('\n') ? '\n' : '';
        text.insert(cur.length, prefix + snippet);
      }, 'local-editor');
    },
    getTextValue() {
      return text.toString();
    },
    destroy() {
      text.unobserve(textObserver);
      doc.off('update', updateHandler);
      void persistence.destroy();
      doc.destroy();
    },
  };
}
