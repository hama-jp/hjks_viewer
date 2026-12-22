"use client";

import { Suspense, useMemo, useState } from "react";
import type { NormalizedOutage } from "@/types/outage";
import { applyFilters, applySort } from "@/lib/filter-utils";
import { STATUS_LABELS, getOutageStatus, type OutageStatus } from "@/lib/outage-utils";
import {
  TIMELINE_RANGES,
  addDays,
  getDefaultFrom,
  startOfDay,
  type TimelineRange,
} from "@/lib/timeline-utils";
import { useOutageData } from "@/hooks/useOutageData";
import { useUrlParams } from "@/hooks/useUrlParams";
import { useFilters } from "@/components/filters/useFilters";
import { useTableState } from "@/components/tables/useTableState";
import FilterPanel from "@/components/filters/FilterPanel";
import OutageTable from "@/components/tables/OutageTable";
import OutageTimelineChart from "@/components/charts/OutageTimelineChart";
import OutageDetail from "@/components/outages/OutageDetail";
import Pagination from "@/components/tables/Pagination";
import SegmentedControl from "@/components/common/SegmentedControl";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import ErrorBoundary from "@/components/common/ErrorBoundary";

type View = "list" | "timeline";
type StatusTab = Exclude<OutageStatus, "restored"> | "all";

const STATUS_TABS: StatusTab[] = ["active", "scheduled", "undated", "all"];

function parseStatus(raw: string | null): StatusTab {
  return STATUS_TABS.includes(raw as StatusTab) ? (raw as StatusTab) : "active";
}

type ViewProps = {
  records: NormalizedOutage[];
  nowMs: number;
  onSelect: (record: NormalizedOutage) => void;
};

function ListView({ records, nowMs, onSelect }: ViewProps) {
  const { searchParams, updateParams } = useUrlParams();
  const status = parseStatus(searchParams.get("status"));
  const { sortKey, sortDir, currentPage, pageSize, setSort, setPage } = useTableState(
    status === "scheduled" ? "asc" : "desc"
  );

  const groups = useMemo(() => {
    const result: Record<StatusTab, NormalizedOutage[]> = {
      active: [],
      scheduled: [],
      undated: [],
      all: records,
    };
    for (const r of records) {
      const s = getOutageStatus(r, nowMs);
      if (s !== "restored") result[s].push(r);
    }
    return result;
  }, [records, nowMs]);

  const sorted = useMemo(
    () => applySort(groups[status], sortKey, sortDir),
    [groups, status, sortKey, sortDir]
  );
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(1, currentPage), totalPages);
  const first = (page - 1) * pageSize;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          label="状態"
          value={status}
          onChange={(s) =>
            updateParams({ status: s === "active" ? null : s, sort: null, dir: null, page: null })
          }
          options={STATUS_TABS.map((s) => ({
            value: s,
            label: (
              <>
                {s === "all" ? "すべて" : STATUS_LABELS[s]}{" "}
                <span className="tabular-nums">{groups[s].length.toLocaleString()}</span>
              </>
            ),
          }))}
        />
        {sorted.length > 0 && (
          <p className="text-sm text-muted tabular-nums">
            {sorted.length.toLocaleString()}件中 {(first + 1).toLocaleString()}〜
            {Math.min(first + pageSize, sorted.length).toLocaleString()}件
          </p>
        )}
      </div>
      <div className="panel">
        {sorted.length === 0 ? (
          <EmptyState
            message="該当する停止情報はありません"
            detail="絞り込み条件か、上の状態の切り替えを変えてください。"
          />
        ) : (
          <OutageTable
            records={sorted.slice(first, first + pageSize)}
            nowMs={nowMs}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={setSort}
            onSelect={onSelect}
          />
        )}
      </div>
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={(p) => {
          setPage(p);
          window.scrollTo({ top: 0 });
        }}
      />
    </>
  );
}

