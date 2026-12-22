import { MAINTEMODE_CSS_COLORS } from "@/lib/constants";

/** 停止区分の色見本。色だけに頼らないよう、必ず名称と並べて使う。 */
export function ModeDot({ code }: { code: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]"
      style={{ backgroundColor: MAINTEMODE_CSS_COLORS[code] ?? "var(--c-muted)" }}
    />
  );
}

export default function ModeLabel({ code, name }: { code: string; name: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <ModeDot code={code} />
      {name}
    </span>
  );
}
