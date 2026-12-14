"use client";

import { useEffect, useMemo, useState } from "react";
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
import type { PlantImage } from "@/lib/types";

const PALETTE = [
  "#4f7a38", "#4a5d43", "#96702a", "#5b6b7a", "#7a4a63",
  "#8a6d2f", "#3e5c50", "#96502f", "#6b4f2e", "#476b8a",
  "#7c5a2e", "#4f6e46", "#8a3b2e", "#5d6e3a", "#9c6b1e",
];

const LIGHT = {
  axis: "#988b74",
  grid: "#e0d7c2",
  tooltipBg: "#fbf8f0",
  tooltipBorder: "#e0d7c2",
  tooltipText: "#221c11",
  rust: "#4f7a38",
  moss: "#4a5d43",
  gold: "#96702a",
  cursorRust: "#4f7a38",
  cursorMoss: "#4a5d43",
  cursorGold: "#96702a",
};

const DARK = {
  axis: "#8d8069",
  grid: "#352b1c",
  tooltipBg: "#1f1a12",
  tooltipBorder: "#3d3420",
  tooltipText: "#ece2cd",
  rust: "#9cc383",
  moss: "#93a888",
  gold: "#d4b264",
  cursorRust: "#9cc383",
  cursorMoss: "#93a888",
  cursorGold: "#d4b264",
};

function useIsDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    setDark(el.classList.contains("dark"));
    const obs = new MutationObserver(() => setDark(el.classList.contains("dark")));
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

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

export default function Charts({ items }: { items: PlantImage[] }) {
  const dark = useIsDark();
  const c = dark ? DARK : LIGHT;

  const axis = useMemo(() => ({ fontSize: 11, fill: c.axis }), [c.axis]);
  const tooltipStyle = useMemo(
    () => ({
      borderRadius: 14,
      border: `1px solid ${c.tooltipBorder}`,
      background: c.tooltipBg,
      color: c.tooltipText,
      fontSize: 12,
      boxShadow: "0 8px 24px -8px rgb(0 0 0 / 0.25)",
    }),
    [c]
  );

  const speciesCounts = useMemo(() => {
    const map = new Map<string, { count: number; brightness: number }>();
    for (const i of items) {
      const s = map.get(i.species) ?? { count: 0, brightness: 0 };
      s.count++;
      s.brightness += typeof i.brightness === "number" ? i.brightness : 0;
      map.set(i.species, s);
    }
    return [...map.entries()]
      .map(([species, s]) => ({ species, count: s.count, brightness: +(s.brightness / s.count).toFixed(1) }))
      .sort((a, b) => b.brightness - a.brightness);
  }, [items]);

  const pieData = useMemo(
    () => speciesCounts.map((g, i) => ({ name: g.species, value: g.count, fill: PALETTE[i % PALETTE.length] })),
    [speciesCounts]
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
        <ChartCard title="Mean brightness per plant">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={speciesCounts} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="species" tick={axis} interval={0} angle={-35} textAnchor="end" height={60} />
                <YAxis tick={axis} domain={[0, 255]} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: c.cursorRust, fillOpacity: 0.08 }}
                  formatter={(v, _n, p) => [
                    `${typeof v === "number" ? v : Number(v)} / 255 · ${(p?.payload as { count?: number })?.count ?? ""} photos`,
                    "mean brightness",
                  ]}
                />
                <Bar dataKey="brightness" fill={c.rust} radius={[5, 5, 0, 0]} maxBarSize={22} />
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
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11, color: c.axis }} iconType="circle" iconSize={8} />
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
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="label" tick={axis} interval={1} />
                <YAxis tick={axis} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: c.cursorMoss, fillOpacity: 0.1 }} />
                <Bar dataKey="count" fill={c.moss} radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="File size">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sizeData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="label" tick={axis} interval={1} angle={-30} textAnchor="end" height={50} />
                <YAxis tick={axis} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: c.cursorGold, fillOpacity: 0.12 }} />
                <Bar dataKey="count" fill={c.gold} radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </section>
  );
}
