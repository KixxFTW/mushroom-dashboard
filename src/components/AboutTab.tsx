"use client";

import { useMemo } from "react";
import type { MushroomImage } from "@/lib/types";

export default function AboutTab({ items }: { items: MushroomImage[] }) {
  const licenseCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) {
      const k = i.license || "unspecified";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  const totalSize = items.reduce((s, i) => s + i.fileSize, 0);

  return (
    <section className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-lg font-bold">About this dataset</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          This dashboard visualizes 1,000 mushroom photographs sourced from{" "}
          <a
            href="https://www.inaturalist.org/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-amber-700 underline underline-offset-2 dark:text-amber-400"
          >
            iNaturalist
          </a>
          , a community-supported biodiversity platform. Images come from research-grade observations
          across 24 fungal genera, balanced at roughly 42 images per genus.
        </p>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-sm font-semibold">Dataset stats</h3>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-stone-500 dark:text-stone-400">Images</dt><dd className="font-medium tabular-nums">{items.length.toLocaleString()}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500 dark:text-stone-400">Genera</dt><dd className="font-medium tabular-nums">{new Set(items.map((i) => i.genus)).size}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500 dark:text-stone-400">Total image data</dt><dd className="font-medium tabular-nums">{(totalSize / 1024 / 1024).toFixed(1)} MB</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500 dark:text-stone-400">Format</dt><dd className="font-medium">WebP, max 512px + 128px thumbs</dd></div>
        </dl>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-sm font-semibold">Licensing</h3>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          Photos are contributed by iNaturalist observers under Creative Commons licenses. The
          per-image license is shown in each image's detail view and recorded in{" "}
          <code className="rounded bg-stone-100 px-1 text-xs dark:bg-stone-800">metadata.json</code>.
        </p>
        <ul className="mt-3 space-y-1.5">
          {licenseCounts.map(([lic, n]) => (
            <li key={lic} className="flex items-center justify-between text-sm">
              <span className="font-mono text-xs">{lic}</span>
              <span className="tabular-nums text-stone-500 dark:text-stone-400">{n}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        <strong>Disclaimer:</strong> This dashboard is for visualizing an image dataset only. It is not
        a field guide and must not be used to identify edible or poisonous mushrooms. Never consume
        wild mushrooms based on photographs or this app — always consult a qualified mycologist.
      </div>
    </section>
  );
}
