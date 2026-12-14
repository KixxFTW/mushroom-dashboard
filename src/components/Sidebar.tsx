"use client";

import { useEffect } from "react";
import type { MushroomImage } from "@/lib/types";
import ThemeToggle from "./ThemeToggle";

type Tab = "overview" | "gallery" | "genera" | "about";

const ICONS: Record<Tab, React.ReactNode> = {
  overview: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  gallery: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-4.5-4.5L6 21" />
    </svg>
  ),
  genera: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <path d="M12 2 2 7l10 5 10-5-10-5Z" />
      <path d="m2 12 10 5 10-5" />
      <path d="m2 17 10 5 10-5" />
    </svg>
  ),
  about: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01M12 11v5" />
    </svg>
  ),
};

type Props = {
  nav: { tab: Tab; setTab: (t: Tab) => void; items: MushroomImage[] | null };
  tabs: { id: Tab; label: string }[];
  open: boolean;
  onClose: () => void;
};

export default function Sidebar({ nav, tabs, open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700 text-white">
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
            <path d="M12 2a8 8 0 0 0-8 8c0 3.4 2 6 4 8h8c2-2 4-4.6 4-8a8 8 0 0 0-8-8Zm0 4a2 2 0 0 1 2 2 2 2 0 0 1-4 0 2 2 0 0 1 2-2Zm-4 10c.5-1.5 2-2.5 4-2.5s3.5 1 4 2.5H8Z" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-extrabold leading-tight">Mushroom Dashboard</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {nav.items ? `${nav.items.length.toLocaleString()} images` : "Loading…"}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => nav.setTab(t.id)}
            className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
              nav.tab === t.id
                ? "bg-amber-700 text-white dark:bg-amber-600"
                : "text-stone-600 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"
            }`}
          >
            {ICONS[t.id]}
            {t.label}
          </button>
        ))}
      </nav>

      <div className="space-y-3 border-t border-stone-200 p-4 dark:border-stone-800">
        <ThemeToggle />
        <p className="px-1 text-[11px] leading-relaxed text-stone-400 dark:text-stone-500">
          Not for identifying edible or poisonous mushrooms.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-stone-200 bg-stone-100/60 dark:border-stone-800 dark:bg-stone-900/40 lg:block">
        {content}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-stone-50 shadow-2xl dark:bg-stone-950">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
