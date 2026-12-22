import { describe, it, expect } from "vitest";
import type { NormalizedOutage } from "@/types/outage";
import {
  buildBreakdown,
  formatCompactDate,
  formatMw,
  formatRestartLabel,
  getFactorSummary,
  getOutageStatus,
  isMajorTrouble,
  uniqueByUnit,
} from "@/lib/outage-utils";
import { applyFilters, applySort } from "@/lib/filter-utils";

const NOW = new Date(2026, 11, 22, 9, 0).getTime();

function make(overrides: Partial<NormalizedOutage> = {}): NormalizedOutage {
  return {
    id: "1", area: "3", areaName: "東京", company: "事業者", plantcd: "p1", name: "発電所",
    format: "3", formatName: "火力(ガス)", unitname: "３号", maxcapacity: 1_000_000,
    downcapacity: 1_000_000, maintemode: "1", maintemodeName: "計画停止", assortment: "1",
    assortmentName: "停止・定期検査等", startdt: "2026/12/21 16:00", restartschdt: null,
    outlook: "なし", factor: "", upddt: "2026/12/21 15:02", fetchedAt: "2026-12-21T22:54:44Z",
    ...overrides,
  };
}

describe("getOutageStatus", () => {
  it.each([
    ["active", {}],
    ["active", { restartschdt: "9999/12/31" }],
    ["scheduled", { startdt: "2026/12/23 00:00" }],
    ["undated", { startdt: "9999/04/01 00:00", restartschdt: "9999/04/30" }],
    ["restored", { restartschdt: "2026/12/22" }],
  ])("%s", (expected, overrides) => {
    expect(getOutageStatus(make(overrides), NOW)).toBe(expected);
  });
});

describe("isMajorTrouble", () => {
  it("excludes ordinary planned outages", () => {
    expect(isMajorTrouble(make())).toBe(false);
  });
  it("includes equipment faults registered as planned outages", () => {
    expect(isMajorTrouble(make({ assortment: "2" }))).toBe(true);
  });
  it("applies the capacity threshold inclusively", () => {
    expect(isMajorTrouble(make({ maintemode: "2", downcapacity: 300_000 }))).toBe(true);
    expect(isMajorTrouble(make({ maintemode: "2", downcapacity: 299_999 }))).toBe(false);
  });
});

describe("formatting", () => {
  it("converts kW to MW", () => {
    expect(formatMw(1_180_000)).toBe("1,180");
    expect(formatMw(2_500)).toBe("2.5");
  });
  it("omits only the current year", () => {
    expect(formatCompactDate("2026/12/21 16:00", NOW)).toBe("12/21 16:00");
    expect(formatCompactDate("2025/11/23 00:00", NOW)).toBe("2025/11/23 00:00");
    expect(formatCompactDate("9999/12/31", NOW)).toBe("未定");
    expect(formatCompactDate(null, NOW)).toBe("―");
  });
  it("shows an undetermined restart as 未定", () => {
    expect(formatRestartLabel(make(), NOW)).toBe("未定");
    expect(formatRestartLabel(make({ restartschdt: "2026/12/25" }), NOW)).toBe("12/25");
  });
  it("keeps the first part of the factor", () => {
    expect(getFactorSummary(make({ factor: "給炭機不具合 / 最大低下量：1" }))).toBe("給炭機不具合");
    expect(getFactorSummary(make())).toBe("―");
  });
});

describe("aggregation", () => {
  it("keeps the first record per unit", () => {
    const result = uniqueByUnit([make({ id: "a" }), make({ id: "b" }), make({ id: "c", unitname: "4号" })]);
    expect(result.map((r) => r.id)).toEqual(["a", "c"]);
  });
  it("breaks down by mode, largest first", () => {
    const records = [
      make({ area: "1", areaName: "北海道", downcapacity: 100 }),
      make({ downcapacity: 300 }),
      make({ downcapacity: 200, maintemode: "2" }),
    ];
    const pick = (r: NormalizedOutage) => ({ code: r.area, label: r.areaName });
    expect(buildBreakdown(records, "capacity", pick)).toEqual([
      { code: "3", label: "東京", total: 500, byMode: { "1": 300, "2": 200 } },
      { code: "1", label: "北海道", total: 100, byMode: { "1": 100 } },
    ]);
    expect(buildBreakdown(records, "count", pick)[0].total).toBe(2);
  });
});

describe("list behaviour", () => {
  it("matches full-width and half-width characters in search", () => {
    const filters = {
      areas: new Set<string>(), formats: new Set<string>(), maintemodes: new Set<string>(),
      dateFrom: "", dateTo: "", searchText: "3号",
    };
    expect(applyFilters([make()], filters)).toHaveLength(1);
  });
  it("puts undetermined dates last in both directions", () => {
    const records = [
      make({ id: "none" }),
      make({ id: "early", restartschdt: "2026/12/25" }),
      make({ id: "sentinel", restartschdt: "9999/12/31" }),
      make({ id: "late", restartschdt: "2027/01/22" }),
    ];
    const ids = (dir: "asc" | "desc") =>
      applySort(records, "restartschdt", dir).slice(0, 2).map((r) => r.id);
    expect(ids("asc")).toEqual(["early", "late"]);
    expect(ids("desc")).toEqual(["late", "early"]);
  });
});
