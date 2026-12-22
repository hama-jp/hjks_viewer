"use client";

import Popover from "@/components/common/Popover";

type DateRangeFilterProps = {
  dateFrom: string;
  dateTo: string;
  onChange: (field: "dateFrom" | "dateTo", value: string) => void;
};

const INPUT_CLASS =
  "mt-1 block h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink aria-invalid:border-unplanned";

export default function DateRangeFilter({ dateFrom, dateTo, onChange }: DateRangeFilterProps) {
  const isInvalid = dateFrom !== "" && dateTo !== "" && dateFrom > dateTo;
  const errorId = "date-range-error";
  const short = (d: string) => d.slice(2).replace(/-/g, "/");
  const summary =
    dateFrom || dateTo
      ? `${dateFrom ? short(dateFrom) : ""}〜${dateTo ? short(dateTo) : ""}`
      : undefined;

  return (
    <Popover label="停止開始日" summary={summary}>
      <div className="space-y-3 p-2">
        <label className="block text-sm">
          この日から
          <input
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            aria-invalid={isInvalid || undefined}
            aria-describedby={isInvalid ? errorId : undefined}
            onChange={(e) => onChange("dateFrom", e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-sm">
          この日まで
          <input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            aria-invalid={isInvalid || undefined}
            aria-describedby={isInvalid ? errorId : undefined}
            onChange={(e) => onChange("dateTo", e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        {isInvalid && (
          <p id={errorId} role="alert" className="text-sm">
            開始日は終了日以前の日付にしてください。
          </p>
        )}
      </div>
    </Popover>
  );
}
