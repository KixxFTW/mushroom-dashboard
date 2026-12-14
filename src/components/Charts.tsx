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
  "#9c4a1c", "#4a5d43", "#a97e22", "#5b6b7a", "#7a4a63",
  "#8a6d2f", "#3e5c50", "#96502f", "#6b4f2e", "#476b8a",
  "#7c5a2e", "#4f6e46", "#8a3b2e", "#5d6e3a", "#9c6b1e",
];

const AXIS = { fontSize: 11, fill: "#988b74" };
const GRID = "#e0d7c2";
const TOOLTIP_STYLE = {
  borderRadius: 14,
  border: "1px solid #e0d7c2",
  background: "#fbf8f0",
  fontSize: 12,
  boxShadow: "0 8px 24px -8px rgb(34 28 17 / 0.2)",
};

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-[0_1px_2px_rgb(34_28_17/0.05)] sm:p-5">
      <h3 className="font-display mb-3 text-base font-semibold italic">{title}</h3>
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
    const map = new Map<string, { count: number; brightness: number }>();
    for (const i of items) {
      const s = map.get(i.genus) ?? { count: 0, brightness: 0 };
      s.count++;
      s.brightness += typeof i.brightness === "number" ? i.brightness : 0;
      map.set(i.genus, s);
    }
    return [...map.entries()]
      .map(([genus, s]) => ({ genus, count: s.count, brightness: +(s.brightness / s.count).toFixed(1) }))
      .sort((a, b) => b.brightness - a.brightness);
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
        <ChartCard title="Mean brightness per genus">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={genusCounts} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="genus" tick={AXIS} interval={0} angle={-35} textAnchor="end" height={60} />
                <YAxis tick={AXIS} domain={[0, 255]} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: "#9c4a1c", fillOpacity: 0.06 }}
                  formatter={(v, _n, p) => [
                    `${typeof v === "number" ? v : Number(v)} / 255 · ${(p?.payload as { count?: number })?.count ?? ""} photos`,
                    "mean brightness",
                  ]}
                />
                <Bar dataKey="brightness" fill="#9c4a1c" radius={[5, 5, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Share of the collection">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="48%" outerRadius="72%" paddingAngle={2.5} strokeWidth={0}>
                  {pieData.map((p) => (
                    <Cell key={p.name} fill={p.fill} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Mean brightness">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brightnessData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="label" tick={AXIS} interval={1} />
                <YAxis tick={AXIS} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#4a5d43", fillOpacity: 0.08 }} />
                <Bar dataKey="count" fill="#4a5d43" radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="File size">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sizeData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="label" tick={AXIS} interval={1} angle={-30} textAnchor="end" height={50} />
                <YAxis tick={AXIS} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#a97e22", fillOpacity: 0.1 }} />
                <Bar dataKey="count" fill="#a97e22" radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </section>
  );
}
