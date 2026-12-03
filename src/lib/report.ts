import { buildRecommendations, compareSnapshots } from "./recommendations";
import type { CitySnapshot, Incident, SimulationVariables } from "./types";

export interface ReportModel {
  title: string;
  generatedAt: string;
  scenarioName: string;
  clock: string;
  variables: SimulationVariables;
  current: CitySnapshot;
  baseline: CitySnapshot;
  origin: CitySnapshot;
  incidents: Incident[];
  recommendations: string[];
}

export function buildReportModel(input: {
  scenarioName: string;
  variables: SimulationVariables;
  current: CitySnapshot;
  baseline: CitySnapshot;
  origin: CitySnapshot;
  incidents: Incident[];
}): ReportModel {
  return {
    title: "MIRRORVERSE — Neo Meridian simulation report",
    generatedAt: new Date().toISOString(),
    scenarioName: input.scenarioName,
    clock: input.current.clock,
    variables: input.variables,
    current: input.current,
    baseline: input.baseline,
    origin: input.origin,
    incidents: input.incidents,
    recommendations: buildRecommendations(input.current, input.variables, input.incidents),
  };
}

export function reportToCsv(model: ReportModel): string {
  const deltas = compareSnapshots(model.current, model.baseline);
  const originDeltas = compareSnapshots(model.current, model.origin);
  const lines = [
    ["section", "field", "value"].join(","),
    row("meta", "scenario", model.scenarioName),
    row("meta", "clock", model.clock),
    row("meta", "generated_at", model.generatedAt),
    ...Object.entries(model.variables).map(([key, value]) => row("variable", key, String(value))),
    ...deltas.map((delta) =>
      row("versus_baseline", delta.label, `${delta.current} baseline ${delta.baseline} delta ${delta.delta}`),
    ),
    ...originDeltas.map((delta) =>
      row("versus_session_start", delta.label, `${delta.current} start ${delta.baseline} delta ${delta.delta}`),
    ),
    ...model.current.districts.map((district) =>
      row(
        "district",
        district.name,
        `health ${district.health} traffic ${district.trafficPressure} energy ${district.energyLoad} environment ${district.environmentalRisk}`,
      ),
    ),
    ...model.incidents.map((incident) =>
      row(
        "incident",
        incident.id,
        `${incident.title} | ${incident.districtName} | ${incident.severity} | ${incident.status} | ${incident.clock}`,
      ),
    ),
    ...model.recommendations.map((recommendation, index) => row("recommendation", String(index + 1), recommendation)),
  ];
  return lines.join("\n");
}

function row(section: string, field: string, value: string): string {
  return [section, field, value].map(csvCell).join(",");
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export function downloadTextFile(filename: string, contents: string, type: string): void {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
