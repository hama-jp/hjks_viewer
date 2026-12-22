import { describe, it, expect } from "vitest";
import { resolveRedirectUrl } from "../../scripts/lib/fetchers";

const BASE = "https://hjks.jepx.or.jp/hjks/outages";

describe("resolveRedirectUrl", () => {
  it("resolves relative and same-origin locations", () => {
    expect(resolveRedirectUrl("/hjks/top", BASE)).toBe("https://hjks.jepx.or.jp/hjks/top");
    expect(resolveRedirectUrl("https://hjks.jepx.or.jp/hjks/unit", BASE)).toBe(
      "https://hjks.jepx.or.jp/hjks/unit"
    );
  });

  it.each([
    "http://hjks.jepx.or.jp/hjks/outages",
    "//evil.example/hjks",
    "https://hjks.jepx.or.jp.evil.example/",
    "https://hjks.jepx.or.jp:8443/",
  ])("rejects %s", (location) => {
    expect(() => resolveRedirectUrl(location, BASE)).toThrow();
  });
});
