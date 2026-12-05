'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  mono?: boolean;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-secondary" />}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="text-ink-secondary hover:text-ink-primary font-medium transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={`font-semibold text-ink-primary ${
                  item.mono ? 'font-mono-tabular' : ''
                }`}
              >
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
