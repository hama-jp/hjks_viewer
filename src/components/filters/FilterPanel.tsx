"use client";

import { useEffect, useMemo, useState } from "react";
import { AREAS, FORMATS, MAINTEMODES } from "@/lib/constants";
import type { NormalizedOutage } from "@/types/outage";
import { ModeDot } from "@/components/common/ModeLabel";
import CheckboxGroup, { toggleInSet } from "./CheckboxGroup";
import DateRangeFilter from "./DateRangeFilter";
import { useFilters } from "./useFilters";

const SEARCH_DEBOUNCE_MS = 300;

function countBy(records: NormalizedOutage[], key: "area" | "format"): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const r of records) counts[r[key]] = (counts[r[key]] ?? 0) + 1;
  return counts;
}

type FilterPanelProps = {
  /** 選択肢に添える件数の集計対象（フィルター適用前） */
  records: NormalizedOutage[];
};

/** 一覧・タイムライン共通の絞り込みバー。 */
export default function FilterPanel({ records }: FilterPanelProps) {
  const { filters, setFilter, resetFilters, hasActiveFilters } = useFilters();
  const areaCounts = useMemo(() => countBy(records, "area"), [records]);
  const formatCounts = useMemo(() => countBy(records, "format"), [records]);

  // Local state lets typing feel instant; URL is updated only after the user pauses.
  const [searchInput, setSearchInput] = useState(filters.searchText);
  const [lastCommitted, setLastCommitted] = useState(filters.searchText);

  // If the URL value changes externally (e.g. filter reset), adopt it as the new baseline.
  // This is React's "adjusting state during render" pattern and avoids an extra effect/render.
  if (filters.searchText !== lastCommitted) {
    setLastCommitted(filters.searchText);
    setSearchInput(filters.searchText);
  }

  useEffect(() => {
    if (searchInput === lastCommitted) return;
    const handle = window.setTimeout(() => {
      setLastCommitted(searchInput);
      setFilter("searchText", searchInput);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [searchInput, lastCommitted, setFilter]);

  return (
    <section aria-label="絞り込み" className="relative z-20 flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-72">
        <svg
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="検索"
          placeholder="発電所名、事業者名、原因で検索"
          className="h-10 w-full rounded-lg border border-line-strong bg-surface pr-3 pl-9 text-base placeholder:text-muted sm:text-sm"
        />
      </div>

      <CheckboxGroup
        label="エリア"
        options={AREAS}
        selected={filters.areas}
        counts={areaCounts}
        onChange={(s) => setFilter("areas", s)}
      />
      <CheckboxGroup
        label="発電形式"
        options={FORMATS}
        selected={filters.formats}
        counts={formatCounts}
        onChange={(s) => setFilter("formats", s)}
      />
      <DateRangeFilter dateFrom={filters.dateFrom} dateTo={filters.dateTo} onChange={setFilter} />
      <div role="group" aria-label="停止区分" className="flex flex-wrap gap-2">
        {Object.entries(MAINTEMODES).map(([code, name]) => {
          const pressed = filters.maintemodes.has(code);
          return (
            <button
              key={code}
              type="button"
              aria-pressed={pressed}
              onClick={() => setFilter("maintemodes", toggleInSet(filters.maintemodes, code))}
              className={`control px-2.5 ${pressed ? "border-ink bg-sunken font-medium" : ""}`}
            >
              <ModeDot code={code} />
              {name}
            </button>
          );
        })}
      </div>
      {hasActiveFilters && (
        <button type="button" onClick={resetFilters} className="text-link h-10 px-2">
          条件をクリア
        </button>
      )}
    </section>
  );
}
