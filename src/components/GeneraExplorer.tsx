"use client";

import { useMemo } from "react";
import type { MushroomImage } from "@/lib/types";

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
      <h2 className="mb-1 text-lg font-bold">Genera</h2>
      <p className="mb-4 text-sm text-stone-500 dark:text-stone-400">
        {stats.length} genera in the dataset. Tap a card to browse its images.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((g) => (
          <button
            key={g.genus}
            onClick={() => onSelect(g.genus)}
            className="group overflow-hidden rounded-2xl border border-stone-200 bg-white text-left shadow-sm transition-shadow hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="aspect-[4/3] overflow-hidden bg-stone-200 dark:bg-stone-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/thumbs/${g.sample.thumb}`}
                alt={g.genus}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
            </div>
            <div className="p-3">
              <p className="truncate text-sm font-bold">{g.genus}</p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                {g.count} images · {g.avgSize.toFixed(0)} KB avg
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                <div
                  className="h-full rounded-full bg-amber-600"
                  style={{ width: `${(g.avgBrightness / 255) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-stone-400 dark:text-stone-500">
                brightness {g.avgBrightness.toFixed(0)}/255
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
