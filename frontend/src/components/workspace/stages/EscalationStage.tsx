'use client';

import React from 'react';
import { EscalationForm } from '@/components/workspace/EscalationForm';
import type {
  EscalationDraft,
  FraudCase,
  PermissionStatus,
  WorkspaceState,
} from '@/types/statesync';

interface EscalationStageProps {
  fraudCase: FraudCase;
  workspaceState: WorkspaceState;
  permissionStatus: PermissionStatus | null;
  isOffline: boolean;
  onChangeDraft: (partial: Partial<EscalationDraft>) => Promise<void>;
  onSubmit: () => Promise<{ ok: boolean; message: string }>;
  onApprove: () => Promise<{ ok: boolean; message: string }>;
}

export function EscalationStage({
  fraudCase,
  workspaceState,
  permissionStatus,
  isOffline,
  onChangeDraft,
  onSubmit,
  onApprove,
}: EscalationStageProps) {
  return (
    <EscalationForm
      draft={workspaceState.escalationDraft}
      evidenceItems={fraudCase.evidenceItems}
      selectedEvidenceIds={workspaceState.selectedEvidenceIds}
      netExposureInr={
        workspaceState.exposureCalculation.netCalculatedExposureInr
      }
      permissionStatus={permissionStatus}
      quarantinedCommands={workspaceState.quarantinedCommands}
      isOffline={isOffline}
      onChangeDraft={onChangeDraft}
      onSubmit={onSubmit}
      onApprove={onApprove}
    />
  );
}
