"use client";

import { useMemo } from "react";
import type { MushroomImage } from "@/lib/types";
import { GENUS_RISKS } from "@/lib/toxicity";

type Props = {
  items: MushroomImage[];
  onSelect: (genus: string) => void;
};

export default function GeneraExplorer({ items, onSelect }: Props) {
  const stats = useMemo(() => {
    const map = new Map<string, { count: number; brightness: number; size: number; sample: MushroomImage }>();
    for (const i of items) {
      const s = map.get(i.genus);
      if (s) {
        s.count++;
        s.brightness += typeof i.brightness === "number" ? i.brightness : 0;
        s.size += i.fileSize;
      } else {
        map.set(i.genus, { count: 1, brightness: typeof i.brightness === "number" ? i.brightness : 0, size: i.fileSize, sample: i });
      }
    }
    return [...map.entries()]
      .map(([genus, s]) => ({
        genus,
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
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rust">Taxonomy</p>
        <h2 className="font-display mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Twenty-four genera, evenly surveyed
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((g, i) => (
          <button
            key={g.genus}
            onClick={() => onSelect(g.genus)}
            className="group overflow-hidden rounded-2xl border border-line bg-card text-left shadow-[0_1px_2px_rgb(34_28_17/0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-rust/30 hover:shadow-[0_12px_32px_-12px_rgb(156_74_28/0.3)] active:scale-[0.98]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-line/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/thumbs/${g.sample.thumb}`}
                alt={g.genus}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
              />
              <span className="absolute left-2 top-2 rounded-full bg-paper/90 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-soft backdrop-blur-sm">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="p-3">
              <p className="font-display truncate text-[15px] font-semibold italic">{g.genus}</p>
              {GENUS_RISKS[g.genus] && (
                <p
                  className={`mt-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    GENUS_RISKS[g.genus].level === "deadly" ? "text-red-700 dark:text-red-400" : "text-gold"
                  }`}
                >
                  {GENUS_RISKS[g.genus].level === "deadly" ? "contains deadly species" : "some toxic species"}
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
