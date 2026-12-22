"use client";

import type { NormalizedOutage } from "@/types/outage";
import type { SortKey, SortDir } from "@/lib/filter-utils";
import {
  formatCompactDate,
  formatMw,
  formatRestartLabel,
  getFactorSummary,
} from "@/lib/outage-utils";
import ModeLabel from "@/components/common/ModeLabel";
import OutageListItem from "@/components/outages/OutageListItem";
import SortableHeader from "./SortableHeader";

// 幅を固定しない列（発電所・原因）が残りを分け合い、表が枠からはみ出さないようにする。
// エリアは xl 未満では発電所名の下に表示する。
const COLUMNS: { key: SortKey; label: string; align?: "right"; className?: string }[] = [
  { key: "name", label: "発電所 / ユニット" },
  { key: "areaName", label: "エリア", className: "hidden w-20 xl:table-cell" },
  { key: "maintemodeName", label: "停止区分", className: "w-30" },
  { key: "downcapacity", label: "停止容量 (MW)", align: "right", className: "w-32" },
  { key: "startdt", label: "停止開始", className: "w-38" },
  { key: "restartschdt", label: "復旧予定", className: "w-28" },
  { key: "assortmentName", label: "種別・原因" },
  { key: "upddt", label: "更新日時", className: "w-38" },
];

type OutageTableProps = {
  records: NormalizedOutage[];
  nowMs: number;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  onSelect: (record: NormalizedOutage) => void;
};

export default function OutageTable({
  records,
  nowMs,
  sortKey,
  sortDir,
  onSort,
  onSelect,
}: OutageTableProps) {
  return (
    <>
      <table className="hidden w-full table-fixed border-separate border-spacing-0 text-sm lg:table">
        <thead>
          <tr>
            {COLUMNS.map((col) => (
              <SortableHeader
                key={col.key}
                label={col.label}
                sortKey={col.key}
                activeSortKey={sortKey}
                sortDir={sortDir}
                onSort={onSort}
                align={col.align}
                className={col.className}
              />
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2.5 [&_tr:last-child_td]:border-b-0">
          {records.map((r) => (
            <tr
              key={r.id}
              onClick={() => onSelect(r)}
              className="cursor-pointer transition-colors hover:bg-sunken"
            >
              <td>
                {/* 行全体のクリックに加え、キーボードではこのボタンから詳細を開く */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(r);
                  }}
                  className="block max-w-full text-left font-medium break-words"
                >
                  {r.name} <span className="inline-block font-normal">{r.unitname}</span>
                </button>
                <span className="block truncate text-xs text-muted">
                  <span className="xl:hidden">{r.areaName}・</span>
                  {r.company}・{r.formatName}
                </span>
              </td>
              <td className="hidden whitespace-nowrap xl:table-cell">{r.areaName}</td>
              <td>
                <ModeLabel code={r.maintemode} name={r.maintemodeName} />
              </td>
              <td className="text-right font-medium whitespace-nowrap tabular-nums">
                {formatMw(r.downcapacity)}
              </td>
              <td className="whitespace-nowrap tabular-nums">{formatCompactDate(r.startdt, nowMs)}</td>
              <td className="whitespace-nowrap tabular-nums">{formatRestartLabel(r, nowMs)}</td>
              <td>
                <span className="block truncate">{r.assortmentName}</span>
                <span className="block truncate text-xs text-muted">{getFactorSummary(r)}</span>
              </td>
              <td className="whitespace-nowrap text-muted tabular-nums">
                {formatCompactDate(r.upddt, nowMs)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line lg:hidden">
        {records.map((r) => (
          <li key={r.id}>
            <OutageListItem record={r} nowMs={nowMs} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </>
  );
}
