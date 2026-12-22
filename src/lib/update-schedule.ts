import { z } from "zod";

const HOUR_MS = 60 * 60 * 1000;

/** 履歴に残す件数（20 回分の間隔） */
export const UPDATE_HISTORY_LIMIT = 21;
/** 目安を出すのに必要な最少の間隔数 */
const MIN_INTERVALS = 5;

/** データ取得日時（ISO 8601）の履歴。古い順。 */
export const UpdateHistorySchema = z.array(z.iso.datetime()).max(UPDATE_HISTORY_LIMIT);

/** 取得日時を履歴に加える。同じ値は加えないため、ビルドで何度実行しても変わらない。 */
export function appendUpdateHistory(history: string[], generatedAt: string): string[] {
  return [...new Set([...history, generatedAt])].sort().slice(-UPDATE_HISTORY_LIMIT);
}

function percentile(sorted: number[], p: number): number {
  const index = (sorted.length - 1) * p;
  const low = Math.floor(index);
  const high = Math.min(low + 1, sorted.length - 1);
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
}

export type NextUpdateWindow = { from: number; to: number };

/**
 * 次回のデータ更新の目安を、直近の更新間隔から求める。
 *
 * 更新ジョブは 2 時間ごとの設定だが、GitHub Actions の定期実行は間引かれることが多く、
 * 設定どおりの時刻は当てにならない。実績の間隔のうち上下 1 割を除いた範囲を使う。
 */
export function estimateNextUpdate(
  history: string[],
  generatedAt: string
): NextUpdateWindow | null {
  const last = Date.parse(generatedAt);
  const times = appendUpdateHistory(history, generatedAt).map((iso) => Date.parse(iso));
  if (times.some(Number.isNaN)) return null;
  const intervals = times.slice(1).map((t, i) => t - times[i]);
  if (intervals.length < MIN_INTERVALS) return null;
  intervals.sort((a, b) => a - b);

  // 1 時間単位に広げる
  const from = Math.floor((last + percentile(intervals, 0.1)) / HOUR_MS) * HOUR_MS;
  const to = Math.ceil((last + percentile(intervals, 0.9)) / HOUR_MS) * HOUR_MS;
  return { from, to };
}

/** 「12/22 12時〜17時ごろ」。範囲を過ぎていれば遅れていることを示す。 */
export function formatNextUpdate({ from, to }: NextUpdateWindow, nowMs: number): string {
  if (nowMs >= to) return "通常より遅れています";
  const start = new Date(from);
  const end = new Date(to);
  const date = (d: Date) => `${d.getMonth() + 1}/${d.getDate()} `;
  const sameDay = start.toDateString() === end.toDateString();
  return `${date(start)}${start.getHours()}時〜${sameDay ? "" : date(end)}${end.getHours()}時ごろ`;
}
