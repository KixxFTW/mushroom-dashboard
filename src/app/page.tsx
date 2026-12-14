"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { MushroomImage } from "@/lib/types";
import SummaryCards from "@/components/SummaryCards";
import Gallery from "@/components/Gallery";
import ThemeToggle from "@/components/ThemeToggle";

const Charts = dynamic(() => import("@/components/Charts"), { ssr: false });

export default function Home() {
  const [items, setItems] = useState<MushroomImage[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/data/metadata.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(setItems)
      .catch(() => setError(true));
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Mushroom Image Dashboard</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Exploring {items ? items.length.toLocaleString() : "…"} mushroom images across genera.
          </p>
        </div>
        <ThemeToggle />
      </header>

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
        <div className="space-y-10">
          <SummaryCards items={items} />
          <Charts items={items} />
          <div>
            <h2 className="mb-4 text-lg font-bold">Gallery</h2>
            <Gallery items={items} />
          </div>
          <footer className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <strong>Disclaimer:</strong> This dashboard is for visualizing an image dataset only. It is
            not a field guide and must not be used to identify edible or poisonous mushrooms. Never
            consume wild mushrooms based on photographs or this app — always consult a qualified
            mycologist.
          </footer>
        </div>
      )}
    </main>
  );
}
