import { describe, it, expect } from "vitest";
import type { NormalizedOutage } from "@/types/outage";
import {
  addDays,
  buildTicks,
  buildTimelineRows,
  getDefaultFrom,
  getOffsetStep,
  parseTimelineOffset,
  parseTimelineRange,
  startOfDay,
} from "@/lib/timeline-utils";

const FROM = new Date(2026, 11, 17).getTime();
const TO = addDays(FROM, 31);

function make(
  id: string,
  startdt: string,
  restartschdt: string | null,
  overrides: Partial<NormalizedOutage> = {}
): NormalizedOutage {
  return {
    id, area: "3", areaName: "東京", company: "", plantcd: "p1", name: "発電所", format: "3",
    formatName: "", unitname: "1号", maxcapacity: 100, downcapacity: 100, maintemode: "1",
    maintemodeName: "", assortment: "1", assortmentName: "", startdt, restartschdt, outlook: "",
    factor: "", upddt: "", fetchedAt: "", ...overrides,
  };
}

describe("buildTimelineRows", () => {
  it("keeps only outages overlapping the window", () => {
    const rows = buildTimelineRows(
      [
        make("before", "2026/12/01 00:00", "2026/12/10"),
        make("after", "2027/02/01 00:00", null),
        make("undated", "9999/04/01 00:00", "9999/04/30"),
        make("ongoing", "2011/03/11 14:48", null),
      ],
      FROM,
      TO
    );
    expect(rows.flatMap((r) => r.bars.map((b) => b.record.id))).toEqual(["ongoing"]);
    expect(rows[0].bars[0].end).toBeNull();
  });

  it("stacks overlapping outages of one unit and reuses free lanes", () => {
    const [row] = buildTimelineRows(
      [
        make("a", "2026/12/18 00:00", "2026/12/22"),
        make("b", "2026/12/20 00:00", "2026/12/28"),
        make("c", "2026/12/23 00:00", "2026/12/25"),
      ],
      FROM,
      TO
    );
    expect(row.lanes).toBe(2);
    expect(row.bars.map((b) => [b.record.id, b.lane])).toEqual([["a", 0], ["b", 1], ["c", 0]]);
  });

  it("orders rows by area code then capacity", () => {
    const rows = buildTimelineRows(
      [
        make("okinawa", "2026/12/18 00:00", null, { area: "10", plantcd: "p10" }),
        make("small", "2026/12/18 00:00", null, { plantcd: "p2" }),
        make("large", "2026/12/18 00:00", null, { plantcd: "p3", downcapacity: 900 }),
      ],
      FROM,
      TO
    );
    expect(rows.map((r) => r.bars[0].record.id)).toEqual(["large", "small", "okinawa"]);
  });
});

describe("ticks and window", () => {
  it("uses month starts for the one-year range", () => {
    const labels = buildTicks(FROM, addDays(FROM, 365), "1y").map((t) => t.label);
    expect(labels[0]).toBe("2027年");
    expect(labels).toHaveLength(12);
  });
  it("uses one tick per day for two weeks", () => {
    expect(buildTicks(FROM, addDays(FROM, 14), "2w")).toHaveLength(14);
  });
  it("starts shortly before today at midnight", () => {
    const now = new Date(2026, 11, 22, 9).getTime();
    const from = getDefaultFrom(now, "1m");
    expect(from).toBe(startOfDay(from));
    expect(from).toBeLessThan(now);
  });
});

describe("untrusted URL parameters", () => {
  it("rejects unknown ranges and Object.prototype keys", () => {
    for (const raw of [null, "", "10y", "constructor", "toString", "__proto__"]) {
      expect(parseTimelineRange(raw)).toBe("1m");
    }
    expect(parseTimelineRange("1y")).toBe("1y");
  });

  it("keeps the window valid for extreme offsets", () => {
    for (const range of ["2w", "1m", "3m", "1y"] as const) {
      for (const raw of ["999999999999", "-999999999999", "1e99", "NaN", "Infinity"]) {
        const offset = parseTimelineOffset(raw, range);
        const from = addDays(FROM, offset * getOffsetStep(range));
        expect(Number.isFinite(from)).toBe(true);
        expect(buildTicks(from, addDays(from, 365), range).length).toBeLessThan(400);
      }
    }
    expect(parseTimelineOffset("-3", "1m")).toBe(-3);
  });

  it("does not loop forever on invalid dates", () => {
    expect(buildTicks(NaN, NaN, "1y")).toEqual([]);
  });
});
