# StateSync — Operational Continuity

**Your work never loses its place.**

StateSync is an Enterprise Operational Continuity Platform for FinTech Fraud & Transaction Investigation teams (`SNH-WD-01 — Websites That Resume Themselves`). It remembers, reconstructs, reconciles, and resumes an analyst's operational workspace across devices, offline intervals, and RBAC policy changes:

**REMEMBER → RECONSTRUCT → RECONCILE → RESUME**

---

## 1. Project Overview

Modern enterprise workflows span multiple steps, open drawers, active filters, half-completed forms, and collaborative investigation notes. StateSync treats the operational workspace itself as a first-class distributed state machine rather than ephemeral browser memory, allowing fraud analysts to move seamlessly between devices or recover from network drops without losing work.

---

## 2. Problem Statement

Financial crime investigators frequently lose operational context when switching workstations, experiencing transient network outages, or encountering mid-session permission changes:
- Refreshing or changing devices discards selected transactions, open inspection drawers, active filters, and scroll position.
- Offline edits to notes or calculations are lost or overwrite concurrent remote updates blindly.
- Mid-session RBAC changes (such as approval revocation) often crash the UI or discard unsaved investigation drafts instead of safely preserving authorized context and quarantining restricted commands.

---

## 3. Solution — StateSync

StateSync persists workspace state across two complementary layers:
1. **Device-Local Continuity (`IndexedDB` + `Yjs CRDT`)**: Each browser device (`device-A`, `device-B`) maintains isolated IndexedDB snapshots, an offline operation queue, and a local `Y.Doc` (`y-indexeddb`) for conflict-free investigation notes.
2. **Server Reconciliation & Policy Enforcement (`Spring Boot` + `WebSocket`)**: Reconnecting clients flush queued operations idempotently, merge Yjs CRDT deltas, detect concurrent business-field conflicts for explicit confirmation, enforce server-side RBAC permissions (quarantining unauthorized commands with HTTP `403`), and present a **Smart Handoff Briefing** summarizing everything restored and changed.

---

## 4. Key Features

- **4-Stage Investigation Workbench (`/workspace/[caseId]`)**: `Triage` → `Deep Dive` (with interactive SVG Transaction Relationship Graph and Inspection Drawer) → `Evidence Scratchpad` (3-column evidence repository, Yjs collaborative notes, and live INR Exposure Calculator) → `Escalation`.
- **Smart Handoff Recovery Briefing**: Cross-device reconstruction modal summarizing 7/7 restored workspace elements, remote/merged updates since last session, and recommended next actions.
- **Per-Device Local Persistence**: Separate IndexedDB stores (`statesync-db-device-A`, `statesync-db-device-B`, and `statesync-yjs-{caseId}-{deviceId}`).
- **Simulated Offline Mode & Auto-Flush**: Built-in network gate toggle in the Demo & Telemetry Console queues operations offline and automatically flushes and reconciles upon reconnect.
- **Server-Side RBAC & Command Quarantine**: Revoking approval permission transitions the analyst to `ROLE_ANALYST_L2_RESTRICTED`, surfaces a Restricted Access continuity banner, and enforces HTTP `403` + command quarantine (`CMD-4821-APPROVE`) on approval attempts while preserving all notes and evidence.
- **Conflict Detection & Audit Trail**: Revision-tracked business fields (`assignedAnalyst`, `caseStatus`) and a chronological operational audit stream (`/activity`).

---

## 5. Technology Stack

- **Frontend**: Next.js 15.1.6 (App Router), React 19, TypeScript, Tailwind CSS, Zustand, Yjs (`yjs`, `y-indexeddb`), IndexedDB (`idb`), Lucide React.
- **Backend**: Spring Boot 3.4.5 (Java 21 target), Spring Web, Spring WebSocket, Spring Data JPA, H2 In-Memory Database (`2.3.232`).
- **Tooling & Testing**: JUnit 5, Spring MockMvc, Maven, ESLint (`eslint-config-next`), TypeScript (`tsc --noEmit`).

---

## 6. System Architecture

