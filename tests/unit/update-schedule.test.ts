import { describe, it, expect } from "vitest";
import {
  appendUpdateHistory,
  estimateNextUpdate,
  formatNextUpdate,
  UPDATE_HISTORY_LIMIT,
} from "@/lib/update-schedule";

const H = 60 * 60 * 1000;
const START = Date.UTC(2026, 11, 1);

/** 間隔（時間）の列から履歴を作る */
function historyOf(intervals: number[]): string[] {
  let t = START;
  return [START, ...intervals.map((h) => (t += h * H))].map((ms) => new Date(ms).toISOString());
}

describe("appendUpdateHistory", () => {
  it("is idempotent and keeps the newest entries in order", () => {
    const history = historyOf(Array(30).fill(2));
    const latest = history.at(-1)!;
    const once = appendUpdateHistory(history.slice(0, -1), latest);
    expect(once).toEqual(history.slice(-UPDATE_HISTORY_LIMIT));
    expect(appendUpdateHistory(once, latest)).toEqual(once);
  });
});

describe("estimateNextUpdate", () => {
  it("excludes outlier intervals and rounds outward to hours", () => {
    const history = historyOf([1, 5, 5, 5, 5, 5, 6, 6, 6, 6, 40]);
    const last = Date.parse(history.at(-1)!);
    expect(estimateNextUpdate(history, history.at(-1)!)).toEqual({
      from: last + 5 * H,
      to: last + 6 * H,
    });
  });

  it("counts from the displayed data even if the history lags behind", () => {
    const history = historyOf([5, 5, 5, 5, 5, 5]);
    const last = Date.parse(history.at(-1)!);
    expect(estimateNextUpdate(history.slice(0, -1), history.at(-1)!)?.from).toBe(last + 5 * H);
  });

  it("returns null when there is too little or invalid history", () => {
    const history = historyOf([5, 5]);
    expect(estimateNextUpdate(history, history.at(-1)!)).toBeNull();
    expect(estimateNextUpdate(historyOf([5, 5, 5, 5, 5]), "invalid")).toBeNull();
  });
});

describe("formatNextUpdate", () => {
  const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();

  it("shows the date once within a day and twice across days", () => {
    expect(formatNextUpdate({ from: at(22, 12), to: at(22, 17) }, at(22, 9))).toBe(
      "12/22 12時〜17時ごろ"
    );
    expect(formatNextUpdate({ from: at(22, 21), to: at(23, 2) }, at(22, 9))).toBe(
      "12/22 21時〜12/23 2時ごろ"
    );
  });

  it("says it is late once the window has passed", () => {
    expect(formatNextUpdate({ from: at(22, 12), to: at(22, 17) }, at(22, 17))).toBe(
      "通常より遅れています"
    );
  });
});
