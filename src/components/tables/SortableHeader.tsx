"use client";

import type { SortKey, SortDir } from "@/lib/filter-utils";

type SortableHeaderProps = {
  label: string;
  sortKey: SortKey;
  activeSortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  align?: "left" | "right";
  className?: string;
};

export default function SortableHeader({
  label,
  sortKey,
  activeSortKey,
  sortDir,
  onSort,
  align = "left",
  className = "",
}: SortableHeaderProps) {
  const isActive = activeSortKey === sortKey;
  return (
    <th
      scope="col"
      aria-sort={isActive ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
      className={`sticky top-14 z-[5] border-b border-line bg-surface p-0 font-normal first:rounded-tl-xl last:rounded-tr-xl ${
        align === "right" ? "text-right" : "text-left"
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`group inline-flex h-11 items-center gap-1 px-3 text-xs whitespace-nowrap ${
          isActive ? "font-semibold text-ink" : "text-muted hover:text-ink"
        } ${align === "right" ? "flex-row-reverse" : ""}`}
      >
        {label}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`h-3 w-3 transition-transform ${
            isActive ? "" : "opacity-0 group-hover:opacity-50"
          } ${isActive && sortDir === "desc" ? "rotate-180" : ""}`}
        >
          <path d="M12 19V5m-6 6 6-6 6 6" />
        </svg>
      </button>
    </th>
  );
}
