"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { formatDailyViews, watchDailyViews } from "../lib/daily-views";

const Counts = createContext<Record<string, number>>({});

export function DailyViewCounts({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => watchDailyViews(setCounts), []);
  return <Counts.Provider value={counts}>{children}</Counts.Provider>;
}

export function DailyViewCount({ work }: { work: string }) {
  const counts = useContext(Counts);
  const value = formatDailyViews(counts[work]);
  return (
    <span
      data-daily-work={work}
      data-nosnippet=""
      title="작품 누적 조회수"
      className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M2 12s3.4-7 10-7 10 7 10 7-3.4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3.1" />
      </svg>
      조회 <span data-daily-value="">{value === "—" ? value : value + "회"}</span>
    </span>
  );
}
