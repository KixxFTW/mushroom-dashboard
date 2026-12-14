import type { PlantImage } from "@/lib/types";

type Props = {
  items: PlantImage[];
};

function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="group rounded-2xl border border-line bg-card p-4 shadow-[0_1px_2px_rgb(34_28_17/0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-rust/30 hover:shadow-[0_8px_24px_-8px_rgb(156_74_28/0.25)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-soft">{label}</p>
      <p className="font-display mt-1.5 text-[26px] font-semibold leading-none tabular-nums">{value}</p>
      {sub && <p className="mt-1.5 text-xs text-faint">{sub}</p>}
    </div>
  );
}

export default function SummaryCards({ items }: Props) {
  const speciesCount = new Set(items.map((i) => i.species)).size;
  const avgRes =
    items.length > 0
      ? Math.round(items.reduce((s, i) => s + i.width * i.height, 0) / items.length)
      : 0;
  const avgSize =
    items.length > 0 ? items.reduce((s, i) => s + i.fileSize, 0) / items.length / 1024 : 0;

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card label="Photographs" value={items.length.toLocaleString()} sub="research-grade observations" />
      <Card label="Plants" value={String(speciesCount)} sub="medicinal plants" />
      <Card label="Mean resolution" value={`${avgRes.toLocaleString()}`} sub="pixels per image" />
      <Card label="Mean file size" value={`${avgSize.toFixed(1)} KB`} sub="WebP, max 512px" />
    </section>
  );
}
