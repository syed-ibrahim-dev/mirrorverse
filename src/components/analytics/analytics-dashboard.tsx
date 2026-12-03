"use client";

import { useMemo, type CSSProperties } from "react";
import {
  Activity,
  Download,
  Gauge,
  ShieldAlert,
  TrendingUp,
  Zap,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCityStore } from "@/store/use-city-store";

type ExportFormat = "csv" | "json";

const panelStyle: CSSProperties = {
  background: "#111d32",
  border: "1px solid #24344b",
  borderRadius: 14,
  padding: 20,
  minWidth: 0,
};

const mutedStyle: React.CSSProperties = {
  color: "#91a5c5",
  fontSize: 11,
  letterSpacing: "0.09em",
  fontWeight: 700,
};

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function exportAnalytics(format: ExportFormat, payload: unknown) {
  if (format === "json") {
    downloadFile(
      "mirrorverse-analytics-report.json",
      JSON.stringify(payload, null, 2),
      "application/json"
    );
    return;
  }

  const data = payload as {
    generatedAt: string;
    metrics: Record<string, number>;
    districts: Array<Record<string, string | number>>;
    scenarios: Array<Record<string, string | number>>;
  };

  const rows: string[][] = [
    ["MIRRORVERSE ANALYTICS REPORT"],
    ["Generated at", data.generatedAt],
    [],
    ["CITY METRICS", "VALUE"],
    ...Object.entries(data.metrics).map(([key, value]) => [key, String(value)]),
    [],
    ["DISTRICT", "HEALTH", "CONGESTION", "ENERGY MW", "VEHICLES", "POPULATION"],
    ...data.districts.map((district) => [
      String(district.name),
      String(district.health),
      String(district.congestion),
      String(district.energy),
      String(district.vehicles),
      String(district.population),
    ]),
    [],
    ["SCENARIO", "TYPE", "INTENSITY", "HEALTH BEFORE", "HEALTH AFTER", "CREATED AT"],
    ...data.scenarios.map((scenario) => [
      String(scenario.name),
      String(scenario.type),
      String(scenario.intensity),
      String(scenario.healthBefore),
      String(scenario.healthAfter),
      String(scenario.createdAt),
    ]),
  ];

  const csv = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  downloadFile("mirrorverse-analytics-report.csv", csv, "text/csv;charset=utf-8");
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
  accent: string;
}) {
  return (
    <div
      style={{
        ...panelStyle,
        padding: 18,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <span style={mutedStyle}>{label}</span>
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            display: "grid",
            placeItems: "center",
            color: accent,
            background: `${accent}18`,
          }}
        >
          <Icon size={17} />
        </span>
      </div>
      <strong style={{ color: "#f3f7ff", fontSize: 26, lineHeight: 1.1 }}>
        {value}
      </strong>
      <span style={{ color: "#91a5c5", fontSize: 12 }}>{detail}</span>
    </div>
  );
}

function SectionHeading({
  title,
  description,
  tag,
}: {
  title: string;
  description: string;
  tag?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 12,
        marginBottom: 20,
        flexWrap: "wrap",
      }}
    >
      <div>
        <div style={{ color: "#f3f7ff", fontSize: 13, fontWeight: 750, letterSpacing: "0.06em" }}>
          {title}
        </div>
        <div style={{ color: "#91a5c5", fontSize: 12, marginTop: 6 }}>
          {description}
        </div>
      </div>
      {tag && (
        <span
          style={{
            color: "#55dfff",
            background: "#55dfff12",
            border: "1px solid #55dfff30",
            borderRadius: 6,
            padding: "5px 8px",
            fontSize: 10,
            letterSpacing: "0.08em",
            fontWeight: 700,
          }}
        >
          {tag}
        </span>
      )}
    </div>
  );
}

