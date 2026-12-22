"use client";

import { useCallback } from "react";
import { useUrlParams } from "@/hooks/useUrlParams";
import type { SortKey, SortDir } from "@/lib/filter-utils";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

const VALID_SORT_KEYS: SortKey[] = ["areaName", "company", "name", "unitname", "maxcapacity", "downcapacity", "maintemodeName", "assortmentName", "startdt", "restartschdt", "upddt", "outlook"];
const VALID_SORT_DIRS: SortDir[] = ["asc", "desc"];

export function useTableState(defaultDir: SortDir = "desc") {
  const { searchParams, updateParams } = useUrlParams();

  const rawSort = searchParams.get("sort");
  const sortKey: SortKey = VALID_SORT_KEYS.includes(rawSort as SortKey) ? (rawSort as SortKey) : "startdt";
  const rawDir = searchParams.get("dir");
  const sortDir: SortDir = VALID_SORT_DIRS.includes(rawDir as SortDir) ? (rawDir as SortDir) : sortKey === "startdt" ? defaultDir : "asc";
  const currentPage = parseInt(searchParams.get("page") ?? "1", 10) || 1;
  const pageSize = DEFAULT_PAGE_SIZE;

  const setSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        updateParams({ sort: key, dir: sortDir === "asc" ? "desc" : "asc", page: null });
      } else {
        // 更新日時・出力は大きい（新しい）順から見ることが多い
        const dir = key === "upddt" || key === "maxcapacity" || key === "downcapacity" ? "desc" : "asc";
        updateParams({ sort: key, dir, page: null });
      }
    },
    [sortKey, sortDir, updateParams]
  );

  const setPage = useCallback(
    (page: number) => {
      updateParams({ page: String(page) });
    },
    [updateParams]
  );

  return { sortKey, sortDir, currentPage, pageSize, setSort, setPage };
}
