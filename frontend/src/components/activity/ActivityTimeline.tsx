'use client';

import React, { useMemo, useState } from 'react';
import { StatusBadge } from '../ui/Badges';
import { formatTimeIst } from '@/lib/format';
import type { AuditEvent } from '@/types/statesync';

interface ActivityTimelineProps {
  events: AuditEvent[];
  compact?: boolean;
}

export function ActivityTimeline({ events, compact = false }: ActivityTimelineProps) {
  const [deviceFilter, setDeviceFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const eventTypes = useMemo(
    () => Array.from(new Set(events.map((e) => e.eventType))).sort(),
    [events]
  );

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (deviceFilter !== 'ALL' && e.deviceId !== deviceFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && e.eventType !== typeFilter) return false;
      return true;
    });
  }, [events, deviceFilter, statusFilter, typeFilter]);

  if (compact) {
    return (
      <div className="space-y-3">
        {events.slice(0, 6).map((evt, idx) => (
          <div key={evt.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`w-2 h-2 rounded-full mt-1.5 ${
                  evt.status === 'Rejected' || evt.status === 'Restricted'
                    ? 'bg-sync-crimson'
                    : evt.status === 'Conflicted' || evt.status === 'Offline'
                      ? 'bg-sync-amber'
                      : 'bg-sync-emerald'
                }`}
              />
              {idx < Math.min(events.length, 6) - 1 && (
                <span className="w-px flex-1 bg-hairline my-1" />
              )}
            </div>
            <div className="pb-1 min-w-0">
              <div className="text-xs font-medium text-ink-primary truncate">
                {evt.eventType.replace(/_/g, ' ')}
              </div>
              <div className="text-[11px] text-ink-secondary mt-0.5 line-clamp-2">
                {evt.description}
              </div>
              <div className="text-[10px] font-mono-tabular text-ink-secondary mt-1">
                {formatTimeIst(evt.timestamp)} • {evt.deviceId} • Rev {evt.revision}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
      <div className="px-4 py-3 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink-primary">
            Chronological Operational &amp; Sync Audit Stream
          </h2>
          <span className="text-[11px] font-mono-tabular text-ink-secondary bg-mutedSurface border border-hairline px-2 py-0.5 rounded">
            {filtered.length} events
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by event type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary"
          >
            <option value="ALL">Event Type: All</option>
            {eventTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by device"
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary"
          >
            <option value="ALL">Device: All</option>
            <option value="device-A">device-A</option>
            <option value="device-B">device-B</option>
            <option value="server">server</option>
          </select>

          <select
            aria-label="Filter by sync status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary"
          >
            <option value="ALL">Status: All</option>
            <option value="Synced">Synced</option>
            <option value="Queued">Queued</option>
            <option value="Conflicted">Conflicted</option>
            <option value="Rejected">Rejected</option>
            <option value="Restricted">Restricted</option>
            <option value="Offline">Offline</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-mutedSurface text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              <th className="py-2.5 px-4">Timestamp</th>
              <th className="py-2.5 px-3">Event Type</th>
              <th className="py-2.5 px-3">Description / Payload</th>
              <th className="py-2.5 px-3">Device</th>
              <th className="py-2.5 px-3">Actor</th>
              <th className="py-2.5 px-3">Rev</th>
              <th className="py-2.5 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  No audit events recorded for the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((evt) => (
                <tr key={evt.id} className="hover:bg-mutedSurface/60 transition-colors">
                  <td className="py-2.5 px-4 font-mono-tabular text-ink-secondary whitespace-nowrap">
                    {formatTimeIst(evt.timestamp)}
                  </td>
                  <td className="py-2.5 px-3 font-mono-tabular font-semibold text-ink-primary whitespace-nowrap">
                    {evt.eventType}
                  </td>
                  <td className="py-2.5 px-3 text-ink-primary max-w-md">
                    {evt.description}
                  </td>
                  <td className="py-2.5 px-3 font-mono-tabular text-brand whitespace-nowrap">
                    {evt.deviceId}
                  </td>
                  <td className="py-2.5 px-3 text-ink-secondary whitespace-nowrap">
                    {evt.actor}
                  </td>
                  <td className="py-2.5 px-3 font-mono-tabular text-ink-primary">
                    Rev {evt.revision}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <StatusBadge status={evt.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
