"use client";

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CitySnapshot } from "@/lib/types";

const tooltipStyle = {
  background: "#101827",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8,
  fontSize: 12,
};

export function HistoryChart({
  history,
  series,
  height = 220,
}: {
  history: CitySnapshot[];
  series: { key: keyof CitySnapshot; name: string; color: string }[];
  height?: number;
}) {
  const data = history.map((point) => {
    const row: Record<string, string | number> = { time: point.timeLabel };
    for (const item of series) row[item.name] = Number(point[item.key]);
    return row;
  });

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="time" tick={{ fill: "#93A4BD", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis domain={[0, 100]} tick={{ fill: "#93A4BD", fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
          <Tooltip contentStyle={tooltipStyle} />
          {series.map((item) =>
            series.length > 1 ? (
              <Line key={item.name} type="monotone" dataKey={item.name} stroke={item.color} strokeWidth={2} dot={false} />
            ) : (
              <Area
                key={item.name}
                type="monotone"
                dataKey={item.name}
                stroke={item.color}
                fill={item.color}
                fillOpacity={0.16}
                strokeWidth={2}
                dot={false}
              />
            ),
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistrictHealthChart({
  districts,
  baseline,
  height = 240,
}: {
  districts: { name: string; health: number }[];
  baseline?: { name: string; health: number }[];
  height?: number;
}) {
  const data = districts.map((district) => ({
    name: district.name.replace(" District", "").replace("Technology Park", "Tech Park"),
    current: district.health,
    baseline: baseline?.find((item) => item.name === district.name)?.health,
  }));

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: "#93A4BD", fontSize: 11 }} tickLine={false} axisLine={false} interval={0} />
          <YAxis domain={[0, 100]} tick={{ fill: "#93A4BD", fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
          <Tooltip contentStyle={tooltipStyle} />
          {baseline ? <Legend wrapperStyle={{ fontSize: 12, color: "#93A4BD" }} /> : null}
          <Bar dataKey="current" name="Scenario" fill="#8B72FF" radius={[4, 4, 0, 0]} maxBarSize={28} />
          {baseline ? <Bar dataKey="baseline" name="Baseline" fill="#28D7F2" radius={[4, 4, 0, 0]} maxBarSize={28} /> : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
