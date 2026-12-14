"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import rawMeta from "../../public/data/metadata.json";
import type { PlantImage } from "@/lib/types";
import SummaryCards from "@/components/SummaryCards";
import Gallery from "@/components/Gallery";
import PlantsExplorer from "@/components/PlantsExplorer";
import AboutTab from "@/components/AboutTab";
import ScanTab from "@/components/ScanTab";
import FeaturedSpecies from "@/components/FeaturedSpecies";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";

const Charts = dynamic(() => import("@/components/Charts"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-4 lg:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-64 animate-pulse rounded-2xl border border-line bg-card" />
      ))}
    </div>
  ),
});

const ITEMS = rawMeta as unknown as PlantImage[];

type Tab = "overview" | "gallery" | "plants" | "scan" | "about";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "gallery", label: "Gallery" },
  { id: "plants", label: "Plants" },
  { id: "scan", label: "Scan" },
  { id: "about", label: "About" },
];

const HEADINGS: Record<Tab, { title: string; sub: string }> = {
  overview: {
    title: "Overview",
    sub: "Summary statistics and charts for the plant image dataset.",
  },
  gallery: {
    title: "Gallery",
    sub: "Browse all images. Filter by plant, search, or sort.",
  },
  plants: {
    title: "Plants",
    sub: "Per-plant statistics. Tap a plant to view its images.",
  },
  scan: {
    title: "Scan",
    sub: "Photograph a plant and compare it with the reference species.",
  },
  about: {
    title: "About",
    sub: "Dataset source, licensing, and disclaimer.",
  },
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("overview");
  const [species, setSpecies] = useState("All");
  const [navOpen, setNavOpen] = useState(false);

  const items = ITEMS;

  const openSpecies = (s: string) => {
    setSpecies(s);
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
          <h1 className="font-display truncate text-lg font-semibold italic">Herbal PH</h1>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          <div className="mb-8 hidden lg:block">
            <h1 className="font-display text-3xl font-semibold tracking-tight xl:text-4xl">
              {heading.title}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-soft">{heading.sub}</p>
          </div>

          {items && (
            <>
              {tab === "overview" && (
                <div className="space-y-10">
                  <div className="lg:hidden">
                    <h1 className="font-display text-2xl font-semibold tracking-tight">
                      {heading.title}
                    </h1>
                    <p className="mt-1.5 text-sm leading-relaxed text-soft">{heading.sub}</p>
                  </div>
                  <FeaturedSpecies items={items} onSelect={openSpecies} />
                  <SummaryCards items={items} />
                  <Charts items={items} />
                  <Disclaimer />
                </div>
              )}
              {tab === "gallery" && (
                <Gallery items={items} species={species} onSpeciesChange={setSpecies} />
              )}
              {tab === "plants" && <PlantsExplorer items={items} onSelect={openSpecies} />}
              {tab === "scan" && <ScanTab items={items} />}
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
      herbal reference and must not be used for self-medication. Consult a physician or licensed herbal practitioner before using any plant medicinally.
    </footer>
  );
}
