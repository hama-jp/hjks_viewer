"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import type { NormalizedOutage } from "@/types/outage";
import { AREAS, MAINTEMODES, MAINTEMODE_CSS_COLORS } from "@/lib/constants";
import { parseOutageDate } from "@/lib/date-utils";
import {
  buildBreakdown,
  formatMw,
  getOutageStatus,
  getUnitKey,
  isMajorTrouble,
  uniqueByUnit,
  type Metric,
} from "@/lib/outage-utils";
import { DAY_MS } from "@/lib/timeline-utils";
import { applySort, parseSet } from "@/lib/filter-utils";
import { useOutageData } from "@/hooks/useOutageData";
import { useUrlParams } from "@/hooks/useUrlParams";
import BreakdownChart from "@/components/charts/BreakdownChart";
import ChartCard from "@/components/common/ChartCard";
import EmptyState from "@/components/common/EmptyState";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { ModeDot } from "@/components/common/ModeLabel";
import SegmentedControl from "@/components/common/SegmentedControl";
import CheckboxGroup from "@/components/filters/CheckboxGroup";
import OutageDetail from "@/components/outages/OutageDetail";
import OutageListItem from "@/components/outages/OutageListItem";

/** これより長く続いている停止は「最近のできごと」ではないため別枠で件数だけ示す */
const LONG_TERM_MS = 365 * DAY_MS;
const MAJOR_OUTAGE_ITEMS = 8;

type MajorSort = "startdt" | "downcapacity" | "upddt";

function sumCapacity(records: NormalizedOutage[]): number {
  return records.reduce((sum, r) => sum + r.downcapacity, 0);
}

