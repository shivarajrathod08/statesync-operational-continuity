'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PriorityBadge, RiskBadge, StatusBadge } from '../ui/Badges';
import { formatInr } from '@/lib/format';
import type { DeviceId, FraudCase } from '@/types/statesync';

interface InvestigationTableProps {
  cases: FraudCase[];
  deviceId: DeviceId;
  searchQuery?: string;
}

export function InvestigationTable({
  cases,
  deviceId,
  searchQuery = '',
}: InvestigationTableProps) {
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [analystFilter, setAnalystFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<string>('24H');

  const analysts = useMemo(
    () => Array.from(new Set(cases.map((c) => c.assignedAnalyst))).sort(),
    [cases]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (q) {
        const hit =
          c.caseCode.toLowerCase().includes(q) ||
          c.customerName.toLowerCase().includes(q) ||
          c.transactions.some((t) => t.id.toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (riskFilter === 'CRITICAL' && c.riskScore < 85) return false;
      if (riskFilter === 'HIGH' && (c.riskScore < 70 || c.riskScore >= 85)) return false;
      if (riskFilter === 'MEDIUM' && (c.riskScore < 50 || c.riskScore >= 70)) return false;
      if (riskFilter === 'LOW' && c.riskScore >= 50) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (analystFilter !== 'ALL' && c.assignedAnalyst !== analystFilter) return false;
      if (dateRange === '24H' && c.lastActivity.includes('3h')) {
        // Keep all for 24h; placeholder filter realism
      }
      return true;
    });
  }, [cases, searchQuery, riskFilter, statusFilter, analystFilter, dateRange]);

  return (
    <div className="bg-surface border border-hairline rounded-lg shadow-card overflow-hidden">
      {/* Filter Toolbar */}
      <div className="px-4 py-3 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink-primary">
            Active Investigation Queue
          </h2>
          <span className="text-[11px] font-mono-tabular text-ink-secondary bg-mutedSurface border border-hairline px-2 py-0.5 rounded">
            {filtered.length} shown
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          >
            <option value="ALL">Risk Level: All</option>
            <option value="CRITICAL">Critical (85+)</option>
            <option value="HIGH">High (70–84)</option>
            <option value="MEDIUM">Medium (50–69)</option>
            <option value="LOW">Low (&lt;50)</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          >
            <option value="ALL">Status: All</option>
            <option value="Under Review">Under Review</option>
            <option value="Escalated">Escalated</option>
            <option value="Pending Info">Pending Info</option>
            <option value="Triaged">Triaged</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            aria-label="Filter by assigned analyst"
            value={analystFilter}
            onChange={(e) => setAnalystFilter(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          >
            <option value="ALL">Analyst: All</option>
            {analysts.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="h-8 text-xs bg-mutedSurface border border-hairline rounded-md px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
          >
            <option value="24H">Last 24 Hours</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Dense Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-mutedSurface text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              <th className="py-2.5 px-4">Case ID</th>
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3 text-right">Transaction Amount</th>
              <th className="py-2.5 px-3">Risk Score</th>
              <th className="py-2.5 px-3">Priority</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Assigned Analyst</th>
              <th className="py-2.5 px-3">Last Activity</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="py-8 text-center text-ink-secondary text-xs"
                >
                  No investigation cases match the active filters.
                </td>
              </tr>
            ) : (
              filtered.map((fc) => (
                <tr
                  key={fc.id}
                  className="hover:bg-mutedSurface/80 transition-colors h-11"
                >
                  <td className="py-2 px-4 font-mono-tabular font-semibold text-brand">
                    {fc.caseCode}
                  </td>
                  <td className="py-2 px-3 font-medium text-ink-primary">
                    <div>{fc.customerName}</div>
                    <div className="text-[11px] text-ink-secondary font-mono-tabular">
                      {fc.accountNumber}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-ink-primary">
                    {formatInr(fc.transactionAmountInr)}
                  </td>
                  <td className="py-2 px-3">
                    <RiskBadge score={fc.riskScore} />
                  </td>
                  <td className="py-2 px-3">
                    <PriorityBadge priority={fc.priority} />
                  </td>
                  <td className="py-2 px-3">
                    <StatusBadge status={fc.status} />
                  </td>
                  <td className="py-2 px-3 text-ink-secondary font-medium">
                    {fc.assignedAnalyst}
                  </td>
                  <td className="py-2 px-3 font-mono-tabular text-ink-secondary">
                    {fc.lastActivity}
                  </td>
                  <td className="py-2 px-4 text-right">
                    <Link
                      href={`/workspace/${fc.id}?device=${deviceId}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-brand hover:bg-brand-hover text-white text-[11px] font-medium transition-colors"
                    >
                      <span>Open Workspace</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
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