```mermaid
flowchart LR
  subgraph ClientA["Browser Tab A (device-A)"]
    UIA["Next.js App Router UI + Zustand"]
    IDBA["IndexedDB (statesync-db-device-A)"]
    YJSA["Yjs Doc + y-indexeddb"]
    UIA <--> IDBA
    UIA <--> YJSA
  end

  subgraph ClientB["Browser Tab B (device-B)"]
    UIB["Next.js App Router UI + Zustand"]
    IDBB["IndexedDB (statesync-db-device-B)"]
    YJSB["Yjs Doc + y-indexeddb"]
    UIB <--> IDBB
    UIB <--> YJSB
  end

  subgraph Backend["Spring Boot Backend (:8080)"]
    REST["REST Controllers (/api/cases, /api/workspaces, /api/permissions, /api/activity)"]
    WS["WebSocket Handler (/ws/workspace/{caseId})"]
    SYNC["WorkspaceSyncService + PermissionService + AuditService"]
    H2[("H2 In-Memory DB (jdbc:h2:mem:statesync)")]
    REST --> SYNC
    WS <--> SYNC
    SYNC --> H2
  end

  UIA <-->|"HTTP + WS"| REST
  UIA <-->|"Live Deltas"| WS
  UIB <-->|"HTTP + WS"| REST
  UIB <-->|"Live Deltas"| WS
```

---

## 7. Core Workflows

1. **Triage & Deep Dive**: Analysts review flagged fraud cases (`FRD-4821`), select transactions (`TXN-9041`, `TXN-9042`), inspect relationships in the SVG graph and drawer, and persist filters/drawer panels.
2. **Offline Scratchpad Editing**: Analysts toggle `OFFLINE MODE: ON`, attach evidence (`EV-104`), and edit Yjs CRDT investigation notes—persisted locally in IndexedDB with pending operation counts shown in the header and Telemetry Console.
3. **Reconnect, Flush & Smart Handoff**: Turning `OFFLINE MODE: OFF` reconnects the WebSocket, flushes queued operations to the Spring Boot backend, and triggers the Smart Handoff modal (`7/7 Restored`).
4. **RBAC Revocation & Quarantine**: Revoking approval permission updates policy to `ROLE_ANALYST_L2_RESTRICTED`; attempting approval returns HTTP `403`, displays the Restricted Access notice, and quarantines `CMD-4821-APPROVE` while preserving notes and evidence. Restoring permission returns policy to `ROLE_SENIOR_APPROVER_L3` (`WRITE + APPROVE`).

---

## 8. Functional Verification & Testing

All functional workflows below were verified locally against the running Spring Boot (`:8080`) and Next.js (`:3000`) servers through the application UI, browser network inspection, and the built-in Demo & Telemetry Console. *(Note: No production deployment has been performed.)*

### Successfully Tested Features
- **Dashboard & Investigation Workspace**: Verified `/` Investigation Overview metrics (`5` Active Investigations, `2` Critical Risk Cases, `2` Pending Escalations, `12` Recovered Workspaces), case queue filtering, and opening `FRD-4821` (`Vikramaditya Holdings Pvt Ltd`, `₹18,40,000` initial exposure, `94 Critical`).
- **Device A / Device B Switching & Device-Specific IndexedDB**: Verified switching between `device-A` (`statesync-db-device-A`) and `device-B` (`statesync-db-device-B`) and isolated Yjs IndexedDB stores (`statesync-yjs-fraud-case-4821-device-B`).
- **Offline Mode & WebSocket Connectivity**: Verified toggling `OFFLINE MODE: ON / OFF` and live WebSocket transitions (`WS: CONNECTED` / `WS: PAUSED`).
- **Offline Notes & Evidence Edits**: Verified attaching `EV-104` and appending Yjs investigation notes while offline (`Local draft saved (IndexedDB)`, `Pending sync: 2 op(s)`).
- **Pending Operation Queue & Reconnection Flushing**: Verified offline queuing (`2` ops in both the initial walkthrough and the live browser screenshot session) and automatic flushing on reconnect (`Pending Ops 0`).
- **Cross-Device Reconstruction & Smart Handoff Briefing**: Verified Smart Handoff displaying **7/7 Restored** elements (workflow stage, selected transactions, Yjs investigation notes, active filters, expanded panels, exposure calculation, and scroll position) and resuming cleanly into `FRD-4821`.
- **RBAC Permission Revocation & Restoration**: Verified revoking (`ROLE_ANALYST_L2_RESTRICTED`, `APPROVAL REVOKED`) and restoring (`ROLE_SENIOR_APPROVER_L3`, `WRITE + APPROVE`) approval permissions.
- **Rejected Approval Attempt & Command Quarantine**: Verified that clicking **Attempt Approval (Will Quarantine)** while revoked returned **HTTP 403** (`POST /api/workspaces/fraud-case-4821/escalation/approve`), quarantined `CMD-4821-APPROVE`, and preserved investigation notes and evidence. *(An actual approval was never executed.)*
- **Activity History & My Workspaces**: Verified `/activity` chronological audit trail (`19 events` captured during the screenshot session with timestamps, event types, actors, devices, revisions, and statuses) and `/workspaces` per-device IndexedDB cache status.

