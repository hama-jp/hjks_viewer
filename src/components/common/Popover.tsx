"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type PopoverProps = {
  label: string;
  /** ボタンに表示する選択状態。空なら未選択の見た目になる */
  summary?: string;
  children: ReactNode;
};

/** ボタンから開くフィルター用パネル。スマホでは画面下のシートとして表示する。 */
export default function Popover({ label, summary, children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={`control ${summary ? "border-ink font-medium" : ""}`}
      >
        {label}
        {summary && <span className="max-w-40 truncate text-muted">{summary}</span>}
        <svg
          className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-10 bg-black/40 sm:hidden"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label={label}
            className="fixed inset-x-0 bottom-0 z-10 max-h-[75dvh] overflow-y-auto rounded-t-2xl border border-line bg-surface p-3 pb-6 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:bottom-auto sm:left-0 sm:mt-1.5 sm:max-h-[440px] sm:min-w-64 sm:rounded-xl sm:p-2"
          >
            <div className="mb-1 flex items-center justify-between px-2 sm:hidden">
              <p className="font-semibold">{label}</p>
              <button
                type="button"
                className="h-10 px-2 text-sm font-medium"
                onClick={() => setOpen(false)}
              >
                完了
              </button>
            </div>
            {children}
          </div>
        </>
      )}
    </div>
  );
}
