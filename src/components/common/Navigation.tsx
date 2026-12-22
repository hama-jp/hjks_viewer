"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "概況" },
  { href: "/outages", label: "停止情報" },
];

export default function Navigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="メイン" className="flex h-full">
      {NAV_ITEMS.map(({ href, label }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center px-3 text-sm whitespace-nowrap transition-colors sm:px-4 ${
              active
                ? "font-semibold text-ink after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:bg-ink sm:after:inset-x-4"
                : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
