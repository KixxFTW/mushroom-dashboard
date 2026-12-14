"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MushroomImage } from "@/lib/types";

const PALETTE = [
  "#b45309", "#15803d", "#1d4ed8", "#7c3aed", "#be185d",
  "#0f766e", "#a16207", "#4338ca", "#c2410c", "#4d7c0f",
  "#0369a1", "#86198f", "#9a3412", "#166534", "#6d28d9",
];

const AXIS = { fontSize: 11, fill: "#78716c" };
const GRID = "#e7e5e4";
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #d6d3d1",
  background: "#fff",
  fontSize: 12,
};

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function histogram(values: number[], bins: number, min: number, max: number) {
  const counts = new Array(bins).fill(0);
  const step = (max - min) / bins;
  for (const v of values) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((v - min) / step)));
    counts[i]++;
  }
  return counts.map((count, i) => ({
    label: `${Math.round(min + i * step)}–${Math.round(min + (i + 1) * step)}`,
    count,
  }));
}

export default function Charts({ items }: { items: MushroomImage[] }) {
  const genusCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of items) map.set(i.genus, (map.get(i.genus) ?? 0) + 1);
    return [...map.entries()]
      .map(([genus, count]) => ({ genus, count }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  const pieData = useMemo(
    () => genusCounts.map((g, i) => ({ name: g.genus, value: g.count, fill: PALETTE[i % PALETTE.length] })),
    [genusCounts]
  );

  const brightnessData = useMemo(
    () => histogram(items.map((i) => i.brightness).filter((b) => typeof b === "number"), 16, 0, 256),
    [items]
  );

  const sizeData = useMemo(() => {
    const sizes = items.map((i) => i.fileSize / 1024).filter((s) => s > 0);
    const max = Math.max(...sizes, 1);
    const binCount = 12;
    const counts = new Array(binCount).fill(0);
    for (const s of sizes) {
      const i = Math.min(binCount - 1, Math.floor((s / max) * binCount));
      counts[i]++;
    }
    return counts.map((count, i) => ({
      label: `${((i / binCount) * max).toFixed(0)}–${(((i + 1) / binCount) * max).toFixed(0)} KB`,
      count,
    }));
  }, [items]);

  return (
    <section className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Images per genus">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={genusCounts} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="genus" tick={AXIS} interval={0} angle={-35} textAnchor="end" height={60} />
                <YAxis tick={AXIS} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" fill="#b45309" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Genus share">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="75%" paddingAngle={2}>
                  {pieData.map((p) => (
                    <Cell key={p.name} fill={p.fill} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Brightness distribution">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brightnessData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="label" tick={AXIS} interval={1} />
                <YAxis tick={AXIS} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="File size distribution">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sizeData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="label" tick={AXIS} interval={1} angle={-30} textAnchor="end" height={50} />
                <YAxis tick={AXIS} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </section>
  );
}
