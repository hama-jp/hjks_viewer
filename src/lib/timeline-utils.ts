import type { NormalizedOutage } from "@/types/outage";
import { parseOutageDate, isUndeterminedDate } from "@/lib/date-utils";
import { getRestartMs, getUnitKey } from "@/lib/outage-utils";

export const DAY_MS = 24 * 60 * 60 * 1000;

export type TimelineRange = "2w" | "1m" | "3m" | "1y";

export const TIMELINE_RANGES: Record<
  TimelineRange,
  { label: string; days: number; /** 画面が狭いときにラベルを残す間隔 */ sparse: number }
> = {
  "2w": { label: "2週間", days: 14, sparse: 4 },
  "1m": { label: "1か月", days: 31, sparse: 3 },
  "3m": { label: "3か月", days: 92, sparse: 4 },
  "1y": { label: "1年", days: 365, sparse: 3 },
};

export type TimelineBar = {
  record: NormalizedOutage;
  start: number;
  /** 復旧未定なら null */
  end: number | null;
  lane: number;
};

export type TimelineRow = {
  key: string;
  area: string;
  areaName: string;
  name: string;
  unitname: string;
  maxDown: number;
  lanes: number;
  bars: TimelineBar[];
};

export type TimelineTick = { ms: number; label: string };

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** 日付単位で移動する（夏時間のある地域でも 0 時を保つ）。 */
export function addDays(ms: number, days: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
}

/** 今日を左寄りに置いた既定の表示開始日。 */
export function getDefaultFrom(nowMs: number, range: TimelineRange): number {
  return addDays(nowMs, -Math.round(TIMELINE_RANGES[range].days * 0.15));
}

/** URL の range を検証する。Object の組み込みプロパティ名（constructor など）も弾く。 */
export function parseTimelineRange(raw: string | null): TimelineRange {
  return raw !== null && Object.hasOwn(TIMELINE_RANGES, raw) ? (raw as TimelineRange) : "1m";
}

/** 移動できる範囲（前後の日数）。 */
const MAX_OFFSET_DAYS = 365 * 20;

/**
 * URL の offset（表示期間の半分を 1 とする移動量）を検証する。
 * Date の範囲を超える値は目盛りの計算を終わらせなくするため、前後 20 年に制限する。
 */
export function parseTimelineOffset(raw: string | null, range: TimelineRange): number {
  const offset = parseInt(raw ?? "", 10) || 0;
  const max = Math.floor(MAX_OFFSET_DAYS / getOffsetStep(range));
  return Math.max(-max, Math.min(max, offset));
}

/** 「前の期間」「次の期間」で動く日数。 */
export function getOffsetStep(range: TimelineRange): number {
  return Math.round(TIMELINE_RANGES[range].days / 2);
}

/** 表示期間に重なる停止情報をユニットごとの行にまとめる。重なる停止は段を分ける。 */
export function buildTimelineRows(
  records: NormalizedOutage[],
  from: number,
  to: number
): TimelineRow[] {
  const rows = new Map<string, TimelineRow>();
  for (const record of records) {
    if (isUndeterminedDate(record.startdt)) continue;
    const start = parseOutageDate(record.startdt);
    const end = getRestartMs(record);
    if (start >= to || (end !== null && end < from)) continue;
    const key = getUnitKey(record);
    let row = rows.get(key);
    if (!row) {
      row = {
        key,
        area: record.area,
        areaName: record.areaName,
        name: record.name,
        unitname: record.unitname,
        maxDown: 0,
        lanes: 1,
        bars: [],
      };
      rows.set(key, row);
    }
    row.maxDown = Math.max(row.maxDown, record.downcapacity);
    row.bars.push({ record, start, end, lane: 0 });
  }

  for (const row of rows.values()) {
    row.bars.sort((a, b) => a.start - b.start);
    const laneEnds: number[] = [];
    for (const bar of row.bars) {
      let lane = laneEnds.findIndex((end) => end <= bar.start);
      if (lane === -1) lane = laneEnds.length;
      bar.lane = lane;
      laneEnds[lane] = bar.end ?? Infinity;
    }
    row.lanes = laneEnds.length;
  }

  return [...rows.values()].sort(
    (a, b) => Number(a.area) - Number(b.area) || b.maxDown - a.maxDown
  );
}

export function buildTicks(from: number, to: number, range: TimelineRange): TimelineTick[] {
  const ticks: TimelineTick[] = [];
  if (!Number.isFinite(from) || !Number.isFinite(to)) return ticks;
  if (range === "1y") {
    const d = new Date(from);
    for (let i = 1; ; i++) {
      const month = new Date(d.getFullYear(), d.getMonth() + i, 1);
      if (month.getTime() >= to) break;
      const m = month.getMonth() + 1;
      ticks.push({
        ms: month.getTime(),
        label: m === 1 ? `${month.getFullYear()}年` : `${m}月`,
      });
    }
    return ticks;
  }
  const step = range === "2w" ? 1 : range === "1m" ? 3 : 7;
  for (let ms = from; ms < to; ms = addDays(ms, step)) {
    const d = new Date(ms);
    ticks.push({ ms, label: `${d.getMonth() + 1}/${d.getDate()}` });
  }
  return ticks;
}
