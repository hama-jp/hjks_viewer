"use client";

import { useState } from "react";
import Popover from "@/components/common/Popover";

type CheckboxGroupProps = {
  label: string;
  options: Record<string, string>;
  selected: Set<string>;
  /** 選択肢ごとの件数 */
  counts: Record<string, number>;
  onChange: (next: Set<string>) => void;
};

export function toggleInSet(set: Set<string>, value: string): Set<string> {
  const next = new Set(set);
  if (!next.delete(value)) next.add(value);
  return next;
}

/** 複数選択のドロップダウン。 */
export default function CheckboxGroup({
  label,
  options,
  selected,
  counts,
  onChange,
}: CheckboxGroupProps) {
  // URL への反映は少し遅れるため、チェックの見た目は手元の状態で即時に切り替える
  const [draft, setDraft] = useState(selected);
  const [lastSelected, setLastSelected] = useState(selected);
  if (selected !== lastSelected) {
    setLastSelected(selected);
    setDraft(selected);
  }
  const change = (next: Set<string>) => {
    setDraft(next);
    onChange(next);
  };

  const names = [...selected].map((code) => (Object.hasOwn(options, code) ? options[code] : "不明"));
  const summary =
    names.length === 0 ? undefined : names.length <= 2 ? names.join("、") : `${names.length}件選択`;

  return (
    <Popover label={label} summary={summary}>
      <ul>
        {Object.entries(options).map(([code, name]) => (
          <li key={code}>
            <label className="flex h-11 cursor-pointer items-center gap-3 rounded-md px-2 text-sm hover:bg-sunken sm:h-9">
              <input
                type="checkbox"
                checked={draft.has(code)}
                onChange={() => change(toggleInSet(draft, code))}
                className="h-4 w-4 accent-ink"
              />
              <span className="flex-1">{name}</span>
              <span className="text-muted tabular-nums">{(counts[code] ?? 0).toLocaleString()}</span>
            </label>
          </li>
        ))}
      </ul>
      {draft.size > 0 && (
        <button
          type="button"
          onClick={() => change(new Set())}
          className="mt-1 h-10 w-full border-t border-line text-sm text-muted hover:text-ink sm:h-9"
        >
          選択を解除
        </button>
      )}
    </Popover>
  );
}
