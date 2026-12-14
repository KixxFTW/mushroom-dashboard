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

const HEADINGS: Record<Tab, { title: string; sub: string }> = {
  overview: {
    title: "A field survey of 1,000 fungi",
    sub: "Research-grade photographs from iNaturalist, sorted by genus and measured.",
  },
  gallery: {
    title: "The collection",
    sub: "Every photograph in the dataset. Filter by genus, search, or sort.",
  },
  genera: {
    title: "Twenty-four genera",
    sub: "Tap a genus to open its images in the gallery.",
  },
  about: {
    title: "Where this data comes from",
    sub: "Sources, licences, and what this dashboard is — and is not.",
  },
};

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

  const heading = HEADINGS[tab];

  return (
    <div className="flex min-h-screen">
      <Sidebar nav={nav} tabs={TABS} open={navOpen} onClose={() => setNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={navOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-ink transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <h1 className="font-display truncate text-lg font-semibold italic">Mushroom Survey</h1>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          <div className="mb-8 hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rust">
              {items ? `${items.length.toLocaleString()} photographs · 24 genera` : "Loading dataset…"}
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold leading-[1.05] tracking-tight xl:text-5xl">
              {heading.title}
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-soft">{heading.sub}</p>
          </div>

          {error && (
            <p className="rounded-2xl border border-red-300/60 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              Could not load the dataset metadata. Make sure the app is served from its root directory.
            </p>
          )}

          {items === null && !error && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-card" />
              ))}
            </div>
          )}

          {items && (
            <>
              {tab === "overview" && (
                <div className="space-y-10">
                  <div className="lg:hidden">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rust">
                      {items.length.toLocaleString()} photographs · 24 genera
                    </p>
                    <h1 className="font-display mt-2 text-3xl font-semibold leading-[1.05] tracking-tight">
                      {heading.title}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-soft">{heading.sub}</p>
                  </div>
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
    <footer className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-xs leading-relaxed text-[#5c4a17] dark:border-gold/30 dark:bg-gold/10 dark:text-gold">
      <strong>Disclaimer:</strong> This dashboard is for visualizing an image dataset only. It is not a
      field guide and must not be used to identify edible or poisonous mushrooms. Never consume wild
      mushrooms based on photographs or this app — always consult a qualified mycologist.
    </footer>
  );
}
