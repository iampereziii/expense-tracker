"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface Tab {
  href: string;
  label: string;
  isActive: (pathname: string) => boolean;
  icon: ReactNode;
}

const ICON_PROPS = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const TABS: readonly Tab[] = [
  {
    href: "/",
    label: "Log",
    isActive: (p) => p === "/",
    icon: (
      <svg {...ICON_PROPS} aria-hidden>
        <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      </svg>
    ),
  },
  {
    href: "/report",
    label: "Expenses",
    isActive: (p) => p.startsWith("/report"),
    icon: (
      <svg {...ICON_PROPS} aria-hidden>
        <path d="M3 3v18h18" />
        <path d="M7 15v3M12 10v8M17 6v12" />
      </svg>
    ),
  },
  {
    href: "/more",
    label: "More",
    isActive: (p) => p.startsWith("/more") || p.startsWith("/categories"),
    icon: (
      <svg {...ICON_PROPS} aria-hidden>
        <circle cx="5" cy="12" r="1" fill="currentColor" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
        <circle cx="19" cy="12" r="1" fill="currentColor" />
      </svg>
    ),
  },
];

/** Fixed bottom nav: 3 tabs, icon + 11px label, soft pill behind the active icon. */
export function NavBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 grid h-[calc(var(--nav-h)+env(safe-area-inset-bottom))] grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">

      {TABS.map((t) => {
        const active = t.isActive(pathname);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              active ? "text-brand" : "text-ink-muted"
            }`}
          >
            <span
              className={`rounded-full px-3 py-0.5 transition-colors motion-reduce:transition-none ${
                active ? "bg-brand-soft" : ""
              }`}
            >
              {t.icon}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
