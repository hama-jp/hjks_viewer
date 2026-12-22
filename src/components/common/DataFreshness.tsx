"use client";

import { useEffect, useState } from "react";
import { loadOutagesCurrent } from "@/lib/data-loader";
import { formatGeneratedAt } from "@/lib/date-utils";

/** データセット全体の取得日時（項目ごとの更新日時は各一覧・詳細に表示）。 */
export default function DataFreshness({ className = "" }: { className?: string }) {
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadOutagesCurrent().then((result) => {
      if (!cancelled && result.ok) setGeneratedAt(result.meta?.generatedAt ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!generatedAt) return null;
  return (
    <p className={`text-xs text-muted tabular-nums ${className}`}>
      データ取得 <time dateTime={generatedAt}>{formatGeneratedAt(generatedAt)}</time>
    </p>
  );
}
