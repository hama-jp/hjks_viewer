#!/usr/bin/env npx tsx
/**
 * add-csp.ts — 書き出した HTML に Content-Security-Policy を埋め込む（postbuild で実行）
 *
 * GitHub Pages では HTTP ヘッダーを設定できないため meta 要素で指定する。
 * インラインスクリプトは、ビルド時に存在するものだけをハッシュで許可する。
 */
import { readdirSync, readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { addCspMeta } from "./lib/csp";

const OUT_DIR = resolve(__dirname, "../out");

const files = readdirSync(OUT_DIR, { recursive: true, encoding: "utf-8" }).filter((f) =>
  f.endsWith(".html")
);
if (files.length === 0) throw new Error(`No HTML files found in ${OUT_DIR}`);

for (const file of files) {
  const path = resolve(OUT_DIR, file);
  writeFileSync(path, addCspMeta(readFileSync(path, "utf-8")), "utf-8");
}
console.log(`Added CSP to ${files.length} HTML files`);
