import { describe, it, expect } from "vitest";
import { addCspMeta, buildCsp } from "../../scripts/lib/csp";

const HTML =
  '<html><head><script>alert(1)</script></head><body><script src="/a.js"></script></body></html>';

describe("csp", () => {
  it("allows existing inline scripts by hash and never unsafe-inline", () => {
    const scriptSrc = buildCsp(HTML).split("; ").find((d) => d.startsWith("script-src"));
    // printf 'alert(1)' | openssl dgst -sha256 -binary | base64
    expect(scriptSrc).toBe(
      "script-src 'self' 'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"
    );
  });

  it("places the policy before the first script and is idempotent", () => {
    const once = addCspMeta(HTML);
    expect(once.indexOf("Content-Security-Policy")).toBeLessThan(once.indexOf("<script"));
    expect(addCspMeta(once)).toBe(once);
  });

  it("fails loudly when there is no head", () => {
    expect(() => addCspMeta("<p>x</p>")).toThrow();
  });
});
