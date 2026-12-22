import { createHash } from "crypto";

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
const CSP_META = /<meta http-equiv="Content-Security-Policy"[^>]*>/;

/** HTML 内のインラインスクリプトだけを許可する CSP を組み立てる。 */
export function buildCsp(html: string): string {
  const hashes = new Set<string>();
  for (const [, body] of html.matchAll(INLINE_SCRIPT)) {
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf-8").digest("base64")}'`);
  }
  return [
    "default-src 'none'",
    ["script-src 'self'", ...hashes].join(" "),
    // グラフの幅や色を style 属性で指定しているため、スタイルはインラインを許可する
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** head の先頭（最初のスクリプトより前）に CSP を入れる。既にあれば入れ直す。 */
export function addCspMeta(html: string): string {
  const source = html.replace(CSP_META, "");
  if (!/<head[^>]*>/.test(source)) throw new Error("HTML has no <head>");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${buildCsp(source)}">`;
  return source.replace(/<head[^>]*>/, (head) => head + meta);
}
