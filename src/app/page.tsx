"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { MushroomImage } from "@/lib/types";
import SummaryCards from "@/components/SummaryCards";
import Gallery from "@/components/Gallery";
import GeneraExplorer from "@/components/GeneraExplorer";
import AboutTab from "@/components/AboutTab";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";

const Charts = dynamic(() => import("@/components/Charts"), { ssr: false });

type Tab = "overview" | "gallery" | "genera" | "about";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "gallery", label: "Gallery" },
  { id: "genera", label: "Genera" },
  { id: "about", label: "About" },
];

export default function Home() {
  const [items, setItems] = useState<MushroomImage[] | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [genus, setGenus] = useState("All");
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    fetch("/data/metadata.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(setItems)
      .catch(() => setError(true));
  }, []);

  const openGenus = (g: string) => {
    setGenus(g);
    setTab("gallery");
    setNavOpen(false);
  };

  const nav = useMemo(
    () => ({ tab, setTab: (t: Tab) => { setTab(t); setNavOpen(false); }, items }),
    [tab, items]
  );

  return (
    <div className="flex min-h-screen">
      <Sidebar nav={nav} tabs={TABS} open={navOpen} onClose={() => setNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-stone-200 bg-stone-50/90 px-4 py-3 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90 lg:hidden">
          <button
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <h1 className="truncate text-lg font-extrabold tracking-tight">Mushroom Dashboard</h1>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
              Could not load the dataset metadata. Make sure the app is served from its root directory.
            </p>
          )}

          {items === null && !error && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800" />
              ))}
            </div>
          )}

          {items && (
            <>
              {tab === "overview" && (
                <div className="space-y-10">
                  <SummaryCards items={items} />
                  <Charts items={items} />
                  <Disclaimer />
                </div>
              )}
              {tab === "gallery" && (
                <Gallery items={items} genus={genus} onGenusChange={setGenus} />
              )}
              {tab === "genera" && <GeneraExplorer items={items} onSelect={openGenus} />}
              {tab === "about" && <AboutTab items={items} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Disclaimer() {
  return (
    <footer className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <strong>Disclaimer:</strong> This dashboard is for visualizing an image dataset only. It is not a
      field guide and must not be used to identify edible or poisonous mushrooms. Never consume wild
      mushrooms based on photographs or this app — always consult a qualified mycologist.
    </footer>
  );
}
