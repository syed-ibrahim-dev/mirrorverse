import type {
  CitySnapshot,
  DistrictId,
  DistrictProfile,
  DistrictSnapshot,
  Incident,
  IncidentSeverity,
  IncidentType,
  SimulationVariables,
  SystemStatus,
} from "./types";

export const SIM_START_MINUTE = 6 * 60;
export const FORMULA_VERSION = 1;

export const DISTRICT_PROFILES: Record<DistrictId, DistrictProfile> = {
  downtown: {
    id: "downtown",
    name: "Downtown",
    short: "DT",
    description:
      "High-rise commercial core with the heaviest commuter load and the civic plaza.",
    traffic: 1.18,
    energy: 1.12,
    environment: 0.95,
    emergency: 1.08,
    infrastructure: 0.94,
    population: 1.2,
    basePopulation: 42000,
    healthWeight: 0.28,
  },
  residential: {
    id: "residential",
    name: "Residential District",
    short: "RES",
    description:
      "Housing blocks, neighbourhood streets, and the city hospital campus.",
    traffic: 0.78,
    energy: 0.86,
    environment: 0.84,
    emergency: 0.92,
    infrastructure: 1.05,
    population: 1.16,
    basePopulation: 68000,
    healthWeight: 0.22,
  },
  industrial: {
    id: "industrial",
    name: "Industrial District",
    short: "IND",
    description:
      "Logistics yards and plants with the highest electrical and emissions load.",
    traffic: 0.92,
    energy: 1.32,
    environment: 1.28,
    emergency: 1.06,
    infrastructure: 0.86,
    population: 0.55,
    basePopulation: 16000,
    healthWeight: 0.18,
  },
  techPark: {
    id: "techPark",
    name: "Technology Park",
    short: "TECH",
    description:
      "Campus buildings with stronger infrastructure and a lighter traffic footprint.",
    traffic: 0.8,
    energy: 1.08,
    environment: 0.7,
    emergency: 0.72,
    infrastructure: 1.22,
    population: 0.74,
    basePopulation: 24000,
    healthWeight: 0.18,
  },
  green: {
    id: "green",
    name: "Green District",
    short: "GRN",
    description:
      "Parks and low pavilions that absorb some risk but flood when rainfall spikes.",
    traffic: 0.48,
    energy: 0.52,
    environment: 0.66,
    emergency: 0.6,
    infrastructure: 1.12,
    population: 0.5,
    basePopulation: 12000,
    healthWeight: 0.14,
  },
};

export function clamp(value: number, min = 0, max = 100): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function totalMinutesForTick(tick: number): number {
  return SIM_START_MINUTE + Math.max(0, Math.floor(tick));
}

