import type { NormalizedOutage } from "@/types/outage";
import {
  formatCompactDate,
  formatMw,
  formatRestartLabel,
  getFactorSummary,
} from "@/lib/outage-utils";
import ModeLabel from "@/components/common/ModeLabel";

type OutageListItemProps = {
  record: NormalizedOutage;
  nowMs: number;
  onSelect: (record: NormalizedOutage) => void;
};

/** 画面幅が狭いときに表の代わりに使う 1 件分の行。 */
export default function OutageListItem({ record: r, nowMs, onSelect }: OutageListItemProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(r)}
      className="block w-full px-4 py-3.5 text-left transition-colors hover:bg-sunken"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate font-medium">
          {r.name} <span className="font-normal text-muted">{r.unitname}</span>
        </span>
        <span className="shrink-0 font-medium tabular-nums">
          {formatMw(r.downcapacity)} <span className="text-xs font-normal text-muted">MW</span>
        </span>
      </span>
      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <ModeLabel code={r.maintemode} name={r.maintemodeName} />
        <span className="text-muted">
          {r.areaName}・{r.formatName}
        </span>
        <span className="w-full tabular-nums sm:w-auto">
          {formatCompactDate(r.startdt, nowMs)} 〜 {formatRestartLabel(r, nowMs)}
        </span>
      </span>
      <span className="mt-1 flex justify-between gap-3 text-xs text-muted">
        <span className="min-w-0 truncate">
          {r.assortmentName}（{getFactorSummary(r)}）
        </span>
        <span className="shrink-0 tabular-nums">更新 {formatCompactDate(r.upddt, nowMs)}</span>
      </span>
    </button>
  );
}