### Features Inspected but Not Exercised in Live Multi-Tab UI Walkthrough
- **Concurrent Multi-User Business-Field Conflict Resolution UI**: `ConflictResolutionDialog` and `/conflicts/{conflictId}/resolve` were verified via code inspection and backend Spring MockMvc/JUnit tests (`WorkspaceSyncServiceTests.concurrentAnalystUpdateTriggersConflictAndResolvesCleanly`), but concurrent multi-user conflict resolution was **not** triggered during the live browser walkthrough (`Conflicted Operations: 0`).
- **Re-executing Quarantined Commands After Restoration**: Permission restoration was verified (`ROLE_SENIOR_APPROVER_L3`), and the quarantined command was not re-executed afterward.

### Automated Verification Commands Executed
- **Backend** (`mvn clean test`): `Tests run: 4, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS` (includes `casesEndpointReturnsSeededInvestigations`, `concurrentAnalystUpdateTriggersConflictAndResolvesCleanly`, `revokedPermissionBlocksApprovalAndQuarantinesCommand`, and `duplicateOperationIdIsIgnoredIdempotently`).
- **Frontend TypeScript** (`npx tsc --noEmit`): Passed with `0` errors.
- **Frontend ESLint** (`npm run lint`): Passed with `✔ No ESLint warnings or errors`.
- **Frontend Production Build** (`npm run build`): Compiled successfully and generated all 7 routes.

---

## 9. Application Screenshots

All screenshots below were captured directly from the live running StateSync application at `http://localhost:3000` (`1440x900` viewport).

### 1. Investigation Overview Dashboard
Displays StateSync branding, Operational Continuity cycle, four summary KPI cards, the Active Investigation Queue (`FRD-4821` through `FRD-4791`) with risk/priority/status badges, and the Recent Investigation Activity feed.
![StateSync Dashboard](docs/screenshots/01-dashboard.png)

### 2. Investigation Workspace (`FRD-4821`)
Shows flagship case `FRD-4821` (`Vikramaditya Holdings Pvt Ltd`, `₹18,40,000` exposure, `94 Critical` risk score), the 4-stage Workflow Stepper, Flagged Transactions table, Automated Risk Signals, and the Transaction Inspection Drawer for `TXN-9041`.
![Investigation Workspace FRD-4821](docs/screenshots/02-investigation-workspace.png)

### 3. My Workspaces & Local Cache Status
Shows recovered and active case cards alongside device-local IndexedDB persistence status (`statesync-db-device-A`, `Rev 5 • 19:20:32 IST` for `FRD-4821`) and `Resume Workspace` actions.
![My Workspaces](docs/screenshots/03-my-workspaces.png)

### 4. Device Switching & Expanded Telemetry Console
Demonstrates switching to `Device B` (`device-B`), displaying isolated local storage (`statesync-db-device-B`), live WebSocket status (`CONNECTED`), RBAC policy (`ROLE_SENIOR_APPROVER_L3`), revision parity (`Local Rev 5 / Server Rev 5`), and live telemetry stream.
![Device Switching and Telemetry Console](docs/screenshots/04-device-switching.png)

### 5. Offline Mode & Evidence Scratchpad
Demonstrates `OFFLINE MODE: ON` (`WS: PAUSED`, `Offline • 2 Queued`) on the 3-column Evidence Scratchpad—showing `EV-104` added offline, Yjs CRDT note edit persisted in IndexedDB (`statesync-yjs-fraud-case-4821-device-B`), Exposure Calculator (`Persisted locally`, `₹18,40,000`), and `Pending Ops 2`.
![Offline Mode and Evidence Scratchpad](docs/screenshots/05-offline-evidence-scratchpad.png)

