'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  badgeText: string;
  badgeTone?: 'emerald' | 'crimson' | 'amber' | 'neutral' | 'blue';
  icon: LucideIcon;
  iconColorClass?: string;
}

export function MetricCard({
  title,
  value,
  badgeText,
  badgeTone = 'neutral',
  icon: Icon,
  iconColorClass = 'text-brand',
}: MetricCardProps) {
  const badgeStyles: Record<NonNullable<MetricCardProps['badgeTone']>, string> = {
    emerald: 'text-sync-emerald bg-sync-emeraldBg border-sync-emeraldBorder',
    crimson: 'text-sync-crimson bg-sync-crimsonBg border-sync-crimsonBorder',
    amber: 'text-sync-amber bg-sync-amberBg border-sync-amberBorder',
    blue: 'text-brand bg-brand-tint border-brand-border',
    neutral: 'text-ink-secondary bg-mutedSurface border-hairline',
  };

  return (
    <div className="bg-surface border border-hairline rounded-lg p-4 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-ink-secondary">{title}</span>
        <Icon className={`w-4 h-4 ${iconColorClass}`} />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold text-ink-primary font-mono-tabular tracking-tight">
          {value}
        </span>
        <span
          className={`text-[11px] font-medium px-2 py-0.5 rounded border font-mono-tabular ${badgeStyles[badgeTone]}`}
        >
          {badgeText}
        </span>
      </div>
    </div>
  );
}
