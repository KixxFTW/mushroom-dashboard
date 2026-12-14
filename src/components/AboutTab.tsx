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
    <section className="max-w-2xl space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rust">Provenance</p>
        <h2 className="font-display mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Where this data comes from
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-soft">
          This dashboard visualizes 1,000 mushroom photographs sourced from{" "}
          <a
            href="https://www.inaturalist.org/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-rust underline decoration-rust/40 underline-offset-4 transition-colors hover:decoration-rust"
          >
            iNaturalist
          </a>
          , a community-supported biodiversity platform. Images come from research-grade observations
          across 24 fungal genera, balanced at roughly 42 images per genus.
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-card p-5 shadow-[0_1px_2px_rgb(34_28_17/0.05)]">
        <h3 className="font-display text-lg font-semibold italic">Dataset at a glance</h3>
        <dl className="mt-4 divide-y divide-line/70 text-sm">
          <div className="flex items-baseline justify-between py-2.5">
            <dt className="text-soft">Photographs</dt>
            <dd className="font-display text-lg font-semibold tabular-nums">{items.length.toLocaleString()}</dd>
          </div>
          <div className="flex items-baseline justify-between py-2.5">
            <dt className="text-soft">Genera</dt>
            <dd className="font-display text-lg font-semibold tabular-nums">{new Set(items.map((i) => i.genus)).size}</dd>
          </div>
          <div className="flex items-baseline justify-between py-2.5">
            <dt className="text-soft">Total image data</dt>
            <dd className="font-display text-lg font-semibold tabular-nums">{(totalSize / 1024 / 1024).toFixed(1)} MB</dd>
          </div>
          <div className="flex items-baseline justify-between py-2.5">
            <dt className="text-soft">Format</dt>
            <dd className="text-right text-sm font-medium">WebP · max 512px + 128px thumbs</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-2xl border border-line bg-card p-5 shadow-[0_1px_2px_rgb(34_28_17/0.05)]">
        <h3 className="font-display text-lg font-semibold italic">Licensing</h3>
        <p className="mt-2 text-sm leading-relaxed text-soft">
          Photos are contributed by iNaturalist observers under Creative Commons licences. The
          per-image licence is shown in each image's detail view and recorded in{" "}
          <code className="rounded-md bg-paper px-1.5 py-0.5 font-mono text-xs text-ink">metadata.json</code>.
        </p>
        <ul className="mt-4 space-y-2">
          {licenseCounts.map(([lic, n], i) => (
            <li key={lic} className="flex items-center gap-3 text-sm">
              <span className="w-24 shrink-0 font-mono text-xs text-soft">{lic}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/70">
                <div
                  className="h-full rounded-full bg-rust/80"
                  style={{ width: `${(n / items.length) * 100}%`, opacity: 1 - i * 0.12 }}
                />
              </div>
              <span className="w-10 text-right tabular-nums text-soft">{n}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm leading-relaxed text-[#5c4a17] dark:text-gold">
        <strong>Disclaimer:</strong> This dashboard is for visualizing an image dataset only. It is not
        a field guide and must not be used to identify edible or poisonous mushrooms. Never consume
        wild mushrooms based on photographs or this app — always consult a qualified mycologist.
      </div>
    </section>
  );
}
