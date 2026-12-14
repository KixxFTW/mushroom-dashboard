"use client";

import { useEffect } from "react";
import type { PlantImage } from "@/lib/types";
import { PLANT_CAUTIONS } from "@/lib/cautions";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line/60 py-2.5 text-sm last:border-0">
      <span className="text-soft">{label}</span>
      <span className="text-right font-medium tabular-nums text-ink">{value}</span>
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
  item: PlantImage;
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.species} photo details`}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-line bg-card shadow-2xl sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-card/95 px-5 pb-2 pt-4 backdrop-blur-sm">
          <h2 className="font-display text-xl font-semibold italic">
            {item.species}
            {item.localName && (
              <span className="ml-2 align-middle font-sans text-sm font-normal not-italic text-moss">{item.localName}</span>
            )}
            <span className="ml-2 align-middle font-sans text-xs font-normal not-italic tabular-nums text-faint">
              {index + 1} of {total}
            </span>
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full text-soft transition-all hover:bg-paper hover:text-ink active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="relative mx-4 overflow-hidden rounded-2xl bg-line/50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={item.id}
            src={`/images/${item.filename}`}
            alt={`${item.species} plant`}
            className="max-h-[48vh] w-full object-contain"
          />
          <button
            onClick={() => onNavigate(-1)}
            aria-label="Previous image"
            className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink/55 text-paper backdrop-blur-sm transition-all hover:bg-ink/75 active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={() => onNavigate(1)}
            aria-label="Next image"
            className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink/55 text-paper backdrop-blur-sm transition-all hover:bg-ink/75 active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        {(item.uses || item.prep) && (
          <div className="mx-5 mt-3 rounded-xl border border-moss/30 bg-moss/10 p-3 text-xs leading-relaxed text-ink">
            {item.uses && <p><span className="font-semibold">Traditional use:</span> {item.uses}</p>}
            {item.prep && <p className="mt-1"><span className="font-semibold">Preparation:</span> {item.prep}</p>}
          </div>
        )}

        <div className="px-5 pb-1 pt-4">
          <Row label="Scientific name" value={item.species} />
          {item.localName && <Row label="Local name" value={item.localName} />}
          <Row label="ID" value={item.id} />
          <Row label="Dimensions" value={`${item.width} × ${item.height} px`} />
          <Row label="File size" value={`${(item.fileSize / 1024).toFixed(1)} KB`} />
          <Row
            label="Mean brightness"
            value={`${typeof item.brightness === "number" ? item.brightness.toFixed(1) : item.brightness} / 255`}
          />
          <Row label="Source" value={item.source} />
          {item.license && <Row label="License" value={item.license} />}
          {item.observedOn && <Row label="Observed" value={item.observedOn} />}
        </div>

        {item.attribution && (
          <p className="mx-5 mt-3 text-xs leading-relaxed text-faint">
            Photo: {item.attribution.replace(/^\(c\)\s*/i, "").split(",")[0].trim()}
            {item.license ? ` · ${item.license.toUpperCase()}` : ""} · via iNaturalist
          </p>
        )}

        {PLANT_CAUTIONS[item.species] && (
          <p
            className={`mx-5 mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
              PLANT_CAUTIONS[item.species].level === "toxic"
                ? "border-red-300/60 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
                : "border-gold/40 bg-gold/10 text-[#5c4a17] dark:text-gold"
            }`}
          >
            <strong>{PLANT_CAUTIONS[item.species].level === "toxic" ? "Contains toxic compounds. " : "Usage caution. "}</strong>
            {PLANT_CAUTIONS[item.species].note}
          </p>
        )}

        <div className="flex gap-2 px-5 pb-5 pt-3">
          <a
            href={`https://www.inaturalist.org/observations/${item.obsId}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-paper text-sm font-medium text-ink transition-all hover:-translate-y-0.5 hover:border-rust/40 hover:shadow-md active:scale-95"
          >
            View on iNaturalist
          </a>
          <a
            href={`/images/${item.filename}`}
            download={item.filename}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-rust text-sm font-medium text-paper shadow-sm transition-all hover:-translate-y-0.5 hover:bg-rust-deep hover:shadow-md active:scale-95"
          >
            Download
          </a>
        </div>

        <p className="mx-5 mb-5 rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs leading-relaxed text-[#5c4a17] dark:text-gold">
          For exploring image data only — not medical advice and never a basis for self-medication.
        </p>
      </div>
    </div>
  );
}
