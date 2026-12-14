"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MushroomImage } from "@/lib/types";
import ImageModal from "./ImageModal";

const PAGE_SIZE = 48;

type SortKey = "genus" | "brightness" | "fileSize" | "id";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "genus", label: "Genus" },
  { key: "brightness", label: "Brightness" },
  { key: "fileSize", label: "File size" },
  { key: "id", label: "ID" },
];

export default function Gallery({
  items,
  genus,
  onGenusChange,
}: {
  items: MushroomImage[];
  genus: string;
  onGenusChange: (g: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("genus");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const genera = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items) counts.set(i.genus, (counts.get(i.genus) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter(
      (i) =>
        (genus === "All" || i.genus === genus) &&
        (!q || i.genus.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))
    );
    const val = (i: MushroomImage) =>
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
  }, [items, genus, query, sort]);

  const shown = filtered.slice(0, visible);

  useEffect(() => {
    setVisible(PAGE_SIZE);
    setSelected(null);
  }, [genus, query, sort]);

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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search genus or ID…"
            className="h-11 w-full rounded-xl border border-stone-300 bg-white pl-10 pr-3 text-sm outline-none placeholder:text-stone-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          aria-label="Sort images"
          className="h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        >
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              Sort: {s.label}
            </option>
          ))}
        </select>
        <p className="shrink-0 text-xs text-stone-500 dark:text-stone-400">
          {filtered.length.toLocaleString()} of {items.length.toLocaleString()} images
        </p>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
        {["All", ...genera.map(([g]) => g)].map((g) => (
          <button
            key={g}
            onClick={() => onGenusChange(g)}
            className={`h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
              genus === g
                ? "border-amber-700 bg-amber-700 text-white dark:border-amber-500 dark:bg-amber-600"
                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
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
            className="group relative aspect-square overflow-hidden rounded-xl bg-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-600 dark:bg-stone-800"
            aria-label={`${item.genus} image ${item.id}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/thumbs/${item.thumb}`}
              alt={item.genus}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[10px] font-medium text-white">
              {item.genus}
            </span>
          </button>
        ))}
      </div>

      {shown.length < filtered.length && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          <button
            onClick={() => setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length))}
            className="h-11 rounded-full border border-stone-300 bg-white px-6 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            Load more ({filtered.length - shown.length} remaining)
          </button>
        </div>
      )}

      {filtered.length === 0 && (
        <p className="py-12 text-center text-sm text-stone-500 dark:text-stone-400">
          No images match your filters.
        </p>
      )}

      {selected !== null && filtered[selected] && (
        <ImageModal
          item={filtered[selected]}
          index={selected}
          total={filtered.length}
          onNavigate={(d) =>
            setSelected((s) => {
              if (s === null) return s;
              const n = (s + d + filtered.length) % filtered.length;
              return n;
            })
          }
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
