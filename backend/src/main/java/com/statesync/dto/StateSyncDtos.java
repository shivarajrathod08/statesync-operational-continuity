package com.statesync.dto;

import java.util.List;
import java.util.Map;

public class StateSyncDtos {

    public record TransactionItem(
            String id,
            String timestamp,
            String sourceAccount,
            String destinationAccount,
            String counterparty,
            String channel,
            long amountInr,
            int riskScore,
            String status,
            List<String> relatedEvidenceIds
    ) {}

    public record EvidenceItem(
            String id,
            String title,
            String category,
            String status,
            String sizeLabel,
            String capturedAt,
            String summary,
            String transactionId
    ) {}

    public record RiskSignal(
            String id,
            String title,
            String severity,
            String detail,
            String metric
    ) {}

    public record FraudCaseDto(
            String id,
            String caseCode,
            String customerName,
            String entityId,
            String accountNumber,
            String kycTier,
            String location,
            long transactionAmountInr,
            int riskScore,
            String priority,
            String status,
            String assignedAnalyst,
            String lastActivity,
            String description,
            List<TransactionItem> transactions,
            List<EvidenceItem> evidenceItems,
            List<RiskSignal> riskSignals
    ) {}

    public record ActiveFilters(
            int minRiskScore,
            String channel,
            String status,
            String searchQuery
    ) {}

    public record ExposureCalculation(
            long selectedTransactionExposureInr,
            long layeringExposureInr,
            long recoveryOffsetInr,
            long netCalculatedExposureInr
    ) {}

    public record EscalationDraft(
            String reason,
            String severity,
            String summary,
            String recommendedAction,
            String complianceReference,
            String approverRole,
            String status,
            int completionPercentage,
            List<String> supportingEvidenceIds
    ) {}

    public record FieldConflict(
            String id,
            String fieldName,
            String fieldLabel,
            String originalValue,
            long baseRevision,
            String localDeviceId,
            String localValue,
            String localTimestamp,
            String serverDeviceId,
            String serverValue,
            String serverTimestamp,
            long serverRevision,
            String status
    ) {}

    public record QuarantinedCommand(
            String id,
            String commandType,
            String deviceId,
            String actor,
            String reason,
            String queuedAt,
            String status,
            Map<String, Object> payload
    ) {}

    public record WorkspaceStateDto(
            String caseId,
            long serverRevision,
            String workflowStage,
            String caseStatus,
            String assignedAnalyst,
            List<String> selectedTransactionIds,
            List<String> selectedEvidenceIds,
            String inspectedTransactionId,
            ActiveFilters activeFilters,
            List<String> expandedPanels,
            int scrollPosition,
            ExposureCalculation exposureCalculation,
            EscalationDraft escalationDraft,
            List<FieldConflict> conflicts,
            List<QuarantinedCommand> quarantinedCommands,
            List<String> yjsUpdatesBase64,
            String lastModifiedBy,
            String lastModifiedDevice,
            String lastSavedAt
    ) {}

    public record SyncOperation(
            String opId,
            String type,
            String field,
            Object value,
            Object previousValue,
            String yjsUpdateBase64,
            String timestamp
    ) {}

    public record SyncRequest(
            String deviceId,
            String actor,
            long baseRevision,
            List<SyncOperation> operations
    ) {}

    public record SyncOpOutcome(
            String opId,
            String type,
            String outcome,
            String message
    ) {}

    public record SyncResponse(
            long serverRevision,
            List<SyncOpOutcome> outcomes,
            WorkspaceStateDto state
    ) {}

    public record ReconstructRequest(
            String deviceId,
            String actor,
            long lastKnownRevision,
            int localPendingCount,
            boolean hadOfflineChanges,
            String lastActiveAt
    ) {}

    public record RestoredItem(
            String label,
            String value,
            String detail,
            String status
    ) {}

    public record SessionChangeItem(
            String id,
            String title,
            String badgeText,
            String category,
            String timestamp
    ) {}

    public record PermissionStatusDto(
            String actor,
            String role,
            boolean canEdit,
            boolean canSubmitEscalation,
            boolean canApproveEscalation,
            String status,
            String revokedReason,
            String updatedAt
    ) {}

    public record ReconstructionResponse(
            String caseId,
            String deviceId,
            long fromRevision,
            long toRevision,
            boolean showBriefing,
            String heading,
            String subheading,
            List<RestoredItem> restoredItems,
            List<SessionChangeItem> changesSinceLastSession,
            String recommendedNextStep,
            PermissionStatusDto permissionStatus,
            WorkspaceStateDto state
    ) {}

    public record ResolveConflictRequest(
            String deviceId,
            String actor,
            String strategy,
            String chosenValue,
            long expectedServerRevision
    ) {}

    public record AuditEventDto(
            String id,
            String caseId,
            String timestamp,
            String eventType,
            String description,
            String deviceId,
            String actor,
            long revision,
            String status
    ) {}

    public record EscalationActionRequest(
            String deviceId,
            String actor,
            EscalationDraft draft
    ) {}

    public record EscalationActionResponse(
            boolean accepted,
            String status,
            String message,
            String quarantinedCommandId,
            WorkspaceStateDto state
    ) {}
}
