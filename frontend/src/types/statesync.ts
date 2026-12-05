export type WorkflowStage = 'TRIAGE' | 'DEEP_DIVE' | 'EVIDENCE_SCRATCHPAD' | 'ESCALATION';

export type DeviceId = 'device-A' | 'device-B';

export interface TransactionItem {
  id: string;
  timestamp: string;
  sourceAccount: string;
  destinationAccount: string;
  counterparty: string;
  channel: string;
  amountInr: number;
  riskScore: number;
  status: string;
  relatedEvidenceIds: string[];
}

export interface EvidenceItem {
  id: string;
  title: string;
  category: string;
  status: string;
  sizeLabel: string;
  capturedAt: string;
  summary: string;
  transactionId: string;
}

export interface RiskSignal {
  id: string;
  title: string;
  severity: string;
  detail: string;
  metric: string;
}

export interface FraudCase {
  id: string;
  caseCode: string;
  customerName: string;
  entityId: string;
  accountNumber: string;
  kycTier: string;
  location: string;
  transactionAmountInr: number;
  riskScore: number;
  priority: string;
  status: string;
  assignedAnalyst: string;
  lastActivity: string;
  description: string;
  transactions: TransactionItem[];
  evidenceItems: EvidenceItem[];
  riskSignals: RiskSignal[];
}

export interface ActiveFilters {
  minRiskScore: number;
  channel: string;
  status: string;
  searchQuery: string;
}

export interface ExposureCalculation {
  selectedTransactionExposureInr: number;
  layeringExposureInr: number;
  recoveryOffsetInr: number;
  netCalculatedExposureInr: number;
}

export interface EscalationDraft {
  reason: string;
  severity: string;
  summary: string;
  recommendedAction: string;
  complianceReference: string;
  approverRole: string;
  status: 'DRAFT_LOCAL' | 'PENDING_SUBMISSION' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  completionPercentage: number;
  supportingEvidenceIds: string[];
}

export interface FieldConflict {
  id: string;
  fieldName: string;
  fieldLabel: string;
  originalValue: string;
  baseRevision: number;
  localDeviceId: string;
  localValue: string;
  localTimestamp: string;
  serverDeviceId: string;
  serverValue: string;
  serverTimestamp: string;
  serverRevision: number;
  status: 'PENDING_REVIEW' | 'RESOLVED';
}

export interface QuarantinedCommand {
  id: string;
  commandType: string;
  deviceId: string;
  actor: string;
  reason: string;
  queuedAt: string;
  status: string;
  payload: Record<string, unknown>;
}

export interface WorkspaceState {
  caseId: string;
  serverRevision: number;
  workflowStage: WorkflowStage;
  caseStatus: string;
  assignedAnalyst: string;
  selectedTransactionIds: string[];
  selectedEvidenceIds: string[];
  inspectedTransactionId: string | null;
  activeFilters: ActiveFilters;
  expandedPanels: string[];
  scrollPosition: number;
  exposureCalculation: ExposureCalculation;
  escalationDraft: EscalationDraft;
  conflicts: FieldConflict[];
  quarantinedCommands: QuarantinedCommand[];
  yjsUpdatesBase64: string[];
  lastModifiedBy: string;
  lastModifiedDevice: string;
  lastSavedAt: string;
}

export interface SyncOperation {
  opId: string;
  type: string;
  field?: string;
  value?: unknown;
  previousValue?: unknown;
  yjsUpdateBase64?: string;
  timestamp: string;
}

export interface SyncOpOutcome {
  opId: string;
  type: string;
  outcome: 'APPLIED' | 'CONFLICT' | 'QUARANTINED' | 'IGNORED';
  message: string;
}

export interface SyncResponse {
  serverRevision: number;
  outcomes: SyncOpOutcome[];
  state: WorkspaceState;
}

export interface RestoredItem {
  label: string;
  value: string;
  detail: string;
  status: string;
}

export interface SessionChangeItem {
  id: string;
  title: string;
  badgeText: string;
  category: 'REMOTE' | 'MERGED' | 'CONFLICT' | 'RESTRICTED';
  timestamp: string;
}

export interface PermissionStatus {
  actor: string;
  role: string;
  canEdit: boolean;
  canSubmitEscalation: boolean;
  canApproveEscalation: boolean;
  status: 'ACTIVE' | 'REVOKED';
  revokedReason: string | null;
  updatedAt: string;
}

export interface ReconstructionResponse {
  caseId: string;
  deviceId: string;
  fromRevision: number;
  toRevision: number;
  showBriefing: boolean;
  heading: string;
  subheading: string;
  restoredItems: RestoredItem[];
  changesSinceLastSession: SessionChangeItem[];
  recommendedNextStep: string;
  permissionStatus: PermissionStatus;
  state: WorkspaceState;
}

export interface AuditEvent {
  id: string;
  caseId: string;
  timestamp: string;
  eventType: string;
  description: string;
  deviceId: string;
  actor: string;
  revision: number;
  status: string;
}

export interface EscalationActionResponse {
  accepted: boolean;
  status: string;
  message: string;
  quarantinedCommandId: string | null;
  state: WorkspaceState;
}

export interface TelemetryLogItem {
  id: string;
  timestamp: string;
  event: string;
  detail: string;
  tone: 'emerald' | 'amber' | 'crimson' | 'blue' | 'slate';
}
