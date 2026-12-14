"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PlantImage } from "@/lib/types";
import ImageModal from "./ImageModal";

const PAGE_SIZE = 48;

type SortKey = "species" | "brightness" | "fileSize" | "id";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "species", label: "Plant" },
  { key: "brightness", label: "Brightness" },
  { key: "fileSize", label: "File size" },
  { key: "id", label: "ID" },
];

export default function Gallery({
  items,
  species,
  onSpeciesChange,
}: {
  items: PlantImage[];
  species: string;
  onSpeciesChange: (s: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("species");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const speciesList = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items) counts.set(i.species, (counts.get(i.species) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter(
      (i) =>
        (species === "All" || i.species === species) &&
        (!q ||
          i.species.toLowerCase().includes(q) ||
          i.localName.toLowerCase().includes(q) ||
          i.id.toLowerCase().includes(q))
    );
    const val = (i: PlantImage) =>
      sort === "brightness"
        ? (typeof i.brightness === "number" ? i.brightness : 0)
        : sort === "fileSize"
          ? i.fileSize
          : i[sort];
    return [...list].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      return typeof va === "number" && typeof vb === "number" ? vb - va : String(va).localeCompare(String(vb));
    });
  }, [items, species, query, sort]);

  const shown = filtered.slice(0, visible);

  useEffect(() => {
    setVisible(PAGE_SIZE);
    setSelected(null);
  }, [species, query, sort]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length));
        }
      },
      { rootMargin: "600px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [filtered.length]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search plant or ID…"
            className="h-11 w-full rounded-xl border border-line bg-card pl-10 pr-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-rust focus:ring-2 focus:ring-rust/25"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          aria-label="Sort images"
          className="h-11 rounded-xl border border-line bg-card px-3 text-sm text-ink transition-colors focus:border-rust focus:outline-none"
        >
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              Sort: {s.label}
            </option>
          ))}
        </select>
        <p className="shrink-0 text-xs tabular-nums text-soft">
          {filtered.length.toLocaleString()} of {items.length.toLocaleString()}
        </p>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
        {["All", ...speciesList.map(([g]) => g)].map((g) => (
          <button
            key={g}
            onClick={() => onSpeciesChange(g)}
            className={`h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-all duration-200 active:scale-95 ${
              species === g
                ? "border-rust bg-rust text-paper shadow-sm"
                : "border-line bg-card text-soft hover:-translate-y-0.5 hover:border-rust/40 hover:text-ink"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {shown.map((item, idx) => (
          <button
            key={item.id}
            onClick={() => setSelected(idx)}
            className="group relative aspect-square overflow-hidden rounded-xl bg-line/60 focus:outline-none focus:ring-2 focus:ring-rust"
            aria-label={`${item.species} photo ${item.id}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/thumbs/${item.thumb}`}
              alt={item.species}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-1.5 pb-1.5 pt-5">
              <span className="truncate text-[10px] font-semibold uppercase tracking-wide text-white/95">
                {item.localName || item.species}
              </span>
            </span>
          </button>
        ))}
      </div>

      {shown.length < filtered.length && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          <button
            onClick={() => setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length))}
            className="h-11 rounded-full border border-line bg-card px-6 text-sm font-medium text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-rust/40 hover:shadow-md active:scale-95"
          >
            Load more · {filtered.length - shown.length} remaining
          </button>
        </div>
      )}

      {filtered.length === 0 && (
        <p className="py-12 text-center text-sm text-soft">No photographs match those filters.</p>
      )}

      {selected !== null && filtered[selected] && (
        <ImageModal
          item={filtered[selected]}
          index={selected}
          total={filtered.length}
          onNavigate={(d) =>
            setSelected((s) => {
              if (s === null) return s;
              return (s + d + filtered.length) % filtered.length;
            })
          }
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
