"use client";

import Link from "next/link";
import { MAINTEMODES, MAINTEMODE_CSS_COLORS } from "@/lib/constants";
import { formatMw, type BreakdownRow, type Metric } from "@/lib/outage-utils";
import ModeLabel from "@/components/common/ModeLabel";

type BreakdownChartProps = {
  rows: BreakdownRow[];
  metric: Metric;
  /** 行のリンク先。省略するとリンクにしない */
  getHref?: (code: string) => string;
};

function formatValue(value: number, metric: Metric): string {
  return metric === "capacity" ? `${formatMw(value)} MW` : `${value.toLocaleString()}件`;
}

/** 停止区分で色分けした横棒の内訳。行にカーソルを合わせると区分ごとの値を表示する。 */
export default function BreakdownChart({ rows, metric, getHref }: BreakdownChartProps) {
  const max = Math.max(...rows.map((r) => r.total), 1);

  return (
    <ul className="-mx-2">
      {rows.map((row) => {
        const segments = Object.keys(MAINTEMODES).filter((code) => row.byMode[code] > 0);
        const content = (
          <>
            <span className="w-28 shrink-0 truncate sm:w-32">{row.label}</span>
            <span className="flex h-4 min-w-0 flex-1 gap-0.5" aria-hidden="true">
              {segments.map((code) => (
                <span
                  key={code}
                  className="h-full min-w-0.5 last:rounded-r"
                  style={{
                    width: `${(row.byMode[code] / max) * 100}%`,
                    backgroundColor: MAINTEMODE_CSS_COLORS[code],
                  }}
                />
              ))}
            </span>
            <span className="w-20 shrink-0 text-right tabular-nums">
              {formatValue(row.total, metric)}
            </span>
            <span className="pointer-events-none absolute top-full left-32 z-10 hidden min-w-52 rounded-lg border border-line bg-surface p-3 shadow-lg group-hover:block group-focus-visible:block">
              {segments.map((code) => (
                <span key={code} className="flex items-center justify-between gap-6 py-0.5">
                  <ModeLabel code={code} name={MAINTEMODES[code]} />
                  <span className="tabular-nums">{formatValue(row.byMode[code], metric)}</span>
                </span>
              ))}
            </span>
          </>
        );
        const className =
          "group relative flex min-h-9 items-center gap-3 rounded-md px-2 text-sm hover:bg-sunken";
        return (
          <li key={row.code}>
            {getHref ? (
              <Link href={getHref(row.code)} className={className}>
                {content}
              </Link>
            ) : (
              <div className={className}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
