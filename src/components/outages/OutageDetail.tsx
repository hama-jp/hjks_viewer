"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import type { NormalizedOutage } from "@/types/outage";
import { formatDuration, formatOutageDateLabel, parseOutageDate } from "@/lib/date-utils";
import {
  STATUS_LABELS,
  formatCompactDate,
  formatMw,
  formatRestartLabel,
  getOutageStatus,
  getRestartMs,
  getUnitKey,
} from "@/lib/outage-utils";
import ModeLabel from "@/components/common/ModeLabel";

const MAX_RELATED = 8;

type OutageDetailProps = {
  record: NormalizedOutage | null;
  /** 同じユニットの他の停止を探す対象 */
  allRecords: NormalizedOutage[];
  nowMs: number;
  onSelect: (record: NormalizedOutage) => void;
  onClose: () => void;
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function describeDuration(record: NormalizedOutage, nowMs: number): string {
  const status = getOutageStatus(record, nowMs);
  if (status === "undated") return "―";
  const start = parseOutageDate(record.startdt);
  const end = getRestartMs(record);
  if (status === "active") {
    const elapsed = `開始から${formatDuration(start, nowMs)}`;
    return end === null ? elapsed : `${elapsed}（復旧予定まで${formatDuration(nowMs, end)}）`;
  }
  if (end === null) return "―";
  return end - start < 24 * 60 * 60 * 1000 ? "1日以内" : formatDuration(start, end);
}

/** 停止情報 1 件の全項目を表示するパネル。 */
export default function OutageDetail({
  record,
  allRecords,
  nowMs,
  onSelect,
  onClose,
}: OutageDetailProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (record && !dialog.open) dialog.showModal();
    if (!record && dialog.open) dialog.close();
    if (record) dialog.scrollTop = 0;
  }, [record]);

  const related = useMemo(() => {
    if (!record) return [];
    const key = getUnitKey(record);
    return allRecords
      .filter((r) => r.id !== record.id && getUnitKey(r) === key)
      .filter((r) => getOutageStatus(r, nowMs) !== "undated")
      .sort((a, b) => a.startdt.localeCompare(b.startdt));
  }, [record, allRecords, nowMs]);

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="outage-detail-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      {record && (
        <div className="p-5 pb-10">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="outage-detail-title" className="text-lg leading-snug font-semibold">
                {record.name}
              </h2>
              <p className="mt-0.5 text-sm text-muted">{record.unitname}</p>
            </div>
            <button
              type="button"
              aria-label="閉じる"
              onClick={() => dialogRef.current?.close()}
              className="-mt-1.5 -mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-sunken hover:text-ink"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <p className="mt-4 text-3xl font-semibold tracking-tight">
            {formatMw(record.downcapacity)}
            <span className="ml-1 text-base font-normal text-muted">
              MW {record.maintemode === "3" ? "低下" : "停止"} / 認可出力 {formatMw(record.maxcapacity)} MW
            </span>
          </p>

          <dl className="mt-4 divide-y divide-line border-y border-line">
            <Field label="状態">{STATUS_LABELS[getOutageStatus(record, nowMs)]}</Field>
            <Field label="停止区分">
              <ModeLabel code={record.maintemode} name={record.maintemodeName} />
            </Field>
            <Field label="停止開始">
              <span className="tabular-nums">{formatOutageDateLabel(record.startdt)}</span>
            </Field>
            <Field label="復旧予定">
              <span className="tabular-nums">
                {getRestartMs(record) === null ? "未定" : formatOutageDateLabel(record.restartschdt)}
              </span>
            </Field>
            <Field label="復旧見通し">{record.outlook || "―"}</Field>
            <Field label="期間">{describeDuration(record, nowMs)}</Field>
            <Field label="種別">{record.assortmentName}</Field>
            <Field label="停止原因">
              {record.factor
                ? record.factor.split(" / ").map((part, i) => <p key={i}>{part}</p>)
                : "―"}
            </Field>
            <Field label="発電事業者">{record.company}</Field>
            <Field label="エリア">{record.areaName}</Field>
            <Field label="発電形式">{record.formatName}</Field>
            <Field label="情報の更新日時">
              <span className="tabular-nums">{formatOutageDateLabel(record.upddt)}</span>
            </Field>
          </dl>

          {related.length > 0 && (
            <section className="mt-6">
              <h3 className="text-sm font-semibold">このユニットの他の停止（{related.length}件）</h3>
              <ul className="mt-2 divide-y divide-line">
                {related.slice(0, MAX_RELATED).map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(r)}
                      className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-md px-2 py-2.5 text-left text-sm hover:bg-sunken"
                    >
                      <span className="tabular-nums">
                        {formatCompactDate(r.startdt, nowMs)} 〜 {formatRestartLabel(r, nowMs)}
                      </span>
                      <ModeLabel code={r.maintemode} name={r.maintemodeName} />
                    </button>
                  </li>
                ))}
              </ul>
              {related.length > MAX_RELATED && (
                <p className="mt-2 px-2 text-sm text-muted">
                  ほか{related.length - MAX_RELATED}件は、発電所名で検索すると確認できます。
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </dialog>
  );
}