### 6. Synchronization & State Reconstruction
Shows the post-reconnect state after turning `OFFLINE MODE: OFF`: WebSocket reconnected (`CONNECTED`), queued operations flushed (`Pending Ops: 0 queued`), converged revisions (`Local Rev 8 / Server Rev 8`), `OP_FLUSHED` / `SMART_HANDOFF` telemetry logs, and `Recovered 2 / Pending 0 / Conflicted 0`.
![Synchronization and Reconstruction](docs/screenshots/06-synchronization-reconstruction.png)

### 7. RBAC Permission Revocation
Shows `Revoke Approval Permission` active on Stage 4 Escalation—displaying the Restricted Access continuity banner (`Your access permissions have changed.`), `Approval action: Blocked`, `ROLE_ANALYST_L2_RESTRICTED` (`APPROVAL REVOKED`), and `PERMISSION_REVOKED` in the live telemetry stream.
![RBAC Permission Revocation](docs/screenshots/07-rbac-permission-revocation.png)

### 8. Approval Denial & Command Quarantine
Shows the backend rejection after clicking **Attempt Approval (Will Quarantine)**: `POST /api/workspaces/fraud-case-4821/escalation/approve` returned **HTTP 403**, surfacing the crimson rejection notice, `Sensitive cmds: Quarantined (1)`, and `CMD-4821-APPROVE (APPROVE_ESCALATION)` in Quarantined Sensitive Commands while preserving notes and evidence.
![Approval Denial and Quarantine](docs/screenshots/08-approval-denial-quarantine.png)

### 9. Permission Restoration
Shows **Restore Permission** returning the analyst to `ROLE_SENIOR_APPROVER_L3` (`WRITE + APPROVE`), clearing the Restricted Access banner, re-enabling `Approval Permission: Authorized` in the Escalation panel, and logging `PERMISSION_RESTORED` in the Activity Stream (`Rejected 1` remains recorded in telemetry).
![Permission Restoration](docs/screenshots/09-permission-restoration.png)

### 10. Smart Handoff Briefing
Shows the signature **Smart Handoff** Recovery Briefing overlay (`Welcome back. Your workspace is ready.`) with `7/7 Restored` workspace elements (workflow stage, selected transaction `TXN-9041`, Yjs CRDT investigation notes, active filters, expanded `inspectionDrawer`, `₹1,840,000` exposure model, and scroll position) plus `Resume Investigation` and `View Change History` actions.
![Smart Handoff Briefing](docs/screenshots/10-smart-handoff-briefing.png)

### 11. Activity History Audit Trail
Shows `/activity` displaying the chronological operational and synchronization audit table (`19 events`) including `PERMISSION_RESTORED`, `COMMAND_QUARANTINED` (`Rejected`), `PERMISSION_REVOKED` (`Restricted`), `WORKSPACE_RECONSTRUCTED`, `DRAFT_UPDATED`, `EVIDENCE_SELECTED`, `DEVICE_OFFLINE`, and `WORKSPACE_INITIALIZED` with timestamps, devices, actors, and revisions.
![Activity History](docs/screenshots/11-activity-history.png)

---

## 10. Project Structure

```text
statesync-operational-continuity/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/statesync/
│       │   ├── config/          # CORS & WebSocket configuration
│       │   ├── controller/      # REST APIs (cases, workspaces, permissions, activity)
│       │   ├── dto/             # Strongly typed API records
│       │   ├── entity/          # JPA entities (WorkspaceEntity, AuditEventEntity)
│       │   ├── repo/            # Spring Data JPA repositories
│       │   ├── service/         # Sync, reconstruction, RBAC, catalog & audit services
│       │   └── ws/              # WebSocket handler (/ws/workspace/{caseId})
│       ├── main/resources/application.properties
│       └── test/java/com/statesync/WorkspaceSyncServiceTests.java
├── frontend/
│   ├── package.json
│   ├── .eslintrc.json
│   ├── tailwind.config.ts
│   └── src/
│       ├── app/                 # App Router pages (/, /workspace/[caseId], /activity, /workspaces, /settings)
│       ├── components/          # Reusable FinTech UI, workflow stages, Smart Handoff & Telemetry Console
│       ├── lib/                 # IndexedDB store, Yjs manager, API client, INR formatters
│       ├── store/               # Zustand sync & reconstruction store
│       └── types/               # TypeScript domain contracts
├── docs/screenshots/            # Verified application screenshots (01..11)
└── README.md
```

