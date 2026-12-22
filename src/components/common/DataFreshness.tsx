"use client";

import { useEffect, useState } from "react";
import { loadOutagesCurrent, loadUpdateHistory } from "@/lib/data-loader";
import { formatGeneratedAt } from "@/lib/date-utils";
import { estimateNextUpdate, formatNextUpdate } from "@/lib/update-schedule";

type Freshness = { generatedAt: string; next: string | null };

/** データ全体の取得日時と次回更新の目安（項目ごとの更新日時は各一覧・詳細に表示）。 */
export default function DataFreshness({ className = "" }: { className?: string }) {
  const [freshness, setFreshness] = useState<Freshness | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadOutagesCurrent(), loadUpdateHistory()]).then(([outages, history]) => {
      const generatedAt = outages.ok ? outages.meta?.generatedAt : undefined;
      if (cancelled || !generatedAt) return;
      const next = history.ok ? estimateNextUpdate(history.data, generatedAt) : null;
      setFreshness({ generatedAt, next: next && formatNextUpdate(next, Date.now()) });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!freshness) return null;
  return (
    <div className={`text-xs text-muted tabular-nums ${className}`}>
      <p>
        データ取得{" "}
        <time dateTime={freshness.generatedAt}>{formatGeneratedAt(freshness.generatedAt)}</time>
      </p>
      {freshness.next && (
        <p title="直近20回の更新間隔から計算した目安です。更新の時刻は一定ではありません。">
          次回更新の目安 {freshness.next}
        </p>
      )}
    </div>
  );
}