function Summary({ records }: { records: NormalizedOutage[] }) {
  const total = sumCapacity(records);
  const modes = Object.entries(MAINTEMODES).map(([code, name]) => {
    const items = records.filter((r) => r.maintemode === code);
    return { code, name, count: items.length, capacity: sumCapacity(items) };
  });

  return (
    <section className="panel p-4 sm:p-6" aria-label="停止中の合計">
      <h2 className="text-sm text-muted">停止容量合計</h2>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className="text-4xl font-semibold tracking-tight sm:text-5xl">
          {formatMw(total)}
          <span className="ml-1.5 text-lg font-normal text-muted">MW</span>
        </span>
        <span className="text-lg">{records.length.toLocaleString()}件が停止中</span>
      </p>
      <div className="mt-5 flex h-3 gap-0.5" aria-hidden="true">
        {modes
          .filter((m) => m.capacity > 0)
          .map((m) => (
            <span
              key={m.code}
              className="first:rounded-l last:rounded-r"
              style={{
                width: `${(m.capacity / total) * 100}%`,
                backgroundColor: MAINTEMODE_CSS_COLORS[m.code],
              }}
            />
          ))}
      </div>
      <ul className="mt-3 -mb-2 grid gap-x-6 sm:grid-cols-3">
        {modes.map((m) => (
          <li key={m.code}>
            <Link
              href={`/outages?maintemodes=${m.code}`}
              className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-sunken sm:block"
            >
              <span className="flex items-center gap-1.5 text-sm">
                <ModeDot code={m.code} />
                {m.name}
              </span>
              <span className="block sm:mt-0.5">
                <span className="text-lg font-semibold">{formatMw(m.capacity)}</span>
                <span className="text-sm text-muted"> MW・{m.count.toLocaleString()}件</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">
        HJKSの登録を単純に合計した値です。同じユニットに複数の停止が登録されている場合は重複して数えています。
      </p>
    </section>
  );
}

function MajorOutages({
  records,
  nowMs,
  onSelect,
}: {
  records: NormalizedOutage[];
  nowMs: number;
  onSelect: (record: NormalizedOutage) => void;
}) {
  const [sort, setSort] = useState<MajorSort>("startdt");
  const { searchParams, updateParams } = useUrlParams();
  const areaParam = searchParams.get("areas");
  // URL の値は書き換えられるため、実在するエリアだけを使う
  const areas = useMemo(
    () => new Set([...parseSet(areaParam)].filter((code) => Object.hasOwn(AREAS, code))),
    [areaParam]
  );

  const { recent, longTerm, areaCounts } = useMemo(() => {
    const major = records.filter(isMajorTrouble);
    const recent = major.filter((r) => nowMs - parseOutageDate(r.startdt) <= LONG_TERM_MS);
    const recentUnits = uniqueByUnit(recent);
    const recentKeys = new Set(recentUnits.map(getUnitKey));
    const areaCounts: Record<string, number> = {};
    for (const r of recentUnits) areaCounts[r.area] = (areaCounts[r.area] ?? 0) + 1;
    return {
      recent,
      longTerm: uniqueByUnit(major).filter((r) => !recentKeys.has(getUnitKey(r))),
      areaCounts,
    };
  }, [records, nowMs]);

  const inArea = (r: NormalizedOutage) => areas.size === 0 || areas.has(r.area);
  const units = uniqueByUnit(applySort(recent.filter(inArea), sort, "desc"));
  const longTermCount = longTerm.filter(inArea).length;
  const areaQuery = [...areas].join(",");

  const items = units.slice(0, MAJOR_OUTAGE_ITEMS);

  return (
    <ChartCard
      title="大型電源の故障・計画外停止・出力低下"
      description={`停止容量30万kW（300 MW）以上、開始から1年以内の${units.length}ユニット${
        units.length > items.length ? `のうち${items.length}ユニット` : ""
      }。${longTermCount > 0 ? `1年を超えて続く${longTermCount}ユニットは除いています。` : ""}`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <CheckboxGroup
            label="エリア"
            options={AREAS}
            selected={areas}
            counts={areaCounts}
            onChange={(next) => updateParams({ areas: [...next].join(",") })}
          />
          <SegmentedControl<MajorSort>
            label="並び順"
            value={sort}
            onChange={setSort}
            options={[
              { value: "startdt", label: "開始が新しい順" },
              { value: "downcapacity", label: "容量順" },
              { value: "upddt", label: "更新順" },
            ]}
          />
        </div>
      }
    >
      {items.length === 0 ? (
        <EmptyState
          message="該当する停止はありません"
          action={
            areas.size > 0
              ? { label: "エリアの選択を解除", onClick: () => updateParams({ areas: null }) }
              : undefined
          }
        />
      ) : (
        <ul className="-mx-4 divide-y divide-line border-y border-line sm:-mx-5">
          {items.map((r) => (
            <li key={r.id}>
              <OutageListItem record={r} nowMs={nowMs} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4">
        <Link
          href={areaQuery ? `/outages?areas=${areaQuery}` : "/outages"}
          className="text-link"
        >
          {areaQuery ? "選択中のエリアの停止情報をすべて見る" : "停止中の情報をすべて見る"}
        </Link>
      </p>
    </ChartCard>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="停止情報を読み込み中" className="space-y-4">
      <div className="skeleton h-56" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="skeleton h-[480px]" />
        <div className="skeleton h-[480px]" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { loading, error, records: allRecords, retry } = useOutageData();
  const [nowMs] = useState(() => Date.now());
  const [metric, setMetric] = useState<Metric>("capacity");
  const [selected, setSelected] = useState<NormalizedOutage | null>(null);

  // 現時点で実際に停止しているもののみ集計する（将来の予定・復旧済みは除く）
  const records = useMemo(
    () => allRecords.filter((r) => getOutageStatus(r, nowMs) === "active"),
    [allRecords, nowMs]
  );

  const byArea = useMemo(
    () => buildBreakdown(records, metric, (r) => ({ code: r.area, label: r.areaName })),
    [records, metric]
  );
  const byFormat = useMemo(
    () => buildBreakdown(records, metric, (r) => ({ code: r.format, label: r.formatName })),
    [records, metric]
  );

  return (
    <ErrorBoundary>
      <div className="page">
        <h1 className="mb-5 text-2xl font-bold tracking-tight">現在の停止状況</h1>

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div className="panel">
            <EmptyState
              message="停止情報を読み込めませんでした"
              detail={error}
              action={{ label: "再読み込み", onClick: retry }}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <Summary records={records} />
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[3fr_2fr]">
              <Suspense fallback={<div className="skeleton h-[480px]" />}>
                <MajorOutages records={records} nowMs={nowMs} onSelect={setSelected} />
              </Suspense>
              <ChartCard
                title="停止中の内訳"
                action={
                  <SegmentedControl<Metric>
                    label="集計する値"
                    value={metric}
                    onChange={setMetric}
                    options={[
                      { value: "capacity", label: "容量" },
                      { value: "count", label: "件数" },
                    ]}
                  />
                }
              >
                <h3 className="mb-1 text-sm font-semibold">エリア別</h3>
                <BreakdownChart
                  rows={byArea}
                  metric={metric}
                  getHref={(code) => `/outages?areas=${code}`}
                />
                <h3 className="mt-6 mb-1 text-sm font-semibold">発電形式別</h3>
                <BreakdownChart
                  rows={byFormat}
                  metric={metric}
                  getHref={(code) => `/outages?formats=${code}`}
                />
              </ChartCard>
            </div>
          </div>
        )}

        <OutageDetail
          record={selected}
          allRecords={allRecords}
          nowMs={nowMs}
          onSelect={setSelected}
          onClose={() => setSelected(null)}
        />
      </div>
    </ErrorBoundary>
  );
}
