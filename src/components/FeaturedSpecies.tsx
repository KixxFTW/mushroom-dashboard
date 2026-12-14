"use client";

import { useMemo } from "react";
import type { PlantImage } from "@/lib/types";

const FEATURED = "Vitex negundo";

export default function FeaturedSpecies({
  items,
  onSelect,
}: {
  items: PlantImage[];
  onSelect: (species: string) => void;
}) {
  const { sample, count, uses, prep, localName } = useMemo(() => {
    const list = items.filter((i) => i.species === FEATURED);
    const pick = list.find((i) => i.width >= 400) ?? list[0] ?? items[0];
    return {
      sample: pick,
      count: list.length,
      uses: pick?.uses ?? "",
      prep: pick?.prep ?? "",
      localName: pick?.localName ?? "",
    };
  }, [items]);

  if (!sample) return null;

  return (
    <section className="grid overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_1px_2px_rgb(34_28_17/0.05)] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative min-h-64 overflow-hidden bg-line/50 lg:min-h-[380px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/images/${sample.filename}`}
          alt={`${sample.species} plant`}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />
        <span className="absolute bottom-4 left-4 rounded-full bg-paper/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink backdrop-blur-sm">
          Featured species
        </span>
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-moss">{localName}</p>
        <h2 className="font-display mt-2 text-3xl font-semibold italic tracking-tight sm:text-4xl">
          {sample.species}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-soft">{uses}</p>
        {prep && <p className="mt-2 text-sm leading-relaxed text-faint">{prep}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={() => onSelect(sample.species)}
            className="flex h-11 items-center gap-2 rounded-full bg-rust px-5 text-sm font-medium text-paper shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-rust-deep hover:shadow-md active:scale-95"
          >
            Browse {count} photos
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
          <p className="text-xs tabular-nums text-faint">{count} photographs in the dataset</p>
        </div>
      </div>
    </section>
  );
}
