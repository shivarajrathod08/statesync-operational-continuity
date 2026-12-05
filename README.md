# StateSync Web

**Your work never loses its place.**

StateSync is an Enterprise Operational Continuity Platform built for FinTech Fraud & Transaction Investigation teams (`SNH-WD-01 — Websites That Resume Themselves`). It preserves, reconstructs, reconciles, and resumes an analyst's operational workspace across devices, sessions, offline intervals, and policy changes:

**REMEMBER → RECONSTRUCT → RECONCILE → RESUME**

---

## Architecture Overview

StateSync combines a Next.js App Router frontend with local IndexedDB + Yjs CRDT persistence and a Spring Boot synchronization, reconstruction, and audit backend.

### Backend (`/backend`)
- **Framework**: Spring Boot 3.4.5 (Java 21 target), Spring Data JPA (H2 in-memory database), and WebSockets (`/ws/workspace/{caseId}`).
- **Key Services & Endpoints**:
  - `CaseCatalogService` (`/api/cases`, `/api/cases/{caseId}`): Seeded FinTech fraud investigation cases (`FRD-4821` through `FRD-4791`) with flagged transactions, evidence items, and automated risk signals.
  - `WorkspaceSyncService` (`/api/workspaces/{caseId}`, `/sync`, `/reconstruct`, `/conflicts/{conflictId}/resolve`, `/escalation/submit`, `/escalation/approve`): Tracks server revisions, persists Yjs CRDT deltas, detects field-level conflicts, quarantines unauthorized commands, and builds Smart Handoff reconstruction briefings.
  - `PermissionService` (`/api/permissions`, `/revoke`, `/restore`): Enforces RBAC approval permissions (`ROLE_SENIOR_APPROVER_L3` vs `ROLE_ANALYST_L2_RESTRICTED`) and blocks unauthorized approval attempts with HTTP `403`.
  - `AuditService` (`/api/activity`): Persists chronological operational and synchronization audit events.
  - `WorkspaceWebSocketHandler` (`/ws/workspace/{caseId}`): Broadcasts live workspace sync, permission, and conflict events across connected devices.

### Frontend (`/frontend`)
- **Framework**: Next.js 15 App Router, TypeScript, Tailwind CSS, Zustand, Yjs (`yjs` + `y-indexeddb`), IndexedDB (`idb`), and Lucide React.
- **Core Persistence & Sync Engine**:
  - `src/lib/indexedDb.ts`: Isolates device snapshots and offline queued operations per device (`statesync-db-device-A` and `statesync-db-device-B`).
  - `src/lib/yjsManager.ts`: Maintains a `Y.Doc` (`Y.Text('investigationNotes')`) per `(caseId, deviceId)` backed by `y-indexeddb`, generating Base64 CRDT deltas for server sync and cross-device merging.
  - `src/store/useWorkspaceStore.ts`: Coordinates optimistic local state, simulated offline queueing, automatic reconnect flushing, WebSocket updates, Smart Handoff reconstruction, and RBAC permission checks.
- **Routes**:
  - `/` — Investigation Overview (summary metrics, filterable case queue, recent activity feed).
  - `/workspace/[caseId]` — 4-stage investigation workbench (`Triage`, `Deep Dive`, `Evidence Scratchpad`, `Escalation`), Smart Handoff overlay, Conflict Resolution dialog, and Restricted Mode banner.
  - `/activity` — Chronological operational & sync audit history.
  - `/workspaces` — My Workspaces directory showing per-device IndexedDB cache status.
  - `/settings` — Device persistence profile, endpoint configuration, and permission simulation controls.

---

## Local Setup & Startup

### Prerequisites
- Java 21+ (verified with JDK 23.0.1)
- Maven 3.9+
- Node.js 20+ & npm

### 1. Start the Backend (Port 8080)
```powershell
cd d:\SpectoV\backend
mvn spring-boot:run
```
*(If `mvn` is not on your system `PATH`, invoke your local Maven `mvn.cmd` binary directly.)*

### 2. Start the Frontend (Port 3000)
```powershell
cd d:\SpectoV\frontend
npm install
npm run dev
```

