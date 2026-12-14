"use client";

import { useEffect } from "react";
import type { MushroomImage } from "@/lib/types";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-stone-100 py-2 text-sm last:border-0 dark:border-stone-800">
      <span className="text-stone-500 dark:text-stone-400">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

export default function ImageModal({
  item,
  index,
  total,
  onNavigate,
  onClose,
}: {
  item: MushroomImage;
  index: number;
  total: number;
  onNavigate: (delta: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onNavigate(-1);
      if (e.key === "ArrowRight") onNavigate(1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, onNavigate]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.genus} image details`}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-4 shadow-2xl dark:bg-stone-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {item.genus}
            <span className="ml-2 text-xs font-normal text-stone-400">
              {index + 1} of {total}
            </span>
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-stone-100 dark:bg-stone-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={item.id}
            src={`/images/${item.filename}`}
            alt={`${item.genus} mushroom`}
            className="max-h-[50vh] w-full object-contain"
          />
          <button
            onClick={() => onNavigate(-1)}
            aria-label="Previous image"
            className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={() => onNavigate(1)}
            aria-label="Next image"
            className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        <div className="mt-4">
          <Row label="Genus" value={item.genus} />
          <Row label="ID" value={item.id} />
          <Row label="Dimensions" value={`${item.width} × ${item.height} px`} />
          <Row label="File size" value={`${(item.fileSize / 1024).toFixed(1)} KB`} />
          <Row
            label="Mean brightness"
            value={`${typeof item.brightness === "number" ? item.brightness.toFixed(1) : item.brightness} / 255`}
          />
          <Row label="Source" value={item.source} />
          {item.license && <Row label="License" value={item.license} />}
        </div>

        <div className="mt-4 flex gap-2">
          <a
            href={`https://www.inaturalist.org/observations/${item.obsId}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            View on iNaturalist
          </a>
          <a
            href={`/images/${item.filename}`}
            download={item.filename}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-700 text-sm font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            Download
          </a>
        </div>

        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          This dashboard is for exploring image data only. It is not a field guide and must not be used
          to identify edible or poisonous mushrooms. Never consume wild mushrooms based on photos or
          this app — consult a qualified mycologist.
        </p>
      </div>
    </div>
  );
}
