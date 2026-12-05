export function formatInr(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function formatTimeIst(isoOrTime: string | null | undefined): string {
  if (!isoOrTime) return '--:--:--';
  const parsed = new Date(isoOrTime);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrTime;
  }
  return parsed.toLocaleTimeString('en-IN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Kolkata',
  }) + ' IST';
}

export function formatStageLabel(stage: string): string {
  switch (stage) {
    case 'DEEP_DIVE':
      return 'Deep Dive';
    case 'EVIDENCE_SCRATCHPAD':
      return 'Evidence Scratchpad';
    case 'ESCALATION':
      return 'Escalation';
    default:
      return 'Triage';
  }
}

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
}

export function getWsBaseUrl(): string {
  return process.env.NEXT_PUBLIC_WS_BASE_URL || 'ws://localhost:8080';
}
