import type { NormalizedOutage } from "@/types/outage";
import { isUndeterminedDate } from "@/lib/date-utils";
import type { Filters } from "@/components/filters/useFilters";

/**
 * Parse a comma-separated URL parameter into a Set of strings.
 */
export function parseSet(param: string | null): Set<string> {
  return new Set(param?.split(",").filter(Boolean) ?? []);
}

/** 全角・半角と大文字・小文字の違いを吸収する（例: 「３号」と「3号」）。 */
function normalizeText(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

/**
 * Apply all active filters to the outage records.
 * Pure function — no side effects.
 */
export function applyFilters(
  records: NormalizedOutage[],
  filters: Filters
): NormalizedOutage[] {
  let data = records;

  if (filters.areas.size > 0) {
    data = data.filter((r) => filters.areas.has(r.area));
  }
  if (filters.formats.size > 0) {
    data = data.filter((r) => filters.formats.has(r.format));
  }
  if (filters.maintemodes.size > 0) {
    data = data.filter((r) => filters.maintemodes.has(r.maintemode));
  }

  if (filters.searchText) {
    const q = normalizeText(filters.searchText);
    data = data.filter((r) =>
      [r.company, r.name, r.unitname, r.areaName, r.formatName, r.factor].some(
        (field) => normalizeText(field).includes(q)
      )
    );
  }

  // Date range filter: startdt format is "YYYY/MM/DD HH:mm"
  // Simple string comparison works because the format is lexicographically ordered.
  if (filters.dateFrom) {
    // Convert "2024-01-15" (input type=date) to "2024/01/15" for comparison
    const from = filters.dateFrom.replace(/-/g, "/");
    data = data.filter((r) => r.startdt >= from);
  }
  if (filters.dateTo) {
    const to = filters.dateTo.replace(/-/g, "/") + " 23:59";
    data = data.filter((r) => r.startdt <= to);
  }

  return data;
}

export type SortKey =
  | "areaName"
  | "company"
  | "name"
  | "unitname"
  | "maxcapacity"
  | "downcapacity"
  | "maintemodeName"
  | "assortmentName"
  | "startdt"
  | "restartschdt"
  | "upddt"
  | "outlook";

export type SortDir = "asc" | "desc";

/**
 * Sort records by a given key and direction.
 * Returns a new array — does not mutate.
 */
export function applySort(
  records: NormalizedOutage[],
  sortKey: SortKey,
  sortDir: SortDir
): NormalizedOutage[] {
  const isDateKey = sortKey === "startdt" || sortKey === "restartschdt";
  return [...records].sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    if (isDateKey) {
      // 日付未定は並び順によらず末尾に置く
      const aMissing = !av || isUndeterminedDate(String(av));
      const bMissing = !bv || isUndeterminedDate(String(bv));
      if (aMissing !== bMissing) return aMissing ? 1 : -1;
    }
    if (typeof av === "number" && typeof bv === "number") {
      return sortDir === "asc" ? av - bv : bv - av;
    }
    const as = String(av ?? "");
    const bs = String(bv ?? "");
    return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
  });
}