function TimelineView({ records, nowMs, onSelect }: ViewProps) {
  const { searchParams, updateParams } = useUrlParams();
  const rawRange = searchParams.get("range") ?? "";
  const range: TimelineRange = rawRange in TIMELINE_RANGES ? (rawRange as TimelineRange) : "1m";
  const defaultFrom = getDefaultFrom(nowMs, range);
  const offset = parseInt(searchParams.get("offset") ?? "0", 10) || 0;
  const { days } = TIMELINE_RANGES[range];
  const step = Math.round(days / 2);
  const from = startOfDay(addDays(defaultFrom, offset * step));
  const lastDay = new Date(addDays(from, days - 1));
  const firstDay = new Date(from);
  const formatDay = (d: Date) => `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;

  const move = (next: number) => updateParams({ offset: next === 0 ? null : String(next) });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl
          label="表示期間"
          value={range}
          onChange={(r) => updateParams({ range: r === "1m" ? null : r, offset: null })}
          options={(Object.keys(TIMELINE_RANGES) as TimelineRange[]).map((r) => ({
            value: r,
            label: TIMELINE_RANGES[r].label,
          }))}
        />
        <div className="flex items-center gap-1">
          <button type="button" className="control" aria-label="前の期間" onClick={() => move(offset - 1)}>
            ←
          </button>
          <button type="button" className="control" disabled={offset === 0} onClick={() => move(0)}>
            今日
          </button>
          <button type="button" className="control" aria-label="次の期間" onClick={() => move(offset + 1)}>
            →
          </button>
        </div>
        <p className="text-sm tabular-nums">
          {formatDay(firstDay)} 〜 {formatDay(lastDay)}
        </p>
      </div>
      <div className="panel">
        <OutageTimelineChart
          records={records}
          from={from}
          range={range}
          nowMs={nowMs}
          onSelect={onSelect}
        />
      </div>
    </>
  );
}

function OutagesContent() {
  const { loading, error, records, retry } = useOutageData();
  const { filters } = useFilters();
  const { searchParams, updateParams } = useUrlParams();
  const [nowMs] = useState(() => Date.now());
  const [selected, setSelected] = useState<NormalizedOutage | null>(null);

  const view: View = searchParams.get("view") === "timeline" ? "timeline" : "list";
  const filtered = useMemo(() => applyFilters(records, filters), [records, filters]);
  // 選択肢の件数は、一覧では表示中の状態（停止中・予定など）に合わせる
  const status = view === "list" ? parseStatus(searchParams.get("status")) : "all";
  const countTarget = useMemo(
    () =>
      status === "all" ? records : records.filter((r) => getOutageStatus(r, nowMs) === status),
    [records, status, nowMs]
  );
  const ViewComponent = view === "timeline" ? TimelineView : ListView;

  return (
    <div className="page">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">停止情報</h1>
        <SegmentedControl<View>
          label="表示形式"
          value={view}
          onChange={(v) => updateParams({ view: v === "list" ? null : v, page: null })}
          options={[
            { value: "list", label: "一覧" },
            { value: "timeline", label: "タイムライン" },
          ]}
        />
      </div>

      <div className="mb-4">
        <FilterPanel records={countTarget} />
      </div>

      {loading ? (
        <div className="panel">
          <LoadingSpinner message="停止情報を読み込み中" />
        </div>
      ) : error ? (
        <div className="panel">
          <EmptyState
            message="停止情報を読み込めませんでした"
            detail={error}
            action={{ label: "再読み込み", onClick: retry }}
          />
        </div>
      ) : (
        <ErrorBoundary>
          <ViewComponent records={filtered} nowMs={nowMs} onSelect={setSelected} />
        </ErrorBoundary>
      )}

      <OutageDetail
        record={selected}
        allRecords={records}
        nowMs={nowMs}
        onSelect={setSelected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

export default function OutagesPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <h1 className="mb-5 text-2xl font-bold tracking-tight">停止情報</h1>
          <div className="panel">
            <LoadingSpinner />
          </div>
        </div>
      }
    >
      <OutagesContent />
    </Suspense>
  );
}
