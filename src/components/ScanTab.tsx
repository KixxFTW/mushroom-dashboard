"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PlantImage } from "@/lib/types";
import { identifyAll, identifyPlant, type Match } from "@/lib/identify";

type Capture = {
  id: string;
  dataUrl: string;
  species: string | null;
  note: string;
  savedAt: number;
};

const MAX_SAVED = 12;
const LS_KEY = "herbal-ph-captures";

function loadCaptures(): Capture[] {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as Capture[];
  } catch {
    return [];
  }
}

export default function ScanTab({ items }: { items: PlantImage[] }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, setPending] = useState<Blob | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [captures, setCaptures] = useState<Capture[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [identifying, setIdentifying] = useState(false);
  const [identifyError, setIdentifyError] = useState(false);
  const [liveOn, setLiveOn] = useState(false);
  const [liveMatches, setLiveMatches] = useState<Match[] | null>(null);
  const [liveStatus, setLiveStatus] = useState<"idle" | "starting" | "running" | "error">("idle");
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const busyRef = useRef(false);
  const smoothRef = useRef<Map<string, number> | null>(null);

  if (!hydrated && typeof window !== "undefined") {
    setCaptures(loadCaptures());
    setHydrated(true);
  }

  const species = useMemo(() => {
    const map = new Map<string, PlantImage>();
    for (const i of items) if (!map.has(i.species)) map.set(i.species, i);
    return [...map.values()].sort((a, b) => a.localName.localeCompare(b.localName));
  }, [items]);

  const speciesMeta = useMemo(() => new Map(items.map((i) => [i.species, i])), [items]);

  const pickedItem = useMemo(
    () => species.find((s) => s.species === picked) ?? null,
    [species, picked]
  );

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    setPreview(url);
    setPending(f);
    setPicked(null);
    setNote("");
    setMatches(null);
    setIdentifyError(false);
  };

  const stopLive = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    smoothRef.current = null;
    setLiveOn(false);
    setLiveStatus("idle");
    setLiveMatches(null);
  };

  useEffect(() => stopLive, []);

  const startLive = async () => {
    setLiveStatus("starting");
    setLiveMatches(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play();
      }
      smoothRef.current = null;
      setLiveOn(true);
      setLiveStatus("running");
      timerRef.current = setInterval(async () => {
        const vid = videoRef.current;
        if (!vid || busyRef.current || vid.readyState < 2) return;
        busyRef.current = true;
        try {
          const all = await identifyAll(vid);
          const prev = smoothRef.current ?? new Map<string, number>();
          const next = new Map<string, number>();
          const ALPHA = 0.45;
          for (const { species, prob } of all) {
            next.set(species, (prev.get(species) ?? 0) * (1 - ALPHA) + prob * ALPHA);
          }
          smoothRef.current = next;
          setLiveMatches(
            [...next.entries()]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([species, prob]) => ({
                species,
                localName: speciesMeta.get(species)?.localName ?? species,
                confidence: prob,
              }))
          );
        } catch {
        } finally {
          busyRef.current = false;
        }
      }, 1400);
    } catch {
      setLiveStatus("error");
    }
  };

  const runIdentify = async () => {
    if (!preview || identifying) return;
    setIdentifying(true);
    setIdentifyError(false);
    try {
      const img = new Image();
      img.src = preview;
      await img.decode();
      const result = await identifyPlant(img, speciesMeta);
      setMatches(result);
      if (result[0] && result[0].confidence > 0.35) setPicked(result[0].species);
    } catch {
      setIdentifyError(true);
    } finally {
      setIdentifying(false);
    }
  };

  const save = () => {
    if (!preview || !pending) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        const cap: Capture = {
          id: `${Date.now()}`,
          dataUrl: c.toDataURL("image/webp", 0.72),
          species: picked,
          note: note.trim(),
          savedAt: Date.now(),
        };
        setCaptures((prev) => {
          const next = [cap, ...prev].slice(0, MAX_SAVED);
          try {
            localStorage.setItem(LS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
        URL.revokeObjectURL(preview);
        setPreview(null);
        setPending(null);
        setPicked(null);
        setNote("");
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(pending);
  };

  const remove = (id: string) =>
    setCaptures((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-line bg-card p-5 shadow-[0_1px_2px_rgb(34_28_17/0.05)]">
        <h2 className="font-display text-xl font-semibold italic">Photograph a plant</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-soft">
          Capture or upload a photo, then use on-device AI to suggest a species or compare it
          against the references below. Suggestions are not identification — confirm with a
          licensed herbal practitioner before use.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex h-11 items-center gap-2 rounded-full bg-rust px-5 text-sm font-medium text-paper shadow-sm transition-all hover:-translate-y-0.5 hover:bg-rust-deep hover:shadow-md active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4.5 w-4.5">
              <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
              <circle cx="12" cy="13.5" r="3.5" />
            </svg>
            Take photo
          </button>
          <button
            onClick={() => {
              const i = document.createElement("input");
              i.type = "file";
              i.accept = "image/*";
              i.onchange = () => onFile(i.files?.[0]);
              i.click();
            }}
            className="flex h-11 items-center gap-2 rounded-full border border-line bg-card px-5 text-sm font-medium text-ink transition-all hover:-translate-y-0.5 hover:border-rust/40 hover:shadow-md active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4.5 w-4.5">
              <path d="M12 16V4m0 0-4 4m4-4 4 4" />
              <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>
            Upload photo
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-card p-5 shadow-[0_1px_2px_rgb(34_28_17/0.05)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold italic">Live identification</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-soft">
              Point the camera at a plant — the on-device model updates its guess every second or so.
            </p>
          </div>
          {liveOn ? (
            <button
              onClick={stopLive}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-red-300 bg-red-50 px-4 text-sm font-medium text-red-800 transition-all hover:bg-red-100 active:scale-95 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
            >
              <span className="h-2 w-2 rounded-full bg-red-600" />
              Stop
            </button>
          ) : (
            <button
              onClick={startLive}
              disabled={liveStatus === "starting"}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-rust px-5 text-sm font-medium text-paper shadow-sm transition-all hover:-translate-y-0.5 hover:bg-rust-deep hover:shadow-md active:scale-95 disabled:opacity-60"
            >
              {liveStatus === "starting" ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4.5 w-4.5">
                  <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
                  <circle cx="12" cy="13.5" r="3.5" />
                </svg>
              )}
              {liveStatus === "starting" ? "Starting…" : "Start live scan"}
            </button>
          )}
        </div>

        {liveStatus === "error" && (
          <p className="mt-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs leading-relaxed text-[#5c4a17] dark:text-gold">
            Camera unavailable — check permission or use a photo instead.
          </p>
        )}

        {(liveOn || liveStatus === "starting") && (
          <div className="mt-4">
            <div className="relative overflow-hidden rounded-xl bg-ink">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="aspect-[4/3] w-full -scale-x-100 object-cover"
              />
              {liveMatches?.[0] && liveStatus === "running" && (
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-xl bg-ink/70 px-3.5 py-2.5 backdrop-blur-sm">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-semibold italic text-paper">
                      {liveMatches[0].species}
                      <span className="ml-1.5 font-sans text-xs font-normal not-italic text-paper/70">{liveMatches[0].localName}</span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-paper/20 px-2.5 py-1 text-xs font-semibold tabular-nums text-paper">
                    {Math.round(liveMatches[0].confidence * 100)}%
                  </span>
                </div>
              )}
              {liveStatus === "starting" && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-paper/30 border-t-paper" />
                </div>
              )}
            </div>
            {liveMatches && liveMatches.length > 0 && (
              <div className="mt-2 flex gap-2">
                {liveMatches.slice(0, 3).map((m) => (
                  <div
                    key={m.species}
                    className="flex-1 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-center"
                  >
                    <p className="truncate text-[11px] font-semibold text-ink">{m.localName}</p>
                    <p className="text-[10px] tabular-nums text-faint">{Math.round(m.confidence * 100)}%</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {preview && (
        <div className="rounded-2xl border border-line bg-card p-4 shadow-[0_1px_2px_rgb(34_28_17/0.05)] sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="overflow-hidden rounded-xl bg-line/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Your plant" className="max-h-72 w-full object-contain" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <p className="flex-1 text-sm font-semibold text-ink">Compare with a reference species</p>
                <button
                  onClick={runIdentify}
                  disabled={identifying}
                  className="flex h-9 items-center gap-1.5 rounded-full bg-moss px-3.5 text-xs font-semibold text-paper transition-all hover:bg-moss/90 active:scale-95 disabled:opacity-60"
                >
                  {identifying ? (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                      <path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1M7.7 16.3l-2.1 2.1" />
                    </svg>
                  )}
                  {identifying ? "Identifying…" : "Identify"}
                </button>
              </div>
              {identifyError && (
                <p className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-[#5c4a17] dark:text-gold">
                  On-device identification failed to load. Check your connection once, then it works offline.
                </p>
              )}
              {matches && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-soft">AI suggestions</p>
                  {matches.map((m) => (
                    <button
                      key={m.species}
                      onClick={() => setPicked(m.species)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-all active:scale-[0.98] ${
                        picked === m.species ? "border-rust bg-rust/10" : "border-line bg-paper hover:border-rust/40"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">
                          {m.species}
                          <span className="ml-1.5 font-sans text-xs font-normal text-moss">{m.localName}</span>
                        </p>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line/70">
                          <div className="h-full rounded-full bg-gradient-to-r from-moss to-gold" style={{ width: `${m.confidence * 100}%` }} />
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-soft">{Math.round(m.confidence * 100)}%</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {species.map((s) => (
                  <button
                    key={s.species}
                    onClick={() => setPicked(picked === s.species ? null : s.species)}
                    className={`overflow-hidden rounded-lg border text-left transition-all active:scale-95 ${
                      picked === s.species
                        ? "border-rust ring-2 ring-rust/40"
                        : "border-line hover:border-rust/40"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/thumbs/${s.thumb}`} alt={s.species} className="aspect-square w-full object-cover" loading="lazy" />
                    <p className="truncate px-1.5 py-1 text-[10px] font-medium text-soft">{s.localName}</p>
                  </button>
                ))}
              </div>
              {pickedItem && (
                <div className="rounded-xl border border-moss/30 bg-moss/10 p-3 text-xs leading-relaxed">
                  <p className="font-semibold text-ink">{pickedItem.species} · {pickedItem.localName}</p>
                  <p className="mt-0.5 text-soft">{pickedItem.uses}</p>
                </div>
              )}
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (where found, condition…)"
                className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-rust focus:ring-2 focus:ring-rust/25"
              />
              <div className="flex gap-2">
                <button
                  onClick={save}
                  className="h-11 flex-1 rounded-full bg-rust text-sm font-medium text-paper shadow-sm transition-all hover:-translate-y-0.5 hover:bg-rust-deep hover:shadow-md active:scale-95"
                >
                  Save capture
                </button>
                <button
                  onClick={() => {
                    if (preview) URL.revokeObjectURL(preview);
                    setPreview(null);
                    setPending(null);
                  }}
                  className="h-11 rounded-full border border-line px-5 text-sm font-medium text-soft transition-all hover:text-ink active:scale-95"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {captures.length > 0 && (
        <div>
          <h3 className="font-display text-lg font-semibold italic">Saved captures</h3>
          <p className="mt-0.5 text-xs text-soft">Stored on this device only · {captures.length}/{MAX_SAVED}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {captures.map((c) => (
              <div key={c.id} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-line/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.dataUrl} alt="Saved plant capture" className="h-full w-full object-cover" />
                {c.species && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 pb-1 pt-4 text-[9px] font-semibold uppercase tracking-wide text-white">
                    {species.find((s) => s.species === c.species)?.localName ?? c.species}
                  </span>
                )}
                <button
                  onClick={() => remove(c.id)}
                  aria-label="Delete capture"
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-ink/60 text-paper opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3.5 w-3.5">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