### 3. Open the Workspace
- **Overview**: `http://localhost:3000/`
- **Device A Workspace**: `http://localhost:3000/workspace/fraud-case-4821?device=device-A`
- **Device B Workspace**: `http://localhost:3000/workspace/fraud-case-4821?device=device-B`

---

## Automated Build & Test Checks

- **Backend** (`mvn clean compile` and `mvn test`): 17 source files compiled cleanly; `WorkspaceSyncServiceTests` passed (`Tests run: 3, Failures: 0, Errors: 0, Skipped: 0`).
- **Frontend** (`npm run build`): Next.js 15.1.6 production build, TypeScript validation, and ESLint checks succeeded across all 7 app routes.

---

## Functional Verification & Testing

A complete local functional walkthrough of StateSync Web was performed and verified directly through the application UI and the built-in Demo & Telemetry Console. *(Note: All checks below were verified locally; production deployment has not been performed.)*

### Verified Walkthrough Coverage
- **Dashboard & Investigation Workspace**: Verified `/` Investigation Overview metrics, case queue filtering, and opening `FRD-4821` (`/workspace/fraud-case-4821`).
- **Device A / Device B Switching & Isolated IndexedDB Storage**: Verified switching between `device-A` and `device-B` with distinct per-device IndexedDB databases (`statesync-db-device-A` and `statesync-db-device-B`) and separate Yjs IndexedDB stores.
- **Offline Mode & WebSocket Connectivity**: Verified toggling the simulated offline network gate (`OFFLINE MODE: ON / OFF`) and observing live WebSocket connection state transitions (`CONNECTED` / `PAUSED`) in the header sync indicator and Telemetry Console.
- **Smart Handoff & Cross-Device Workspace Reconstruction**: Verified cross-device handoff triggering the Smart Handoff briefing modal with **7/7 state elements restored** (workflow stage, selected transactions, Yjs investigation notes, active filters, expanded panels, temporary exposure calculation, and scroll position).
- **Offline Notes & Evidence Edits**: Verified editing Yjs investigation notes and toggling evidence items while offline, with local state persisted in IndexedDB.
- **Offline Operation Queue & Reconnection Flushing**: Verified queuing operations offline and reconnecting to flush queued updates automatically (**2 operations flushed; Pending Ops: 0**).
- **Investigation Notes & Evidence Preservation**: Verified that investigation notes, selected transactions, linked evidence, and workflow context remained intact across offline transitions, device handoffs, and permission state changes.
- **RBAC Permission Revocation & Restoration**: Verified revoking approval permission (`ROLE_ANALYST_L2_RESTRICTED`) and restoring full approval permission (`ROLE_SENIOR_APPROVER_L3`) via the Telemetry Console and Settings controls.
- **Unauthorized Approval Blocking & Command Quarantine**: Verified that attempting escalation approval while permissions were revoked was rejected by the backend with **HTTP 403**, surfaced the Restricted Access banner, and quarantined the sensitive approval command without losing draft notes or evidence. *(No approval execution was completed during the walkthrough.)*
- **Smart Handoff Briefing & Workspace Restoration**: Verified resuming directly back into the reconstructed `FRD-4821` workspace from the Smart Handoff briefing.
- **Activity History Audit Trail**: Verified chronological logging on `/activity` with timestamps, event types, actors, devices, revisions, and sync/rejection statuses.
- **My Workspaces & Cache Status**: Verified `/workspaces` displaying device-specific IndexedDB cache metadata alongside server case status.

*(Scope note: Concurrent multi-user conflict resolution was not exercised during this UI walkthrough; `Conflicted Operations` remained `0` throughout.)*

### Final Verified State
- **Device**: `device-B`
- **Connection**: `Online / Synced`
- **Local Revision**: `5`
- **Server Revision**: `5`
- **Pending Operations**: `0`
- **Conflicted Operations**: `0`
- **Rejected Operations**: `2` (unauthorized approval attempts)
- **RBAC Role**: `ROLE_SENIOR_APPROVER_L3`
- **Permissions**: `WRITE + APPROVE`
- **FRD-4821**: Recovered and available to resume
