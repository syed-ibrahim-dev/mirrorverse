import { buildRecommendations, compareSnapshots, districtNarrative } from "./recommendations";
import { computeSnapshot } from "./simulation";
import type { Incident, SimulationVariables } from "./types";
import { BASELINE_VARIABLES } from "./presets";

export interface AnalystContext {
  message: string;
  variables: SimulationVariables;
  tick: number;
  incidents: Incident[];
  scenarioName?: string | null;
}

export function demoAnalystReply(context: AnalystContext): string {
  const snapshot = computeSnapshot(context.variables, context.tick);
  const baseline = computeSnapshot(BASELINE_VARIABLES, context.tick);
  const deltas = compareSnapshots(snapshot, baseline);
  const recommendations = buildRecommendations(snapshot, context.variables, context.incidents);
  const open = context.incidents.filter((incident) => incident.status !== "resolved");
  const question = context.message.toLowerCase();
  const wantsCompare = /compar|baseline|versus|vs\b|differ/.test(question);
  const wantsRisk = /risk|incident|fail|stress|danger|weak/.test(question);
  const wantsAction = /recommend|interven|what should|fix|mitigat|action/.test(question);

  const lines: string[] = [];
  lines.push(
    `Demo analysis of ${context.scenarioName?.trim() || "the live scenario"} at ${snapshot.clock}. This explanation is computed from the Mirrorverse model, not from an external language model.`,
  );
  lines.push(
    `City health is ${snapshot.cityHealth.toFixed(1)}. Traffic flow is ${snapshot.trafficFlow.toFixed(1)} (pressure ${snapshot.trafficPressure.toFixed(1)}). Energy load is ${snapshot.energyLoad.toFixed(1)}. Environmental risk is ${snapshot.environmentalRisk.toFixed(1)}. Emergency pressure is ${snapshot.emergencyPressure.toFixed(1)}.`,
  );
  lines.push(districtNarrative(snapshot));

  if (open.length === 0) {
    lines.push("No open or acknowledged incidents are on the board.");
  } else {
    const summary = open
      .map((incident) => `${incident.title} in ${incident.districtName} (${incident.severity}, ${incident.status})`)
      .join("; ");
    lines.push(`Active incidents: ${summary}.`);
  }

  if (wantsCompare || !wantsRisk) {
    const health = deltas.find((row) => row.key === "cityHealth");
    const traffic = deltas.find((row) => row.key === "trafficPressure");
    const energy = deltas.find((row) => row.key === "energyLoad");
    if (health && traffic && energy) {
      lines.push(
        `Against Normal Operations at the same clock, city health is ${signed(health.delta)}, traffic pressure is ${signed(traffic.delta)}, and energy load is ${signed(energy.delta)}.`,
      );
    }
  }

  if (wantsRisk || open.length > 0) {
    const drivers = [
      ["Traffic density", context.variables.trafficDensity],
      ["Rain intensity", context.variables.rainIntensity],
      ["Energy demand", context.variables.energyDemand],
      ["Population density", context.variables.populationDensity],
      ["Emergency activity", context.variables.emergencyActivity],
    ].sort((a, b) => Number(b[1]) - Number(a[1]));
    lines.push(
      `Largest inputs right now: ${drivers
        .slice(0, 3)
        .map((item) => `${item[0]} ${Number(item[1]).toFixed(0)}`)
        .join(", ")}. Infrastructure capacity is ${context.variables.infrastructureCapacity.toFixed(0)}.`,
    );
  }

  if (wantsAction || !wantsCompare) {
    lines.push(`Interventions: ${recommendations.join(" ")}`);
  } else if (recommendations[0]) {
    lines.push(`Primary intervention: ${recommendations[0]}`);
  }

  return lines.join("\n\n");
}

function signed(value: number): string {
  const text = value.toFixed(1);
  return value > 0 ? `+${text}` : text;
}
