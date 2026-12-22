"use client";

import { Fragment, useMemo, useState, type CSSProperties } from "react";
import type { NormalizedOutage } from "@/types/outage";
import { MAINTEMODES, MAINTEMODE_CSS_COLORS } from "@/lib/constants";
import { formatDuration } from "@/lib/date-utils";
import {
  formatCompactDate,
  formatMw,
  formatRestartLabel,
  getFactorSummary,
} from "@/lib/outage-utils";
import {
  TIMELINE_RANGES,
  addDays,
  buildTicks,
  buildTimelineRows,
  type TimelineBar,
  type TimelineRange,
} from "@/lib/timeline-utils";
import EmptyState from "@/components/common/EmptyState";
import ModeLabel from "@/components/common/ModeLabel";

const ROWS_PER_STEP = 100;
const LANE_HEIGHT = 18;
const TOOLTIP_WIDTH = 288;

type OutageTimelineChartProps = {
  records: NormalizedOutage[];
  from: number;
  range: TimelineRange;
  nowMs: number;
  onSelect: (record: NormalizedOutage) => void;
};

type Hover = { bar: TimelineBar; x: number; y: number };

function TimelineTooltip({ hover, nowMs }: { hover: Hover; nowMs: number }) {
  const { record: r, start, end } = hover.bar;
  const flipY = hover.y > window.innerHeight - 260;
  const style: CSSProperties = {
    width: TOOLTIP_WIDTH,
    left: Math.max(8, Math.min(hover.x + 14, window.innerWidth - TOOLTIP_WIDTH - 24)),
    ...(flipY ? { bottom: window.innerHeight - hover.y + 14 } : { top: hover.y + 18 }),
  };
  const fields = [
    ["停止開始", formatCompactDate(r.startdt, nowMs)],
    ["復旧予定", formatRestartLabel(r, nowMs)],
    [
      "期間",
      end !== null
        ? end - start < 24 * 60 * 60 * 1000
          ? "1日以内"
          : formatDuration(start, end)
        : start <= nowMs
          ? `${formatDuration(start, nowMs)}（継続中）`
          : "未定",
    ],
    ["停止容量", `${formatMw(r.downcapacity)} MW`],
    ["原因", getFactorSummary(r)],
    ["更新日時", formatCompactDate(r.upddt, nowMs)],
  ];
  return (
    <div
      role="tooltip"
      style={style}
      className="pointer-events-none fixed z-40 rounded-lg border border-line bg-surface p-3 text-sm shadow-lg"
    >
      <p className="font-medium">
        {r.name} {r.unitname}
      </p>
      <ModeLabel code={r.maintemode} name={r.maintemodeName} />
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 tabular-nums">
        {fields.map(([label, value]) => (
          <Fragment key={label}>
            <dt className="text-muted">{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}

/** ユニットごとに 1 行のガントチャート。バーを押すと詳細を開く。 */
export default function OutageTimelineChart({
  records,
  from,
  range,
  nowMs,
  onSelect,
}: OutageTimelineChartProps) {
  const [limit, setLimit] = useState(ROWS_PER_STEP);
  const [hover, setHover] = useState<Hover | null>(null);

  const { days, sparse } = TIMELINE_RANGES[range];
  const to = addDays(from, days);
  const rows = useMemo(() => buildTimelineRows(records, from, to), [records, from, to]);
  const ticks = useMemo(() => buildTicks(from, to, range), [from, to, range]);
  const areaCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const row of rows) counts[row.area] = (counts[row.area] ?? 0) + 1;
    return counts;
  }, [rows]);

  const pct = (ms: number) => ((ms - from) / (to - from)) * 100;
  const nowVisible = nowMs >= from && nowMs < to;
  const visibleRows = rows.slice(0, limit);

  if (rows.length === 0) {
    return (
      <EmptyState
        message="この期間に該当する停止はありません"
        detail="表示期間をずらすか、絞り込み条件を変えてください。"
      />
    );
  }

  return (
    <div className="[--name:8.5rem] sm:[--name:18rem]">
      {/* 日付の目盛り */}
      <div className="sticky top-14 z-[6] flex h-10 rounded-t-xl border-b border-line bg-surface text-xs text-muted">
        <div className="flex w-[var(--name)] shrink-0 items-center px-3 sm:px-4">発電所 / ユニット</div>
        <div className="relative flex-1 tabular-nums">
          {ticks.map((t, i) => (
            <span
              key={t.ms}
              className={`absolute top-1/2 -translate-y-1/2 pl-1 whitespace-nowrap ${
                i % sparse === 0 ? "" : "hidden lg:inline"
              } ${pct(t.ms) > 95 ? "invisible" : pct(t.ms) > 80 ? "max-lg:invisible" : ""}`}
              style={{ left: `${pct(t.ms)}%` }}
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        {/* 目盛り線と現在時刻 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 left-[var(--name)] overflow-hidden"
        >
          {ticks.map((t) => (
            <span
              key={t.ms}
              className="absolute inset-y-0 w-px bg-line"
              style={{ left: `${pct(t.ms)}%` }}
            />
          ))}
          {nowVisible && (
            <span
              className="absolute inset-y-0 z-[3] w-0.5 bg-ink"
              style={{ left: `${pct(nowMs)}%` }}
            />
          )}
        </div>

        {visibleRows.map((row, i) => (
          <Fragment key={row.key}>
            {(i === 0 || visibleRows[i - 1].area !== row.area) && (
              <h3 className="sticky top-24 z-[5] border-b border-line bg-sunken px-3 py-1.5 text-sm font-semibold sm:px-4">
                {row.areaName}
                <span className="ml-2 font-normal text-muted">{areaCounts[row.area]}ユニット</span>
              </h3>
            )}
            <div className="flex border-b border-line last:border-b-0">
              <div className="flex w-[var(--name)] shrink-0 items-center gap-2 px-3 py-1.5 text-xs sm:px-4 sm:text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate" title={`${row.name} ${row.unitname}`}>
                    {row.name}
                  </span>
                  <span className="block truncate text-xs text-muted">{row.unitname}</span>
                </span>
                <span className="hidden shrink-0 text-xs text-muted tabular-nums sm:inline">
                  {formatMw(row.maxDown)} MW
                </span>
              </div>
              <div className="relative flex-1 self-center overflow-hidden" style={{ height: row.lanes * LANE_HEIGHT }}>
                {row.bars.map((bar) => {
                  const left = Math.max(0, pct(bar.start));
                  const right = Math.min(100, pct(bar.end ?? to));
                  const color = MAINTEMODE_CSS_COLORS[bar.record.maintemode] ?? "var(--c-muted)";
                  return (
                    <button
                      key={bar.record.id}
                      type="button"
                      data-testid="timeline-bar"
                      aria-label={`${row.name} ${row.unitname} ${bar.record.maintemodeName} ${formatCompactDate(bar.record.startdt, nowMs)}から${formatRestartLabel(bar.record, nowMs)}まで`}
                      onClick={() => {
                        setHover(null);
                        onSelect(bar.record);
                      }}
                      onPointerMove={(e) => {
                        if (e.pointerType === "mouse") setHover({ bar, x: e.clientX, y: e.clientY });
                      }}
                      onPointerLeave={() => setHover(null)}
                      className="absolute min-w-1.5 rounded-[3px] ring-inset hover:brightness-110 focus-visible:-outline-offset-2"
                      style={{
                        left: `min(${left}%, 100% - 6px)`,
                        width: `calc(${Math.max(0, right - left)}% - 1px)`,
                        top: bar.lane * LANE_HEIGHT + 2,
                        height: LANE_HEIGHT - 4,
                        // 復旧未定は右端に向けて薄くし、終わりが決まっていないことを示す
                        background:
                          bar.end === null
                            ? `linear-gradient(to right, ${color} 40%, color-mix(in srgb, ${color} 15%, transparent))`
                            : color,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </Fragment>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-3 text-sm sm:px-4">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {Object.entries(MAINTEMODES).map(([code, name]) => (
            <ModeLabel key={code} code={code} name={name} />
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-6 rounded-[3px] bg-gradient-to-r from-muted to-transparent"
            />
            復旧未定
          </span>
          {nowVisible && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-3.5 w-0.5 bg-ink" />
              現在
            </span>
          )}
        </div>
        {rows.length > limit && (
          <button type="button" className="control" onClick={() => setLimit((n) => n + ROWS_PER_STEP)}>
            続きを表示（残り{rows.length - limit}ユニット）
          </button>
        )}
      </div>

      {hover && <TimelineTooltip hover={hover} nowMs={nowMs} />}
    </div>
  );
}
