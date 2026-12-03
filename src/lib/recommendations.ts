import { DISTRICT_PROFILES } from "./simulation";
import type { CitySnapshot, Incident, SimulationVariables } from "./types";

export interface MetricDelta {
  key: string;
  label: string;
  baseline: number;
  current: number;
  delta: number;
  higherIsBetter: boolean;
}

export function compareSnapshots(current: CitySnapshot, baseline: CitySnapshot): MetricDelta[] {
  const rows: MetricDelta[] = [
    {
      key: "cityHealth",
      label: "City health",
      baseline: baseline.cityHealth,
      current: current.cityHealth,
      delta: roundDelta(current.cityHealth - baseline.cityHealth),
      higherIsBetter: true,
    },
    {
      key: "trafficFlow",
      label: "Traffic flow",
      baseline: baseline.trafficFlow,
      current: current.trafficFlow,
      delta: roundDelta(current.trafficFlow - baseline.trafficFlow),
      higherIsBetter: true,
    },
    {
      key: "trafficPressure",
      label: "Traffic pressure",
      baseline: baseline.trafficPressure,
      current: current.trafficPressure,
      delta: roundDelta(current.trafficPressure - baseline.trafficPressure),
      higherIsBetter: false,
    },
    {
      key: "energyLoad",
      label: "Energy load",
      baseline: baseline.energyLoad,
      current: current.energyLoad,
      delta: roundDelta(current.energyLoad - baseline.energyLoad),
      higherIsBetter: false,
    },
    {
      key: "environmentalRisk",
      label: "Environmental risk",
      baseline: baseline.environmentalRisk,
      current: current.environmentalRisk,
      delta: roundDelta(current.environmentalRisk - baseline.environmentalRisk),
      higherIsBetter: false,
    },
    {
      key: "emergencyPressure",
      label: "Emergency pressure",
      baseline: baseline.emergencyPressure,
      current: current.emergencyPressure,
      delta: roundDelta(current.emergencyPressure - baseline.emergencyPressure),
      higherIsBetter: false,
    },
  ];

  for (const district of current.districts) {
    const base = baseline.districts.find((item) => item.id === district.id);
    if (!base) continue;
    rows.push({
      key: `district-${district.id}`,
      label: `${district.name} health`,
      baseline: base.health,
      current: district.health,
      delta: roundDelta(district.health - base.health),
      higherIsBetter: true,
    });
  }

  return rows;
}

function roundDelta(value: number): number {
  return Math.round(value * 10) / 10;
}

export function buildRecommendations(
  snapshot: CitySnapshot,
  variables: SimulationVariables,
  incidents: Incident[],
): string[] {
  const recommendations: string[] = [];
  const open = incidents.filter((incident) => incident.status !== "resolved");

  if (snapshot.trafficPressure >= 70 || variables.trafficDensity >= 75) {
    recommendations.push(
      "Hold non-essential freight out of Downtown and shift signal timing toward the north-south arterials until traffic pressure falls below 70.",
    );
  }
  if (variables.infrastructureCapacity <= 50 && snapshot.trafficPressure >= 60) {
    recommendations.push(
      "Restore at least one closed corridor before the peak. Capacity below 50 cannot absorb the current volume without a blockage incident.",
    );
  }
  if (snapshot.energyLoad >= 74 || variables.energyDemand >= 80) {
    recommendations.push(
      "Shed discretionary industrial load and stage backup capacity for the Technology Park and hospital feeders.",
    );
  }
  if (variables.rainIntensity >= 60 || snapshot.environment.floodRisk >= 60) {
    recommendations.push(
      "Open stormwater retention in the Green District and reduce speed limits on the ring roads while rain intensity stays elevated.",
    );
  }
  if (snapshot.emergencyPressure >= 68 || variables.emergencyActivity >= 75) {
    recommendations.push(
      "Clear hospital approach lanes in the Residential District and pre-position a second fire unit near the industrial edge.",
    );
  }
  if (snapshot.cityHealth < 50) {
    const weakest = [...snapshot.districts].sort((a, b) => a.health - b.health)[0];
    recommendations.push(
      `Prioritise ${weakest.name}. It is the weakest district at health ${weakest.health.toFixed(1)} and is pulling the city index down.`,
    );
  }
  if (open.length === 0 && snapshot.cityHealth >= 72) {
    recommendations.push(
      "Operating posture is stable. Keep the current capacity reserve and review the commuter wave before 08:00 and 17:30.",
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "No threshold is breached. Continue monitoring traffic pressure and grid stress as the simulation clock advances.",
    );
  }

  return recommendations.slice(0, 5);
}

export function districtNarrative(snapshot: CitySnapshot): string {
  const ordered = [...snapshot.districts].sort((a, b) => a.health - b.health);
  const weakest = ordered[0];
  const strongest = ordered[ordered.length - 1];
  return `${weakest.name} is the most stressed at ${weakest.health.toFixed(1)}. ${strongest.name} is the most stable at ${strongest.health.toFixed(1)}. Weights follow the city model: Downtown ${DISTRICT_PROFILES.downtown.healthWeight}, Residential ${DISTRICT_PROFILES.residential.healthWeight}, Industrial ${DISTRICT_PROFILES.industrial.healthWeight}, Technology Park ${DISTRICT_PROFILES.techPark.healthWeight}, Green ${DISTRICT_PROFILES.green.healthWeight}.`;
}