---

## 11. Prerequisites

- **Java**: JDK 21+ (verified with JDK 23.0.1)
- **Maven**: Apache Maven 3.9+
- **Node.js**: v20+ and npm (verified with Node v24.13.0 / npm 11.6.2)

---

## 12. Local Setup and Installation

Clone the repository and install frontend dependencies from the repository root:

```bash
git clone https://github.com/shivarajrathod08/statesync-operational-continuity.git
cd statesync-operational-continuity

cd frontend
npm install
cd ..
```

---

## 13. Running the Application

### 1. Start the Backend (Port `8080`)
From the repository root:
```bash
cd backend
mvn spring-boot:run
```
*(If `mvn` is not on your Windows `PATH`, invoke your local `mvn.cmd` binary directly. In completely offline environments where `spring-boot-maven-plugin` buildpack artifacts are not cached locally, launch `com.statesync.StateSyncApplication` directly with `java -cp` against `target/classes` and your cached `.m2/repository` dependencies.)*

### 2. Start the Frontend (Port `3000`)
From the repository root in a second terminal:
```bash
cd frontend
npm run dev
```

### 3. Open in Browser
- **Overview Dashboard**: `http://localhost:3000/`
- **Device A Workspace**: `http://localhost:3000/workspace/fraud-case-4821?device=device-A`
- **Device B Workspace**: `http://localhost:3000/workspace/fraud-case-4821?device=device-B`

---

## 14. API and WebSocket Configuration

The frontend defaults to:
- `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080`
- `NEXT_PUBLIC_WS_BASE_URL=ws://localhost:8080`

Core backend endpoints:
- `GET /api/cases`, `GET /api/cases/{caseId}`
- `GET /api/workspaces/{caseId}`
- `POST /api/workspaces/{caseId}/sync`
- `POST /api/workspaces/{caseId}/reconstruct`
- `POST /api/workspaces/{caseId}/conflicts/{conflictId}/resolve`
- `POST /api/workspaces/{caseId}/escalation/submit`
- `POST /api/workspaces/{caseId}/escalation/approve`
- `GET /api/permissions`, `POST /api/permissions/revoke`, `POST /api/permissions/restore`
- `GET /api/activity`, `POST /api/activity`
- `WS /ws/workspace/{caseId}?deviceId=...`

---

## 15. Known Limitations

- **In-Memory Backend Storage**: The Spring Boot backend uses an H2 in-memory database (`jdbc:h2:mem:statesync`) with `spring.jpa.hibernate.ddl-auto=create-drop`. Restarting the backend resets server-side workspace state, audit logs, in-memory RBAC permissions (`PermissionService`), and `processedOpIdsByCase` back to initial seeded values, while browser IndexedDB retains local device snapshots.
- **Simulated Policy & Network Gates**: Offline mode and RBAC permission revocation/restoration are controlled via explicit demo simulation endpoints/toggles for deterministic local evaluation rather than an external identity provider.
- **Offline Maven Plugin Resolution**: In environments without internet access to `repo.maven.apache.org`, `mvn spring-boot:run` may fail if `spring-boot-buildpack-platform` is not pre-cached, even though `mvn -o test` and direct `java -cp` execution work using cached dependencies.
- **Local Verification Only**: No production deployment or load testing has been performed.

---

## 16. Final Verified State

### Initial Walkthrough Verification Baseline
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

### Live Browser Screenshot Walkthrough Final State
- **Device**: `device-B` (`Online • Synced`, `WS: CONNECTED`)
- **Local / Server Revision**: `Rev 9 / Rev 9` (`Pending Ops: 0`, `Conflicted: 0`, `Rejected: 1` from `CMD-4821-APPROVE` HTTP `403` denial)
- **Audit Stream**: `19 events` recorded on `/activity`
- **RBAC Role**: `ROLE_SENIOR_APPROVER_L3` (`WRITE + APPROVE` restored)