export default function AnalyticsDashboard() {
  const districts = useCityStore((state) => state.districts);
  const metrics = useCityStore((state) => state.metrics);
  const scenarioHistory = useCityStore((state) => state.scenarioHistory);
  const latestScenario = useCityStore((state) => state.latestScenario);

  const chartHistory = useMemo(() => {
    const chronological = [...scenarioHistory].reverse();
    return chronological.map((scenario, index) => ({
      run: `Run ${index + 1}`,
      name: scenario.name,
      health: scenario.after.health,
      congestion: scenario.after.congestion,
      energy: scenario.after.energyLoad,
      vehicles: scenario.after.activeVehicles,
    }));
  }, [scenarioHistory]);

  const districtData = useMemo(
    () =>
      districts.map((district) => ({
        name: district.name.replace(" District", "").replace(" Zone", ""),
        health: district.health,
        congestion: district.congestion,
        energy: district.energy,
        vehicles: district.vehicles,
      })),
    [districts]
  );

  const averageDistrictHealth = districts.length
    ? districts.reduce((total, district) => total + district.health, 0) /
      districts.length
    : 0;

  const highestCongestion = [...districts].sort(
    (a, b) => b.congestion - a.congestion
  )[0];

  const highestEnergy = [...districts].sort(
    (a, b) => b.energy - a.energy
  )[0];

  const report = useMemo(
    () => ({
      generatedAt: new Date().toISOString(),
      dataNotice:
        "All MIRRORVERSE city values are simulated demo data, not real-world measurements.",
      metrics: {
        cityHealth: metrics.health,
        activeVehicles: metrics.activeVehicles,
        energyLoadMW: metrics.energyLoad,
        activeIncidents: metrics.activeIncidents,
        cityCongestion: metrics.congestion,
      },
      districts: districts.map((district) => ({
        name: district.name,
        health: district.health,
        congestion: district.congestion,
        energy: district.energy,
        vehicles: district.vehicles,
        population: district.population,
        status: district.status,
      })),
      scenarios: scenarioHistory.map((scenario) => ({
        name: scenario.name,
        type: scenario.type,
        districtId: scenario.districtId,
        intensity: scenario.intensity,
        healthBefore: scenario.before.health,
        healthAfter: scenario.after.health,
        congestionBefore: scenario.before.congestion,
        congestionAfter: scenario.after.congestion,
        energyBefore: scenario.before.energyLoad,
        energyAfter: scenario.after.energyLoad,
        createdAt: scenario.createdAt,
      })),
      latestScenario,
    }),
    [metrics, districts, scenarioHistory, latestScenario]
  );

  const chartTooltipStyle = {
    background: "#0d1525",
    border: "1px solid #30445f",
    borderRadius: 8,
    color: "#f3f7ff",
    fontSize: 12,
  };

  return (
    <div className="content" style={{ paddingBottom: 30 }}>
      <style>{`
        .mv-analytics-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; }
        .mv-analytics-two { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(0,1fr); gap:14px; margin-top:14px; }
        .mv-analytics-three { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin-top:14px; }
        .mv-analytics-chart { width:100%; height:270px; }
        .mv-analytics-export { display:flex; gap:9px; flex-wrap:wrap; }
        .mv-analytics-export button { display:flex; align-items:center; gap:8px; border:1px solid #30445f; background:#14243a; color:#dce8fa; border-radius:8px; padding:10px 13px; cursor:pointer; font-size:12px; font-weight:650; }
        .mv-analytics-export button:hover { border-color:#55dfff; color:#55dfff; }
        .mv-analytics-table { width:100%; border-collapse:collapse; font-size:12px; }
        .mv-analytics-table th { text-align:left; color:#91a5c5; font-size:10px; letter-spacing:.07em; font-weight:700; padding:11px 9px; border-bottom:1px solid #24344b; }
        .mv-analytics-table td { color:#dce8fa; padding:13px 9px; border-bottom:1px solid #24344b; }
        .mv-analytics-table tr:last-child td { border-bottom:0; }
        .mv-analytics-status { display:inline-flex; border-radius:20px; padding:4px 8px; font-size:10px; font-weight:700; text-transform:uppercase; }
        .mv-analytics-status.normal { color:#35d6a0; background:#35d6a018; }
        .mv-analytics-status.warning { color:#ffbe5c; background:#ffbe5c18; }
        .mv-analytics-status.critical { color:#ff647c; background:#ff647c18; }
        @media(max-width:1100px) { .mv-analytics-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .mv-analytics-two { grid-template-columns:1fr; } .mv-analytics-three { grid-template-columns:1fr; } }
        @media(max-width:620px) { .mv-analytics-grid { grid-template-columns:1fr; } .mv-analytics-chart { height:230px; } .mv-analytics-table-wrap { overflow-x:auto; } }
      `}</style>

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <BarChart3 size={13} />
            CITY PERFORMANCE & INSIGHTS
          </div>
          <h1>Analytics</h1>
          <p>
            Explore simulated city performance, compare districts and review
            scenario outcomes.
          </p>
        </div>

        <div className="mv-analytics-export">
          <button onClick={() => exportAnalytics("csv", report)}>
            <Download size={15} />
            Export CSV
          </button>
          <button onClick={() => exportAnalytics("json", report)}>
            <Download size={15} />
            Export JSON
          </button>
        </div>
      </div>

      <div className="mv-analytics-grid">
        <MetricCard
          label="CITY HEALTH"
          value={`${metrics.health}%`}
          detail={`District average ${averageDistrictHealth.toFixed(1)}%`}
          icon={Activity}
          accent="#35d6a0"
        />
        <MetricCard
          label="CITY CONGESTION"
          value={`${metrics.congestion}%`}
          detail={
            highestCongestion
              ? `Highest: ${highestCongestion.name}`
              : "No district data"
          }
          icon={TrendingUp}
          accent="#ffbe5c"
        />
        <MetricCard
          label="ENERGY DEMAND"
          value={`${metrics.energyLoad} MW`}
          detail={
            highestEnergy
              ? `Highest district: ${highestEnergy.name}`
              : "No district data"
          }
          icon={Zap}
          accent="#55dfff"
        />
        <MetricCard
          label="ACTIVE INCIDENTS"
          value={String(metrics.activeIncidents)}
          detail="Current simulated incident count"
          icon={ShieldAlert}
          accent="#ff647c"
        />
      </div>

      <div className="mv-analytics-two">
        <section style={panelStyle}>
          <SectionHeading
            title="SCENARIO PERFORMANCE HISTORY"
            description="Recorded after-state values from executed simulations"
            tag="HISTORICAL RUNS"
          />
          {chartHistory.length ? (
            <div className="mv-analytics-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartHistory}>
                  <defs>
                    <linearGradient id="healthGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#55dfff" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#55dfff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#24344b" strokeDasharray="3 3" />
                  <XAxis dataKey="run" stroke="#91a5c5" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#91a5c5" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend wrapperStyle={{ color: "#91a5c5", fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="health"
                    name="City health"
                    stroke="#55dfff"
                    fill="url(#healthGradient)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="congestion"
                    name="Congestion"
                    stroke="#ffbe5c"
                    fill="transparent"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart message="Run a scenario in Scenario Lab to build a performance history." />
          )}
        </section>

        <section style={panelStyle}>
          <SectionHeading
            title="DISTRICT HEALTH COMPARISON"
            description="Current health score across all districts"
            tag="DISTRICT VIEW"
          />
          <div className="mv-analytics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtData} layout="vertical" margin={{ left: 8, right: 12 }}>
                <CartesianGrid stroke="#24344b" strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} stroke="#91a5c5" tick={{ fontSize: 10 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={105}
                  stroke="#91a5c5"
                  tick={{ fontSize: 10 }}
                />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="health" name="Health score" fill="#55dfff" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="mv-analytics-two">
        <section style={panelStyle}>
          <SectionHeading
            title="DISTRICT CONGESTION & ENERGY"
            description="Compare current simulated infrastructure pressure"
          />
          <div className="mv-analytics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtData}>
                <CartesianGrid stroke="#24344b" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#91a5c5" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="left" stroke="#ffbe5c" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" stroke="#55dfff" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ color: "#91a5c5", fontSize: 11 }} />
                <Bar yAxisId="left" dataKey="congestion" name="Congestion %" fill="#ffbe5c" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="energy" name="Energy MW" fill="#55dfff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section style={panelStyle}>
          <SectionHeading
            title="SCENARIO ACTIVITY"
            description="Recorded scenario executions"
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div style={{ background: "#0d1729", border: "1px solid #24344b", borderRadius: 10, padding: 15 }}>
              <span style={mutedStyle}>TOTAL RUNS</span>
              <div style={{ color: "#f3f7ff", fontSize: 27, fontWeight: 750, marginTop: 8 }}>
                {scenarioHistory.length}
              </div>
            </div>
            <div style={{ background: "#0d1729", border: "1px solid #24344b", borderRadius: 10, padding: 15 }}>
              <span style={mutedStyle}>DISTRICTS</span>
              <div style={{ color: "#f3f7ff", fontSize: 27, fontWeight: 750, marginTop: 8 }}>
                {districts.length}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 18, borderTop: "1px solid #24344b", paddingTop: 15 }}>
            <div style={{ ...mutedStyle, marginBottom: 9 }}>LATEST SCENARIO</div>
            {latestScenario ? (
              <>
                <div style={{ color: "#f3f7ff", fontSize: 14, fontWeight: 700 }}>
                  {latestScenario.name}
                </div>
                <div style={{ color: "#91a5c5", fontSize: 12, marginTop: 6 }}>
                  Intensity {latestScenario.intensity}% ·{" "}
                  {latestScenario.districtId === "all"
                    ? "Entire city"
                    : districts.find((district) => district.id === latestScenario.districtId)?.name ?? "Selected district"}
                </div>
                <div style={{ color: "#91a5c5", fontSize: 11, marginTop: 8 }}>
                  {new Date(latestScenario.createdAt).toLocaleString()}
                </div>
              </>
            ) : (
              <div style={{ color: "#91a5c5", fontSize: 12 }}>
                No scenario has been executed yet.
              </div>
            )}
          </div>
        </section>
      </div>

      <section style={{ ...panelStyle, marginTop: 14 }}>
        <SectionHeading
          title="DISTRICT PERFORMANCE TABLE"
          description="Current operational values for each simulated district"
          tag="LIVE STATE"
        />
        <div className="mv-analytics-table-wrap">
          <table className="mv-analytics-table">
            <thead>
              <tr>
                <th>DISTRICT</th>
                <th>STATUS</th>
                <th>HEALTH</th>
                <th>CONGESTION</th>
                <th>ENERGY</th>
                <th>VEHICLES</th>
                <th>POPULATION</th>
              </tr>
            </thead>
            <tbody>
              {districts.map((district) => (
                <tr key={district.id}>
                  <td style={{ fontWeight: 650 }}>{district.name}</td>
                  <td>
                    <span className={`mv-analytics-status ${district.status}`}>
                      {district.status}
                    </span>
                  </td>
                  <td>{district.health}%</td>
                  <td>{district.congestion}%</td>
                  <td>{district.energy} MW</td>
                  <td>{district.vehicles.toLocaleString()}</td>
                  <td>{district.population.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        style={{
          marginTop: 14,
          padding: "13px 16px",
          border: "1px solid #24344b",
          borderRadius: 10,
          color: "#91a5c5",
          fontSize: 11,
          display: "flex",
          alignItems: "center",
          gap: 9,
        }}
      >
        <Gauge size={15} color="#55dfff" />
        Analytics are calculated from the current Zustand city state and saved
        scenario history. All values are simulated demo data, not live city
        telemetry.
      </section>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div
      style={{
        height: "100%",
        minHeight: 220,
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        color: "#91a5c5",
        fontSize: 12,
        padding: 24,
      }}
    >
      <div>
        <RefreshCw size={22} style={{ margin: "0 auto 12px", opacity: 0.65 }} />
        <div>{message}</div>
      </div>
    </div>
  );
}