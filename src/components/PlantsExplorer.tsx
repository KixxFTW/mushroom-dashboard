"use client";

import { useMemo } from "react";
import type { PlantImage } from "@/lib/types";
import { PLANT_CAUTIONS } from "@/lib/cautions";

type Props = {
  items: PlantImage[];
  onSelect: (species: string) => void;
};

export default function PlantsExplorer({ items, onSelect }: Props) {
  const stats = useMemo(() => {
    const map = new Map<string, { count: number; brightness: number; size: number; sample: PlantImage }>();
    for (const i of items) {
      const s = map.get(i.species);
      if (s) {
        s.count++;
        s.brightness += typeof i.brightness === "number" ? i.brightness : 0;
        s.size += i.fileSize;
      } else {
        map.set(i.species, { count: 1, brightness: typeof i.brightness === "number" ? i.brightness : 0, size: i.fileSize, sample: i });
      }
    }
    return [...map.entries()]
      .map(([species, s]) => ({
        species,
        count: s.count,
        avgBrightness: s.brightness / s.count,
        avgSize: s.size / s.count / 1024,
        sample: s.sample,
      }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  return (
    <section>
      <div className="mb-5">
        <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Plants</h2>
        <p className="mt-1 text-sm text-soft">
          {stats.length} medicinal plants in the dataset. Tap a card to browse its images.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((g, i) => (
          <button
            key={g.species}
            onClick={() => onSelect(g.species)}
            className="group overflow-hidden rounded-2xl border border-line bg-card text-left shadow-[0_1px_2px_rgb(34_28_17/0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-rust/30 hover:shadow-[0_12px_32px_-12px_rgb(156_74_28/0.3)] active:scale-[0.98]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-line/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/thumbs/${g.sample.thumb}`}
                alt={g.species}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
              />
              <span className="absolute left-2 top-2 rounded-full bg-paper/90 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-soft backdrop-blur-sm">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="p-3">
              <p className="font-display truncate text-[15px] font-semibold italic">{g.species}</p>
              {g.sample.localName && (
                <p className="text-[11px] font-medium text-moss">{g.sample.localName}</p>
              )}
              {PLANT_CAUTIONS[g.species] && (
                <p
                  className={`mt-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    PLANT_CAUTIONS[g.species].level === "toxic" ? "text-red-700 dark:text-red-400" : "text-gold"
                  }`}
                >
                  {PLANT_CAUTIONS[g.species].level === "toxic" ? "toxic compounds" : "usage caution"}
                </p>
              )}
              <p className="mt-0.5 text-xs tabular-nums text-soft">
                {g.count} photos · {g.avgSize.toFixed(0)} KB avg
              </p>
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-moss to-gold transition-all duration-300"
                  style={{ width: `${(g.avgBrightness / 255) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] uppercase tracking-wide text-faint">
                light {g.avgBrightness.toFixed(0)}/255
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
