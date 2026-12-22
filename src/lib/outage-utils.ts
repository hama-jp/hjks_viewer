import type { NormalizedOutage } from "@/types/outage";
import { parseOutageDate, isUndeterminedDate } from "@/lib/date-utils";

/**
 * active: 停止中 / scheduled: 開始日が決まっている予定 /
 * undated: 開始日が未定（HJKS の 9999 年センチネル） / restored: 復旧予定日を過ぎたもの
 */
export type OutageStatus = "active" | "scheduled" | "undated" | "restored";

export const STATUS_LABELS: Record<OutageStatus, string> = {
  active: "停止中",
  scheduled: "予定",
  undated: "日程未定",
  restored: "復旧済み",
};

export function getOutageStatus(r: NormalizedOutage, nowMs: number): OutageStatus {
  if (isUndeterminedDate(r.startdt)) return "undated";
  if (parseOutageDate(r.startdt) > nowMs) return "scheduled";
  if (r.restartschdt && parseOutageDate(r.restartschdt) <= nowMs) return "restored";
  return "active";
}

/** 復旧予定のタイムスタンプ。未定なら null。 */
export function getRestartMs(r: NormalizedOutage): number | null {
  if (!r.restartschdt || isUndeterminedDate(r.restartschdt)) return null;
  return parseOutageDate(r.restartschdt);
}

/** kW → MW の表示用文字列（1 MW 未満は小数 1 桁、それ以外は整数・桁区切り）。 */
export function formatMw(kw: number): string {
  const mw = kw / 1000;
  return mw.toLocaleString("ja-JP", {
    maximumFractionDigits: mw < 10 ? 1 : 0,
  });
}

/**
 * 停止原因の見出し部分。原因欄には「 / 」区切りで管理番号などが続くことがあるため、
 * 一覧では先頭のみを表示する。
 */
export function getFactorSummary(r: NormalizedOutage): string {
  return r.factor.split(" / ")[0].trim() || "―";
}

/** 復旧予定の表示用文字列。 */
export function formatRestartLabel(r: NormalizedOutage, nowMs: number): string {
  if (getRestartMs(r) === null) return "未定";
  return formatCompactDate(r.restartschdt, nowMs);
}

/** 今年の日付は年を省き、それ以外は年を付ける。例: 12/21 16:00, 2025/11/23 00:00 */
export function formatCompactDate(
  dateStr: string | null | undefined,
  nowMs: number
): string {
  if (!dateStr) return "―";
  if (isUndeterminedDate(dateStr)) return "未定";
  const yearPrefix = `${new Date(nowMs).getFullYear()}/`;
  return dateStr.startsWith(yearPrefix) ? dateStr.slice(yearPrefix.length) : dateStr;
}

/** 同一ユニットを識別するキー。 */
export function getUnitKey(r: NormalizedOutage): string {
  return `${r.plantcd}\0${r.unitname}`;
}

export type BreakdownRow = {
  code: string;
  label: string;
  total: number;
  /** 停止区分コード → 値 */
  byMode: Record<string, number>;
};

export type Metric = "capacity" | "count";

/** 任意の項目 × 停止区分で件数または停止容量 (kW) を集計する。大きい順。 */
export function buildBreakdown(
  records: NormalizedOutage[],
  metric: Metric,
  pick: (r: NormalizedOutage) => { code: string; label: string }
): BreakdownRow[] {
  const rows = new Map<string, BreakdownRow>();
  for (const r of records) {
    const { code, label } = pick(r);
    let row = rows.get(code);
    if (!row) {
      row = { code, label, total: 0, byMode: {} };
      rows.set(code, row);
    }
    const value = metric === "capacity" ? r.downcapacity : 1;
    row.total += value;
    row.byMode[r.maintemode] = (row.byMode[r.maintemode] ?? 0) + value;
  }
  return [...rows.values()].sort((a, b) => b.total - a.total);
}

/** 概況の「大型電源」の下限。30万kW = 300 MW */
export const MAJOR_OUTAGE_KW = 300_000;

/** 種別コード: 停止・設備故障 / 低下・設備故障 */
const FAULT_ASSORTMENTS = new Set(["2", "7"]);

/**
 * 大型電源の計画外停止・出力低下・設備故障かどうか。
 * 設備故障でも停止区分は「計画停止」と登録されることが多いため、種別も見て判定する。
 */
export function isMajorTrouble(r: NormalizedOutage): boolean {
  return (
    r.downcapacity >= MAJOR_OUTAGE_KW &&
    (r.maintemode === "2" || r.maintemode === "3" || FAULT_ASSORTMENTS.has(r.assortment))
  );
}

/** 同じユニットの停止が複数あるとき、並び順で先に来るものだけを残す。 */
export function uniqueByUnit(records: NormalizedOutage[]): NormalizedOutage[] {
  const seen = new Set<string>();
  return records.filter((r) => {
    const key = getUnitKey(r);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
