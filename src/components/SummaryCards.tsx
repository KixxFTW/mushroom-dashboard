import type { MushroomImage } from "@/lib/types";

type Props = {
  items: MushroomImage[];
};

function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{sub}</p>}
    </div>
  );
}

export default function SummaryCards({ items }: Props) {
  const genera = new Set(items.map((i) => i.genus)).size;
  const avgRes =
    items.length > 0
      ? Math.round(items.reduce((s, i) => s + i.width * i.height, 0) / items.length)
      : 0;
  const avgSize =
    items.length > 0 ? items.reduce((s, i) => s + i.fileSize, 0) / items.length / 1024 : 0;

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card label="Images" value={items.length.toLocaleString()} />
      <Card label="Genera" value={String(genera)} />
      <Card label="Avg resolution" value={`${avgRes.toLocaleString()} px`} />
      <Card label="Avg file size" value={`${avgSize.toFixed(1)} KB`} />
    </section>
  );
}
