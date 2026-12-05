package com.statesync.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.statesync.dto.StateSyncDtos.*;
import com.statesync.entity.WorkspaceEntity;
import com.statesync.repo.WorkspaceRepository;
import com.statesync.ws.WorkspaceWebSocketHandler;
import org.springframework.stereotype.Service;

import java.text.NumberFormat;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class WorkspaceSyncService {

    private final WorkspaceRepository workspaceRepository;
    private final CaseCatalogService caseCatalogService;
    private final PermissionService permissionService;
    private final AuditService auditService;
    private final WorkspaceWebSocketHandler wsHandler;
    private final ObjectMapper objectMapper;
    private final Map<String, Object> caseLocks = new ConcurrentHashMap<>();
    private final Map<String, Set<String>> processedOpIdsByCase = new ConcurrentHashMap<>();

    public WorkspaceSyncService(WorkspaceRepository workspaceRepository,
                                CaseCatalogService caseCatalogService,
                                PermissionService permissionService,
                                AuditService auditService,
                                WorkspaceWebSocketHandler wsHandler,
                                ObjectMapper objectMapper) {
        this.workspaceRepository = workspaceRepository;
        this.caseCatalogService = caseCatalogService;
        this.permissionService = permissionService;
        this.auditService = auditService;
        this.wsHandler = wsHandler;
        this.objectMapper = objectMapper;
        seedInitialWorkspaces();
    }

    private Object lockFor(String caseId) {
        return caseLocks.computeIfAbsent(caseId, k -> new Object());
    }

    private void seedInitialWorkspaces() {
        for (FraudCaseDto fc : caseCatalogService.listCases()) {
            getOrCreateWorkspace(fc.id());
        }
    }

    public WorkspaceStateDto getOrCreateWorkspace(String caseId) {
        synchronized (lockFor(caseId)) {
            return workspaceRepository.findById(caseId)
                    .map(this::deserializeState)
                    .orElseGet(() -> initializeWorkspace(caseId));
        }
    }

    private WorkspaceStateDto initializeWorkspace(String caseId) {
        FraudCaseDto fc = caseCatalogService.getCase(caseId);
        String now = Instant.now().toString();
        long initialExposure = fc != null ? fc.transactionAmountInr() : 1840000L;
        List<String> defaultTxns = fc != null && !fc.transactions().isEmpty()
                ? List.of(fc.transactions().get(0).id())
                : List.of();
        List<String> defaultEvidence = fc != null && !fc.evidenceItems().isEmpty()
                ? List.of(fc.evidenceItems().get(0).id())
                : List.of();

        WorkspaceStateDto state = new WorkspaceStateDto(
                caseId,
                1L,
                "TRIAGE",
                fc != null ? fc.status() : "Under Review",
                fc != null ? fc.assignedAnalyst() : "Analyst 17",
                defaultTxns,
                defaultEvidence,
                defaultTxns.isEmpty() ? null : defaultTxns.get(0),
                new ActiveFilters(0, "ALL", "ALL", ""),
                List.of("inspectionDrawer"),
                0,
                new ExposureCalculation(
                        fc != null && !fc.transactions().isEmpty() ? fc.transactions().get(0).amountInr() : 640000L,
                        Math.max(0L, initialExposure - (fc != null && !fc.transactions().isEmpty() ? fc.transactions().get(0).amountInr() : 640000L)),
                        0L,
                        initialExposure
                ),
                new EscalationDraft(
                        "Coordinated Mule Layering & Rapid Pass-Through",
                        "P1 - Critical Immediate Freeze",
                        "Multiple transfers detected between related accounts. Transaction timing and beneficiary overlap indicate suspicious activity.",
                        "Temporary Debit Freeze + FIU STR Filing",
                        "FIU-IND-STR-2026-4821",
                        "Senior Fraud Approver (L3)",
                        "DRAFT_LOCAL",
                        50,
                        defaultEvidence
                ),
                new ArrayList<>(),
                new ArrayList<>(),
                new ArrayList<>(),
                "System",
                "server",
                now
        );

        Map<String, FieldRevisionMeta> fieldRevs = new HashMap<>();
        fieldRevs.put("assignedAnalyst", new FieldRevisionMeta(1L, state.assignedAnalyst(), state.assignedAnalyst(), "server", now));
        fieldRevs.put("caseStatus", new FieldRevisionMeta(1L, state.caseStatus(), state.caseStatus(), "server", now));

        saveEntity(caseId, state, fieldRevs);
        auditService.record(caseId, "WORKSPACE_INITIALIZED",
                "Workspace initialized for " + (fc != null ? fc.caseCode() : caseId),
                "server", "System", 1L, "Synced");
        return state;
    }

    public SyncResponse sync(String caseId, SyncRequest request) {
        synchronized (lockFor(caseId)) {
            WorkspaceEntity entity = workspaceRepository.findById(caseId)
                    .orElseGet(() -> {
                        initializeWorkspace(caseId);
                        return workspaceRepository.findById(caseId).orElseThrow();
                    });

            WorkspaceStateDto current = deserializeState(entity);
            Map<String, FieldRevisionMeta> fieldRevs = deserializeFieldRevs(entity);

            String deviceId = nonBlank(request.deviceId(), "device-A");
            String actor = nonBlank(request.actor(), "Aarav Mehta");
            long baseRev = request.baseRevision();

            MutableWorkspaceState mutable = MutableWorkspaceState.from(current);
            List<SyncOpOutcome> outcomes = new ArrayList<>();
            boolean mutated = false;
            List<String> newYjsUpdates = new ArrayList<>();

            List<SyncOperation> ops = request.operations() == null ? List.of() : request.operations();
            Set<String> seenOps = processedOpIdsByCase.computeIfAbsent(caseId, k -> ConcurrentHashMap.newKeySet());
            for (SyncOperation op : ops) {
                String opType = op.type() == null ? "" : op.type();
                String ts = nonBlank(op.timestamp(), Instant.now().toString());

                if (op.opId() != null && !op.opId().isBlank() && !seenOps.add(op.opId())) {
                    outcomes.add(new SyncOpOutcome(op.opId(), opType, "IGNORED", "Duplicate operation already processed"));
                    continue;
                }

                if ("YJS_UPDATE".equals(opType) && op.yjsUpdateBase64() != null && !op.yjsUpdateBase64().isBlank()) {
                    if (!mutable.yjsUpdatesBase64.contains(op.yjsUpdateBase64())) {
                        mutable.yjsUpdatesBase64.add(op.yjsUpdateBase64());
                        newYjsUpdates.add(op.yjsUpdateBase64());
                        mutated = true;
                    }
                    mutable.serverRevision++;
                    auditService.record(caseId, "DRAFT_UPDATED",
                            "Yjs CRDT notes delta synchronized (" + deviceId + ")",
                            deviceId, actor, mutable.serverRevision, "Synced");
                    outcomes.add(new SyncOpOutcome(op.opId(), opType, "APPLIED", "CRDT delta merged"));
                    continue;
                }

                if ("APPROVE_ESCALATION".equals(opType)) {
                    PermissionStatusDto perm = permissionService.getPermissions(actor);
                    if (!perm.canApproveEscalation()) {
                        String cmdId = "CMD-" + caseId.replace("fraud-case-", "") + "-APPROVE";
                        QuarantinedCommand qc = new QuarantinedCommand(
                                cmdId,
                                "APPROVE_ESCALATION",
                                deviceId,
                                actor,
                                perm.revokedReason() != null ? perm.revokedReason() : "Approval permission revoked",
                                ts,
                                "QUARANTINED",
                                op.value() instanceof Map<?, ?> m ? castMap(m) : Map.of("caseId", caseId)
                        );
                        mutable.quarantinedCommands.removeIf(c -> c.id().equals(cmdId));
                        mutable.quarantinedCommands.add(qc);
                        mutated = true;
                        auditService.record(caseId, "COMMAND_QUARANTINED",
                                "Approval command " + cmdId + " quarantined: permission revoked for " + actor,
                                deviceId, actor, mutable.serverRevision, "Rejected");
                        outcomes.add(new SyncOpOutcome(op.opId(), opType, "QUARANTINED", "Approval permission revoked"));
                        continue;
                    }
                    mutable.serverRevision++;
                    mutable.caseStatus = "Escalated";
                    mutable.escalationDraft = new EscalationDraft(
                            mutable.escalationDraft.reason(),
                            mutable.escalationDraft.severity(),
                            mutable.escalationDraft.summary(),
                            mutable.escalationDraft.recommendedAction(),
                            mutable.escalationDraft.complianceReference(),
                            mutable.escalationDraft.approverRole(),
                            "APPROVED",
                            100,
                            mutable.escalationDraft.supportingEvidenceIds()
                    );
                    mutable.quarantinedCommands.clear();
                    caseCatalogService.updateCaseFields(caseId, "Escalated", null, "Just now");
                    mutated = true;
                    auditService.record(caseId, "ESCALATION_APPROVED",
                            "Queued escalation approved & freeze order dispatched by " + actor,
                            deviceId, actor, mutable.serverRevision, "Synced");
                    outcomes.add(new SyncOpOutcome(op.opId(), opType, "APPLIED", "Escalation approved"));
                    continue;
                }

                if ("UPDATE_FIELD".equals(opType) && op.field() != null) {
                    String field = op.field();
                    String newVal = op.value() != null ? String.valueOf(op.value()) : "";
                    String prevVal = op.previousValue() != null ? String.valueOf(op.previousValue()) : null;

                    if ("assignedAnalyst".equals(field) || "caseStatus".equals(field)) {
                        String currentVal = "assignedAnalyst".equals(field) ? mutable.assignedAnalyst : mutable.caseStatus;
                        FieldRevisionMeta meta = fieldRevs.getOrDefault(field,
                                new FieldRevisionMeta(1L, currentVal, currentVal, "server", ts));

                        if (baseRev < meta.lastRevision() && !Objects.equals(newVal, currentVal)) {
                            String conflictId = "cfl-" + field + "-" + UUID.randomUUID().toString().substring(0, 6);
                            String label = "assignedAnalyst".equals(field) ? "Assigned Analyst" : "Case Status";
                            FieldConflict conflict = new FieldConflict(
                                    conflictId,
                                    field,
                                    label,
                                    meta.originalValue() != null ? meta.originalValue() : (prevVal != null ? prevVal : currentVal),
                                    baseRev,
                                    deviceId,
                                    newVal,
                                    ts,
                                    meta.lastDeviceId(),
                                    currentVal,
                                    meta.lastTimestamp(),
                                    mutable.serverRevision,
                                    "PENDING_REVIEW"
                            );
                            mutable.conflicts.removeIf(c -> c.fieldName().equals(field) && "PENDING_REVIEW".equals(c.status()));
                            mutable.conflicts.add(conflict);
                            mutated = true;
                            auditService.record(caseId, "CONFLICT_DETECTED",
                                    label + " conflict: " + deviceId + " proposed '" + newVal + "' vs server '" + currentVal + "'",
                                    deviceId, actor, mutable.serverRevision, "Conflicted");
                            outcomes.add(new SyncOpOutcome(op.opId(), opType, "CONFLICT", "Business-field conflict requires manual resolution"));
                            continue;
                        } else {
                            mutable.serverRevision++;
                            if ("assignedAnalyst".equals(field)) {
                                mutable.assignedAnalyst = newVal;
                                caseCatalogService.updateCaseFields(caseId, null, newVal, "Just now");
                            } else {
                                mutable.caseStatus = newVal;
                                caseCatalogService.updateCaseFields(caseId, newVal, null, "Just now");
                            }
                            fieldRevs.put(field, new FieldRevisionMeta(
                                    mutable.serverRevision,
                                    currentVal,
                                    newVal,
                                    deviceId,
                                    ts
                            ));
                            mutated = true;
                            auditService.record(caseId, "REMOTE_UPDATE_RECEIVED",
                                    field + " updated to '" + newVal + "' from " + deviceId,
                                    deviceId, actor, mutable.serverRevision, "Synced");
                            outcomes.add(new SyncOpOutcome(op.opId(), opType, "APPLIED", field + " updated"));
                            continue;
                        }
                    }
                }

                // Non-conflicting operational state mutations
                boolean applied = applyOperationalMutation(mutable, opType, op.field(), op.value());
                if (applied) {
                    mutable.serverRevision++;
                    mutated = true;
                    String auditType = switch (opType) {
                        case "SELECT_EVIDENCE" -> "EVIDENCE_SELECTED";
                        case "SUBMIT_ESCALATION" -> "ESCALATION_SUBMITTED";
                        default -> "STATE_SYNCED";
                    };
                    auditService.record(caseId, auditType,
                            "Applied " + opType + (op.field() != null ? " (" + op.field() + ")" : "") + " from " + deviceId,
                            deviceId, actor, mutable.serverRevision, "Synced");
                    outcomes.add(new SyncOpOutcome(op.opId(), opType, "APPLIED", "State synchronized"));
                } else {
                    outcomes.add(new SyncOpOutcome(op.opId(), opType, "IGNORED", "Unsupported or no-op mutation"));
                }
            }

            if (mutated) {
                mutable.lastModifiedBy = actor;
                mutable.lastModifiedDevice = deviceId;
                mutable.lastSavedAt = Instant.now().toString();
            }

            WorkspaceStateDto updatedState = mutable.toDto();
            if (mutated) {
                saveEntity(caseId, updatedState, fieldRevs);
                wsHandler.broadcastEvent(caseId, "WORKSPACE_SYNCED", Map.of(
                        "deviceId", deviceId,
                        "actor", actor,
                        "serverRevision", updatedState.serverRevision(),
                        "newYjsUpdates", newYjsUpdates,
                        "state", updatedState
                ));
            }

            return new SyncResponse(updatedState.serverRevision(), outcomes, updatedState);
        }
    }

    public ReconstructionResponse reconstruct(String caseId, ReconstructRequest request) {
        synchronized (lockFor(caseId)) {
            WorkspaceStateDto state = getOrCreateWorkspace(caseId);
            String deviceId = nonBlank(request.deviceId(), "device-A");
            String actor = nonBlank(request.actor(), "Aarav Mehta");
            long fromRev = request.lastKnownRevision();
            long toRev = state.serverRevision();
            PermissionStatusDto perm = permissionService.getPermissions(actor);

            boolean hasConflicts = state.conflicts().stream().anyMatch(c -> "PENDING_REVIEW".equals(c.status()));
            boolean isRevoked = !perm.canApproveEscalation();
            boolean crossDevice = state.lastModifiedDevice() != null
                    && !state.lastModifiedDevice().equals("server")
                    && !state.lastModifiedDevice().equals(deviceId);
            boolean revGap = fromRev > 0 && fromRev < toRev;
            boolean showBriefing = revGap || hasConflicts || request.hadOfflineChanges() || isRevoked || crossDevice;

            List<RestoredItem> restoredItems = List.of(
                    new RestoredItem("Workflow stage", formatStage(state.workflowStage()), "Resumed active stage", "RESTORED"),
                    new RestoredItem("Selected transactions",
                            state.selectedTransactionIds().size() + " restored",
                            String.join(", ", state.selectedTransactionIds()), "RESTORED"),
                    new RestoredItem("Investigation notes",
                            state.yjsUpdatesBase64().isEmpty() ? "Ready" : "Recovered (Yjs CRDT merged)",
                            state.yjsUpdatesBase64().size() + " CRDT delta(s)", "RESTORED"),
                    new RestoredItem("Active filters",
                            "Restored",
                            "Risk >= " + state.activeFilters().minRiskScore() + ", Channel: " + state.activeFilters().channel(), "RESTORED"),
                    new RestoredItem("Expanded panels",
                            state.expandedPanels().size() + " restored",
                            String.join(", ", state.expandedPanels()), "RESTORED"),
                    new RestoredItem("Temporary calculation",
                            formatInr(state.exposureCalculation().netCalculatedExposureInr()),
                            "Exposure model preserved", "RESTORED"),
                    new RestoredItem("Scroll position",
                            state.scrollPosition() > 0 ? state.scrollPosition() + "px restored" : "Restored where applicable",
                            "Viewport anchor synchronized", "RESTORED")
            );

            List<SessionChangeItem> changes = new ArrayList<>();
            List<AuditEventDto> recentEvents = auditService.getEventsForCase(caseId);
            for (AuditEventDto evt : recentEvents) {
                if (changes.size() >= 5) break;
                if (evt.revision() > fromRev || "CONFLICT_DETECTED".equals(evt.eventType()) || "PERMISSION_REVOKED".equals(evt.eventType())) {
                    String cat = switch (evt.eventType()) {
                        case "CONFLICT_DETECTED" -> "CONFLICT";
                        case "PERMISSION_REVOKED", "COMMAND_QUARANTINED" -> "RESTRICTED";
                        case "DRAFT_UPDATED", "STATE_SYNCED" -> "MERGED";
                        default -> "REMOTE";
                    };
                    changes.add(new SessionChangeItem(
                            evt.id(),
                            evt.description(),
                            evt.deviceId() + " • Rev " + evt.revision(),
                            cat,
                            evt.timestamp()
                    ));
                }
            }

            if (request.localPendingCount() > 0) {
                changes.add(0, new SessionChangeItem(
                        "local-flush",
                        "Your offline operations were queued & synchronized",
                        request.localPendingCount() + " local op(s) flushed",
                        "MERGED",
                        Instant.now().toString()
                ));
            }

            if (changes.isEmpty()) {
                changes.add(new SessionChangeItem(
                        "baseline",
                        "Workspace state verified against server snapshot",
                        "Rev " + toRev + " • 0 conflicts",
                        "MERGED",
                        state.lastSavedAt()
                ));
            }

            String nextStep;
            if (hasConflicts) {
                nextStep = "Resolve the pending business-field conflict before submitting or finalizing escalation.";
            } else if (isRevoked) {
                nextStep = "Approval permission is currently revoked. Continue drafting or request re-authorization.";
            } else if (!"Under Review".equals(state.caseStatus())) {
                nextStep = "Review the updated case status (" + state.caseStatus() + ") before continuing the investigation.";
            } else {
                nextStep = "Continue reviewing selected evidence and finalize exposure calculations.";
            }

            if (showBriefing) {
                auditService.record(caseId, "WORKSPACE_RECONSTRUCTED",
                        "Workspace reconstructed for " + deviceId + " (Rev " + fromRev + " -> Rev " + toRev + ")",
                        deviceId, actor, toRev, hasConflicts ? "Conflicted" : "Synced");
            }

            return new ReconstructionResponse(
                    caseId,
                    deviceId,
                    fromRev,
                    toRev,
                    showBriefing,
                    "Welcome back. Your workspace is ready.",
                    "Your investigation context has been reconstructed across devices.",
                    restoredItems,
                    changes,
                    nextStep,
                    perm,
                    state
            );
        }
    }

    public WorkspaceStateDto resolveConflict(String caseId, String conflictId, ResolveConflictRequest request) {
        synchronized (lockFor(caseId)) {
            WorkspaceEntity entity = workspaceRepository.findById(caseId).orElseThrow();
            WorkspaceStateDto current = deserializeState(entity);
            Map<String, FieldRevisionMeta> fieldRevs = deserializeFieldRevs(entity);

            if (request.expectedServerRevision() > 0 && request.expectedServerRevision() != current.serverRevision()) {
                throw new IllegalStateException("Revision mismatch: expected " + request.expectedServerRevision()
                        + " but server is at " + current.serverRevision());
            }

            MutableWorkspaceState mutable = MutableWorkspaceState.from(current);
            FieldConflict target = mutable.conflicts.stream()
                    .filter(c -> c.id().equals(conflictId))
                    .findFirst()
                    .orElseThrow(() -> new NoSuchElementException("Conflict not found: " + conflictId));

            String chosen = switch (nonBlank(request.strategy(), "KEEP_SERVER")) {
                case "KEEP_SERVER" -> target.serverValue();
                case "USE_LOCAL" -> target.localValue();
                default -> nonBlank(request.chosenValue(), target.serverValue());
            };

            String now = Instant.now().toString();
            String deviceId = nonBlank(request.deviceId(), "device-A");
            String actor = nonBlank(request.actor(), "Aarav Mehta");

            mutable.serverRevision++;
            if ("assignedAnalyst".equals(target.fieldName())) {
                mutable.assignedAnalyst = chosen;
                caseCatalogService.updateCaseFields(caseId, null, chosen, "Just now");
            } else if ("caseStatus".equals(target.fieldName())) {
                mutable.caseStatus = chosen;
                caseCatalogService.updateCaseFields(caseId, chosen, null, "Just now");
            }

            fieldRevs.put(target.fieldName(), new FieldRevisionMeta(
                    mutable.serverRevision,
                    target.originalValue(),
                    chosen,
                    deviceId,
                    now
            ));

            List<FieldConflict> updatedConflicts = new ArrayList<>();
            for (FieldConflict c : mutable.conflicts) {
                if (c.id().equals(conflictId)) {
                    updatedConflicts.add(new FieldConflict(
                            c.id(), c.fieldName(), c.fieldLabel(), c.originalValue(),
                            c.baseRevision(), c.localDeviceId(), c.localValue(), c.localTimestamp(),
                            c.serverDeviceId(), chosen, now, mutable.serverRevision, "RESOLVED"
                    ));
                } else {
                    updatedConflicts.add(c);
                }
            }
            mutable.conflicts = updatedConflicts;
            mutable.lastModifiedBy = actor;
            mutable.lastModifiedDevice = deviceId;
            mutable.lastSavedAt = now;

            WorkspaceStateDto saved = mutable.toDto();
            saveEntity(caseId, saved, fieldRevs);

            auditService.record(caseId, "CONFLICT_RESOLVED",
                    target.fieldLabel() + " conflict resolved to '" + chosen + "' (" + request.strategy() + ")",
                    deviceId, actor, saved.serverRevision(), "Synced");

            wsHandler.broadcastEvent(caseId, "CONFLICT_RESOLVED", Map.of(
                    "conflictId", conflictId,
                    "chosenValue", chosen,
                    "state", saved
            ));
            return saved;
        }
    }

    public EscalationActionResponse submitEscalation(String caseId, EscalationActionRequest request) {
        synchronized (lockFor(caseId)) {
            WorkspaceEntity entity = workspaceRepository.findById(caseId).orElseThrow();
            WorkspaceStateDto current = deserializeState(entity);
            Map<String, FieldRevisionMeta> fieldRevs = deserializeFieldRevs(entity);

            MutableWorkspaceState mutable = MutableWorkspaceState.from(current);
            EscalationDraft incoming = request.draft();
            String deviceId = nonBlank(request.deviceId(), "device-A");
            String actor = nonBlank(request.actor(), "Aarav Mehta");

            mutable.serverRevision++;
            mutable.escalationDraft = new EscalationDraft(
                    incoming.reason(),
                    incoming.severity(),
                    incoming.summary(),
                    incoming.recommendedAction(),
                    incoming.complianceReference(),
                    incoming.approverRole(),
                    "SUBMITTED",
                    100,
                    incoming.supportingEvidenceIds()
            );
            mutable.lastModifiedBy = actor;
            mutable.lastModifiedDevice = deviceId;
            mutable.lastSavedAt = Instant.now().toString();

            WorkspaceStateDto saved = mutable.toDto();
            saveEntity(caseId, saved, fieldRevs);
            auditService.record(caseId, "ESCALATION_SUBMITTED",
                    "Escalation submitted for review (" + incoming.severity() + ")",
                    deviceId, actor, saved.serverRevision(), "Synced");
            wsHandler.broadcastEvent(caseId, "ESCALATION_SUBMITTED", saved);

            return new EscalationActionResponse(true, "SUBMITTED", "Escalation submitted and awaiting L3 approval.", null, saved);
        }
    }

    public EscalationActionResponse approveEscalation(String caseId, EscalationActionRequest request) {
        synchronized (lockFor(caseId)) {
            WorkspaceEntity entity = workspaceRepository.findById(caseId).orElseThrow();
            WorkspaceStateDto current = deserializeState(entity);
            Map<String, FieldRevisionMeta> fieldRevs = deserializeFieldRevs(entity);

            String deviceId = nonBlank(request.deviceId(), "device-A");
            String actor = nonBlank(request.actor(), "Aarav Mehta");
            PermissionStatusDto perm = permissionService.getPermissions(actor);
            MutableWorkspaceState mutable = MutableWorkspaceState.from(current);

            if (!perm.canApproveEscalation()) {
                String cmdId = "CMD-" + caseId.replace("fraud-case-", "") + "-APPROVE";
                QuarantinedCommand qc = new QuarantinedCommand(
                        cmdId,
                        "APPROVE_ESCALATION",
                        deviceId,
                        actor,
                        perm.revokedReason() != null ? perm.revokedReason() : "Approval permission revoked by policy.",
                        Instant.now().toString(),
                        "QUARANTINED",
                        Map.of("reason", request.draft() != null ? request.draft().reason() : current.escalationDraft().reason())
                );
                mutable.quarantinedCommands.removeIf(c -> c.id().equals(cmdId));
                mutable.quarantinedCommands.add(qc);
                WorkspaceStateDto saved = mutable.toDto();
                saveEntity(caseId, saved, fieldRevs);

                auditService.record(caseId, "COMMAND_QUARANTINED",
                        "Approval rejected by backend & command " + cmdId + " quarantined (Approval permission revoked)",
                        deviceId, actor, saved.serverRevision(), "Rejected");
                wsHandler.broadcastEvent(caseId, "PERMISSION_DENIED", Map.of("quarantinedCommand", qc, "state", saved));

                return new EscalationActionResponse(false, "QUARANTINED",
                        "Approval action blocked: your approval permission has been revoked. Escalation notes and evidence remain preserved.",
                        cmdId, saved);
            }

            EscalationDraft baseDraft = request.draft() != null ? request.draft() : mutable.escalationDraft;
            mutable.serverRevision++;
            mutable.caseStatus = "Escalated";
            mutable.escalationDraft = new EscalationDraft(
                    baseDraft.reason(),
                    baseDraft.severity(),
                    baseDraft.summary(),
                    baseDraft.recommendedAction(),
                    baseDraft.complianceReference(),
                    baseDraft.approverRole(),
                    "APPROVED",
                    100,
                    baseDraft.supportingEvidenceIds()
            );
            mutable.quarantinedCommands.clear();
            mutable.lastModifiedBy = actor;
            mutable.lastModifiedDevice = deviceId;
            mutable.lastSavedAt = Instant.now().toString();

            caseCatalogService.updateCaseFields(caseId, "Escalated", null, "Just now");
            WorkspaceStateDto saved = mutable.toDto();
            saveEntity(caseId, saved, fieldRevs);

            auditService.record(caseId, "ESCALATION_APPROVED",
                    "Escalation approved & debit freeze command dispatched by " + actor,
                    deviceId, actor, saved.serverRevision(), "Synced");
            wsHandler.broadcastEvent(caseId, "ESCALATION_APPROVED", saved);

            return new EscalationActionResponse(true, "APPROVED", "Escalation approved and freeze order dispatched.", null, saved);
        }
    }

    @SuppressWarnings("unchecked")
    private boolean applyOperationalMutation(MutableWorkspaceState m, String opType, String field, Object value) {
        switch (opType) {
            case "SET_WORKFLOW_STAGE":
                if (value != null) {
                    m.workflowStage = String.valueOf(value);
                    return true;
                }
                return false;
            case "SET_SELECTED_TRANSACTIONS":
                if (value instanceof List<?> list) {
                    m.selectedTransactionIds = list.stream().map(String::valueOf).toList();
                    return true;
                }
                return false;
            case "SELECT_EVIDENCE":
            case "SET_SELECTED_EVIDENCE":
                if (value instanceof List<?> list) {
                    m.selectedEvidenceIds = list.stream().map(String::valueOf).toList();
                    return true;
                }
                return false;
            case "SET_INSPECTED_TRANSACTION":
                m.inspectedTransactionId = value != null ? String.valueOf(value) : null;
                return true;
            case "SET_FILTERS":
                if (value instanceof Map<?, ?> map) {
                    int minRisk = map.get("minRiskScore") instanceof Number n ? n.intValue() : 0;
                    String channel = map.get("channel") != null ? String.valueOf(map.get("channel")) : "ALL";
                    String status = map.get("status") != null ? String.valueOf(map.get("status")) : "ALL";
                    String query = map.get("searchQuery") != null ? String.valueOf(map.get("searchQuery")) : "";
                    m.activeFilters = new ActiveFilters(minRisk, channel, status, query);
                    return true;
                }
                return false;
            case "SET_EXPANDED_PANELS":
                if (value instanceof List<?> list) {
                    m.expandedPanels = list.stream().map(String::valueOf).toList();
                    return true;
                }
                return false;
            case "SET_SCROLL_POSITION":
                if (value instanceof Number n) {
                    m.scrollPosition = n.intValue();
                    return true;
                }
                return false;
            case "SET_EXPOSURE_CALC":
                if (value instanceof Map<?, ?> map) {
                    long sel = toLong(map.get("selectedTransactionExposureInr"), m.exposureCalculation.selectedTransactionExposureInr());
                    long lay = toLong(map.get("layeringExposureInr"), m.exposureCalculation.layeringExposureInr());
                    long rec = toLong(map.get("recoveryOffsetInr"), m.exposureCalculation.recoveryOffsetInr());
                    long net = Math.max(0L, sel + lay - rec);
                    m.exposureCalculation = new ExposureCalculation(sel, lay, rec, net);
                    return true;
                }
                return false;
            case "SET_ESCALATION_DRAFT":
                if (value instanceof Map<?, ?> map) {
                    EscalationDraft cur = m.escalationDraft;
                    m.escalationDraft = new EscalationDraft(
                            strOr(map.get("reason"), cur.reason()),
                            strOr(map.get("severity"), cur.severity()),
                            strOr(map.get("summary"), cur.summary()),
                            strOr(map.get("recommendedAction"), cur.recommendedAction()),
                            strOr(map.get("complianceReference"), cur.complianceReference()),
                            strOr(map.get("approverRole"), cur.approverRole()),
                            strOr(map.get("status"), cur.status()),
                            map.get("completionPercentage") instanceof Number n ? n.intValue() : cur.completionPercentage(),
                            map.get("supportingEvidenceIds") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : cur.supportingEvidenceIds()
                    );
                    return true;
                }
                return false;
            default:
                if ("UPDATE_FIELD".equals(opType) && "caseStatus".equals(field) && value != null) {
                    m.caseStatus = String.valueOf(value);
                    return true;
                }
                return false;
        }
    }

    private void saveEntity(String caseId, WorkspaceStateDto state, Map<String, FieldRevisionMeta> fieldRevs) {
        try {
            String stateJson = objectMapper.writeValueAsString(state);
            String revsJson = objectMapper.writeValueAsString(fieldRevs);
            workspaceRepository.save(new WorkspaceEntity(caseId, state.serverRevision(), stateJson, revsJson));
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize workspace state", e);
        }
    }

    private WorkspaceStateDto deserializeState(WorkspaceEntity entity) {
        try {
            return objectMapper.readValue(entity.getStateJson(), WorkspaceStateDto.class);
        } catch (Exception e) {
            throw new RuntimeException("Failed to deserialize workspace state", e);
        }
    }

    private Map<String, FieldRevisionMeta> deserializeFieldRevs(WorkspaceEntity entity) {
        try {
            if (entity.getFieldRevisionsJson() == null || entity.getFieldRevisionsJson().isBlank()) {
                return new HashMap<>();
            }
            return objectMapper.readValue(entity.getFieldRevisionsJson(), new TypeReference<>() {});
        } catch (Exception e) {
            return new HashMap<>();
        }
    }

    private static String nonBlank(String s, String fallback) {
        return (s == null || s.isBlank()) ? fallback : s;
    }

    private static String strOr(Object v, String fallback) {
        return v != null ? String.valueOf(v) : fallback;
    }

    private static long toLong(Object v, long fallback) {
        return v instanceof Number n ? n.longValue() : fallback;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> castMap(Map<?, ?> m) {
        Map<String, Object> out = new HashMap<>();
        m.forEach((k, v) -> out.put(String.valueOf(k), v));
        return out;
    }

    private static String formatStage(String stage) {
        return switch (stage) {
            case "DEEP_DIVE" -> "Deep Dive";
            case "EVIDENCE_SCRATCHPAD" -> "Evidence Scratchpad";
            case "ESCALATION" -> "Escalation";
            default -> "Triage";
        };
    }

    private static String formatInr(long amount) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
        return "₹" + nf.format(amount);
    }

    public record FieldRevisionMeta(
            long lastRevision,
            String originalValue,
            String currentValue,
            String lastDeviceId,
            String lastTimestamp
    ) {}

    private static class MutableWorkspaceState {
        String caseId;
        long serverRevision;
        String workflowStage;
        String caseStatus;
        String assignedAnalyst;
        List<String> selectedTransactionIds;
        List<String> selectedEvidenceIds;
        String inspectedTransactionId;
        ActiveFilters activeFilters;
        List<String> expandedPanels;
        int scrollPosition;
        ExposureCalculation exposureCalculation;
        EscalationDraft escalationDraft;
        List<FieldConflict> conflicts;
        List<QuarantinedCommand> quarantinedCommands;
        List<String> yjsUpdatesBase64;
        String lastModifiedBy;
        String lastModifiedDevice;
        String lastSavedAt;

        static MutableWorkspaceState from(WorkspaceStateDto d) {
            MutableWorkspaceState m = new MutableWorkspaceState();
            m.caseId = d.caseId();
            m.serverRevision = d.serverRevision();
            m.workflowStage = d.workflowStage();
            m.caseStatus = d.caseStatus();
            m.assignedAnalyst = d.assignedAnalyst();
            m.selectedTransactionIds = new ArrayList<>(d.selectedTransactionIds());
            m.selectedEvidenceIds = new ArrayList<>(d.selectedEvidenceIds());
            m.inspectedTransactionId = d.inspectedTransactionId();
            m.activeFilters = d.activeFilters();
            m.expandedPanels = new ArrayList<>(d.expandedPanels());
            m.scrollPosition = d.scrollPosition();
            m.exposureCalculation = d.exposureCalculation();
            m.escalationDraft = d.escalationDraft();
            m.conflicts = new ArrayList<>(d.conflicts());
            m.quarantinedCommands = new ArrayList<>(d.quarantinedCommands());
            m.yjsUpdatesBase64 = new ArrayList<>(d.yjsUpdatesBase64());
            m.lastModifiedBy = d.lastModifiedBy();
            m.lastModifiedDevice = d.lastModifiedDevice();
            m.lastSavedAt = d.lastSavedAt();
            return m;
        }

        WorkspaceStateDto toDto() {
            return new WorkspaceStateDto(
                    caseId, serverRevision, workflowStage, caseStatus, assignedAnalyst,
                    selectedTransactionIds, selectedEvidenceIds, inspectedTransactionId,
                    activeFilters, expandedPanels, scrollPosition, exposureCalculation,
                    escalationDraft, conflicts, quarantinedCommands, yjsUpdatesBase64,
                    lastModifiedBy, lastModifiedDevice, lastSavedAt
            );
        }
    }
}