export function formatClock(totalMinutes: number): string {
  const safe = ((Math.floor(totalMinutes) % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatSimulationClock(totalMinutes: number): string {
  const day = Math.floor(totalMinutes / (24 * 60)) + 1;
  return `Day ${day} · ${formatClock(totalMinutes)}`;
}

/** Deterministic commuter wave. Peaks near 08:00 and 17:30, dips overnight. */
export function rushOffset(totalMinutes: number): number {
  const hour = (((totalMinutes % 1440) + 1440) % 1440) / 60;
  const morning = Math.exp(-((hour - 8) ** 2) / 4.5);
  const evening = Math.exp(-((hour - 17.5) ** 2) / 5.5);
  const night = Math.exp(-((hour - 3.5) ** 2) / 8);
  return round1(morning * 10 + evening * 12 - night * 7);
}

/** Small deterministic ripple so short runs still move the charts. */
export function microVariation(tick: number): number {
  return round1(Math.sin((tick / 18) * Math.PI * 2) * 1.4);
}

export function computeTrafficPressure(
  variables: SimulationVariables,
  totalMinutes: number,
  tick: number,
): number {
  const raw =
    variables.trafficDensity * 0.72 +
    variables.rainIntensity * 0.16 +
    variables.populationDensity * 0.1 +
    variables.emergencyActivity * 0.08 +
    (100 - variables.infrastructureCapacity) * 0.2 +
    rushOffset(totalMinutes) * 0.85 +
    microVariation(tick);
  return round1(clamp(raw));
}

export function computeEnergyLoad(
  variables: SimulationVariables,
  totalMinutes: number,
  tick: number,
): number {
  const hour = (((totalMinutes % 1440) + 1440) % 1440) / 60;
  const evening = Math.exp(-((hour - 19) ** 2) / 10) * 8;
  const raw =
    variables.energyDemand * 0.68 +
    variables.populationDensity * 0.14 +
    variables.emergencyActivity * 0.06 +
    (100 - variables.infrastructureCapacity) * 0.18 +
    variables.rainIntensity * 0.03 +
    evening +
    microVariation(tick + 4) * 0.6;
  return round1(clamp(raw));
}

export function computeEnvironmentalRisk(
  variables: SimulationVariables,
  totalMinutes: number,
  tick: number,
): number {
  const hour = (((totalMinutes % 1440) + 1440) % 1440) / 60;
  const stormPulse = Math.sin(((hour - 6) / 24) * Math.PI * 2) * 2;
  const raw =
    variables.rainIntensity * 0.6 +
    variables.trafficDensity * 0.12 +
    variables.energyDemand * 0.08 +
    variables.populationDensity * 0.05 +
    variables.emergencyActivity * 0.04 +
    (100 - variables.infrastructureCapacity) * 0.1 +
    stormPulse +
    microVariation(tick + 9) * 0.4;
  return round1(clamp(raw));
}

export function computeEmergencyPressure(
  variables: SimulationVariables,
  totalMinutes: number,
  tick: number,
): number {
  const raw =
    variables.emergencyActivity * 0.6 +
    variables.rainIntensity * 0.12 +
    variables.trafficDensity * 0.1 +
    (100 - variables.infrastructureCapacity) * 0.14 +
    variables.energyDemand * 0.06 +
    Math.max(0, rushOffset(totalMinutes)) * 0.2 +
    microVariation(tick + 2) * 0.35;
  return round1(clamp(raw));
}

function systemStatus(load: number): SystemStatus {
  if (load >= 75) return "critical";
  if (load >= 55) return "strained";
  return "nominal";
}

function districtSnapshot(
  profile: DistrictProfile,
  variables: SimulationVariables,
  trafficPressure: number,
  energyLoad: number,
  environmentalRisk: number,
  emergencyPressure: number,
): DistrictSnapshot {
  const traffic = round1(clamp(trafficPressure * profile.traffic));
  const energy = round1(clamp(energyLoad * profile.energy));
  const environment = round1(clamp(environmentalRisk * profile.environment));
  const emergency = round1(clamp(emergencyPressure * profile.emergency));
  const infrastructure = round1(clamp(variables.infrastructureCapacity * profile.infrastructure));
  const population = round1(clamp(variables.populationDensity * profile.population));
  const health = round1(
    clamp(
      100 -
        traffic * 0.28 -
        energy * 0.22 -
        environment * 0.18 -
        emergency * 0.16 +
        (infrastructure - 55) * 0.1,
    ),
  );
  const populationCount = Math.round(
    profile.basePopulation * (0.55 + variables.populationDensity / 140),
  );

  return {
    id: profile.id,
    name: profile.name,
    health,
    trafficPressure: traffic,
    energyLoad: energy,
    environmentalRisk: environment,
    emergencyPressure: emergency,
    infrastructure,
    population,
    populationCount,
  };
}

export function computeSnapshot(variables: SimulationVariables, tick: number): CitySnapshot {
  const safeTick = Math.max(0, Math.floor(tick));
  const totalMinutes = totalMinutesForTick(safeTick);
  const trafficPressure = computeTrafficPressure(variables, totalMinutes, safeTick);
  const energyLoad = computeEnergyLoad(variables, totalMinutes, safeTick);
  const environmentalRisk = computeEnvironmentalRisk(variables, totalMinutes, safeTick);
  const emergencyPressure = computeEmergencyPressure(variables, totalMinutes, safeTick);

  const districts = (Object.values(DISTRICT_PROFILES) as DistrictProfile[]).map((profile) =>
    districtSnapshot(
      profile,
      variables,
      trafficPressure,
      energyLoad,
      environmentalRisk,
      emergencyPressure,
    ),
  );

  const cityHealth = round1(
    clamp(
      districts.reduce((sum, district) => {
        return sum + district.health * DISTRICT_PROFILES[district.id].healthWeight;
      }, 0),
    ),
  );

  const floodRisk = round1(
    clamp(
      variables.rainIntensity * 0.7 +
        (100 - variables.infrastructureCapacity) * 0.35 -
        8,
    ),
  );
  const emissionsIndex = round1(
    clamp(trafficPressure * 0.62 + energyLoad * 0.28 + variables.populationDensity * 0.1),
  );
  const environment = {
    precipitation: round1(clamp(variables.rainIntensity)),
    emissionsIndex,
    floodRisk,
    airQuality: round1(clamp(100 - emissionsIndex)),
    gridStress: energyLoad,
  };

  const civicLoad = round1(
    clamp(
      (100 - variables.infrastructureCapacity) * 0.45 +
        energyLoad * 0.3 +
        trafficPressure * 0.25,
    ),
  );

  const infrastructure = [
    {
      id: "power",
      name: "Power grid",
      load: energyLoad,
      status: systemStatus(energyLoad),
      detail: `Demand index ${energyLoad.toFixed(1)} against capacity ${variables.infrastructureCapacity.toFixed(0)}`,
    },
    {
      id: "roads",
      name: "Road network",
      load: trafficPressure,
      status: systemStatus(trafficPressure),
      detail: `Pressure ${trafficPressure.toFixed(1)} · flow ${(100 - trafficPressure).toFixed(1)}`,
    },
    {
      id: "stormwater",
      name: "Stormwater",
      load: floodRisk,
      status: systemStatus(floodRisk),
      detail: `Flood risk ${floodRisk.toFixed(1)} from rain ${variables.rainIntensity.toFixed(0)}`,
    },
    {
      id: "emergency",
      name: "Emergency services",
      load: emergencyPressure,
      status: systemStatus(emergencyPressure),
      detail: `Response pressure ${emergencyPressure.toFixed(1)}`,
    },
    {
      id: "civic",
      name: "Civic infrastructure",
      load: civicLoad,
      status: systemStatus(civicLoad),
      detail: `Combined stress ${civicLoad.toFixed(1)} with capacity ${variables.infrastructureCapacity.toFixed(0)}`,
    },
  ];

  return {
    tick: safeTick,
    totalMinutes,
    clock: formatSimulationClock(totalMinutes),
    timeLabel: formatClock(totalMinutes),
    trafficPressure,
    trafficFlow: round1(clamp(100 - trafficPressure)),
    energyLoad,
    environmentalRisk,
    emergencyPressure,
    cityHealth,
    districts,
    environment,
    infrastructure,
  };
}

const SEVERITY_RANK: Record<IncidentSeverity, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

function severityFor(value: number, threshold: number): IncidentSeverity {
  if (value >= 90 || value >= threshold + 22) return "critical";
  if (value >= threshold + 12) return "high";
  if (value >= threshold + 5) return "medium";
  return "low";
}

function extremeDistrict(
  districts: DistrictSnapshot[],
  key: keyof Pick<
    DistrictSnapshot,
    "trafficPressure" | "energyLoad" | "environmentalRisk" | "emergencyPressure" | "health" | "infrastructure"
  >,
  mode: "max" | "min",
): DistrictSnapshot {
  return districts.reduce((best, district) => {
    const current = district[key];
    const winning = best[key];
    if (mode === "max") return current > winning ? district : best;
    return current < winning ? district : best;
  });
}

const INCIDENT_COPY: Record<IncidentType, { title: string; noun: string }> = {
  traffic_congestion: { title: "Traffic congestion", noun: "traffic pressure" },
  road_blockage: { title: "Road blockage", noun: "network restriction" },
  heavy_rainfall: { title: "Heavy rainfall", noun: "environmental risk" },
  energy_overload: { title: "Energy overload", noun: "energy load" },
  infrastructure_failure: { title: "Infrastructure failure", noun: "civic stress" },
  emergency_response: { title: "Emergency response required", noun: "emergency pressure" },
};

interface IncidentRule {
  type: IncidentType;
  triggered: boolean;
  value: number;
  threshold: number;
  district: DistrictSnapshot;
}

function incidentRules(snapshot: CitySnapshot, variables: SimulationVariables): IncidentRule[] {
  const worstTraffic = extremeDistrict(snapshot.districts, "trafficPressure", "max");
  const worstEnergy = extremeDistrict(snapshot.districts, "energyLoad", "max");
  const worstEmergency = extremeDistrict(snapshot.districts, "emergencyPressure", "max");
  const weakestInfra = extremeDistrict(snapshot.districts, "infrastructure", "min");
  const green = snapshot.districts.find((district) => district.id === "green") ?? worstTraffic;

  return [
    {
      type: "traffic_congestion",
      triggered: snapshot.trafficPressure >= 70,
      value: snapshot.trafficPressure,
      threshold: 70,
      district: worstTraffic,
    },
    {
      type: "road_blockage",
      triggered: snapshot.trafficPressure >= 76 && variables.infrastructureCapacity <= 55,
      value: snapshot.trafficPressure,
      threshold: 76,
      district: worstTraffic,
    },
    {
      type: "heavy_rainfall",
      triggered: variables.rainIntensity >= 60 && snapshot.environmentalRisk >= 58,
      value: snapshot.environmentalRisk,
      threshold: 58,
      district: green,
    },
    {
      type: "energy_overload",
      triggered: snapshot.energyLoad >= 74,
      value: snapshot.energyLoad,
      threshold: 74,
      district: worstEnergy,
    },
    {
      type: "infrastructure_failure",
      triggered:
        variables.infrastructureCapacity <= 42 &&
        (snapshot.energyLoad >= 60 || snapshot.trafficPressure >= 68),
      value: Math.max(snapshot.energyLoad, snapshot.trafficPressure),
      threshold: 68,
      district: weakestInfra,
    },
    {
      type: "emergency_response",
      triggered: snapshot.emergencyPressure >= 68,
      value: snapshot.emergencyPressure,
      threshold: 68,
      district: worstEmergency,
    },
  ];
}

export function evaluateIncidents(
  snapshot: CitySnapshot,
  variables: SimulationVariables,
  existing: Incident[],
): { incidents: Incident[]; opened: Incident[] } {
  const incidents = existing.map((incident) => ({ ...incident }));
  const opened: Incident[] = [];

  for (const rule of incidentRules(snapshot, variables)) {
    if (!rule.triggered) continue;
    const activeIndex = incidents.findIndex(
      (incident) =>
        incident.type === rule.type &&
        incident.districtId === rule.district.id &&
        incident.status !== "resolved",
    );
    const severity = severityFor(rule.value, rule.threshold);
    if (activeIndex >= 0) {
      const current = incidents[activeIndex];
      if (SEVERITY_RANK[severity] > SEVERITY_RANK[current.severity]) {
        incidents[activeIndex] = { ...current, severity };
      }
      continue;
    }
    const coolingDown = incidents.some(
      (incident) =>
        incident.type === rule.type &&
        incident.districtId === rule.district.id &&
        incident.status === "resolved" &&
        incident.resolvedTick != null &&
        snapshot.tick - incident.resolvedTick < 10,
    );
    if (coolingDown) continue;

    const copy = INCIDENT_COPY[rule.type];
    const incident: Incident = {
      id: `INC-${rule.type}-${rule.district.id}-${snapshot.tick}`,
      districtId: rule.district.id,
      districtName: rule.district.name,
      type: rule.type,
      severity,
      title: copy.title,
      description: `${copy.title} in ${rule.district.name}. ${copy.noun} is ${rule.value.toFixed(1)} at ${snapshot.clock}, above the operating threshold of ${rule.threshold}.`,
      tick: snapshot.tick,
      totalMinutes: snapshot.totalMinutes,
      clock: snapshot.clock,
      status: "open",
      acknowledgedTick: null,
      resolvedTick: null,
    };
    incidents.push(incident);
    opened.push(incident);
  }

  return { incidents, opened };
}

export function toneForScore(score: number): "good" | "watch" | "bad" {
  if (score >= 70) return "good";
  if (score >= 45) return "watch";
  return "bad";
}

export function toneForPressure(pressure: number): "good" | "watch" | "bad" {
  if (pressure >= 75) return "bad";
  if (pressure >= 55) return "watch";
  return "good";
}

export function nightFactor(totalMinutes: number): number {
  const hour = (((totalMinutes % 1440) + 1440) % 1440) / 60;
  const daylight = Math.sin(((hour - 6) / 12) * Math.PI);
  return round1(clamp(1 - Math.max(0, daylight), 0.08, 1));
}

export function daylightFactor(totalMinutes: number): number {
  const hour = (((totalMinutes % 1440) + 1440) % 1440) / 60;
  const daylight = Math.sin(((hour - 6) / 12) * Math.PI);
  return clamp(Math.max(daylight, 0), 0.12, 1);
}
