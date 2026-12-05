import React, { Suspense } from 'react';
import { WorkspaceClient } from '@/components/workspace/WorkspaceClient';

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = await params;

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-ink-secondary font-mono-tabular">
          Reconstructing operational workspace...
        </div>
      }
    >
      <WorkspaceClient caseId={caseId} />
    </Suspense>
  );
}
