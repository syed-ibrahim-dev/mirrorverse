import type { Scenario, SimulationVariables } from "./types";

export const VARIABLE_META = [
  {
    key: "trafficDensity",
    label: "Traffic density",
    hint: "Vehicle volume across the arterial network",
  },
  {
    key: "rainIntensity",
    label: "Rain intensity",
    hint: "Precipitation load on roads and stormwater",
  },
  {
    key: "energyDemand",
    label: "Energy demand",
    hint: "Requested electrical load before capacity limits",
  },
  {
    key: "populationDensity",
    label: "Population density",
    hint: "Relative occupancy against the city baseline",
  },
  {
    key: "infrastructureCapacity",
    label: "Infrastructure capacity",
    hint: "Available headroom in roads, grid, and civic systems",
  },
  {
    key: "emergencyActivity",
    label: "Emergency activity",
    hint: "Active response workload for fire, medical, and police",
  },
] as const;

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  variables: SimulationVariables;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "normal-operations",
    name: "Normal Operations",
    description: "Weekday baseline with spare infrastructure capacity and light weather.",
    variables: {
      trafficDensity: 35,
      rainIntensity: 10,
      energyDemand: 40,
      populationDensity: 45,
      infrastructureCapacity: 75,
      emergencyActivity: 15,
    },
  },
  {
    id: "rush-hour",
    name: "Rush Hour",
    description: "Commuter peak with dense occupancy and limited spare road capacity.",
    variables: {
      trafficDensity: 85,
      rainIntensity: 15,
      energyDemand: 55,
      populationDensity: 70,
      infrastructureCapacity: 68,
      emergencyActivity: 25,
    },
  },
  {
    id: "heavy-rainfall",
    name: "Heavy Rainfall",
    description: "Sustained storm reducing speeds and loading the stormwater network.",
    variables: {
      trafficDensity: 52,
      rainIntensity: 90,
      energyDemand: 46,
      populationDensity: 50,
      infrastructureCapacity: 64,
      emergencyActivity: 32,
    },
  },
  {
    id: "power-demand-surge",
    name: "Power Demand Surge",
    description: "Grid request spikes while generation and distribution headroom shrink.",
    variables: {
      trafficDensity: 40,
      rainIntensity: 12,
      energyDemand: 92,
      populationDensity: 62,
      infrastructureCapacity: 52,
      emergencyActivity: 22,
    },
  },
  {
    id: "road-closure",
    name: "Road Closure",
    description: "A major corridor is unavailable, pushing volume onto a thinner network.",
    variables: {
      trafficDensity: 80,
      rainIntensity: 22,
      energyDemand: 48,
      populationDensity: 58,
      infrastructureCapacity: 38,
      emergencyActivity: 36,
    },
  },
  {
    id: "emergency-response",
    name: "Emergency Response",
    description: "Citywide response tempo rises and priority movements disrupt regular flow.",
    variables: {
      trafficDensity: 62,
      rainIntensity: 28,
      energyDemand: 54,
      populationDensity: 52,
      infrastructureCapacity: 60,
      emergencyActivity: 90,
    },
  },
  {
    id: "combined-stress",
    name: "Combined Urban Stress Test",
    description: "Traffic, weather, power, and emergency load peak together.",
    variables: {
      trafficDensity: 88,
      rainIntensity: 78,
      energyDemand: 86,
      populationDensity: 80,
      infrastructureCapacity: 34,
      emergencyActivity: 74,
    },
  },
];

export const BASELINE_VARIABLES: SimulationVariables = SCENARIO_PRESETS[0].variables;

const PRESET_STAMP = "2026-01-01T00:00:00.000Z";

export function presetScenarios(): Scenario[] {
  return SCENARIO_PRESETS.map((preset) => ({
    id: `preset-${preset.id}`,
    name: preset.name,
    description: preset.description,
    variables: { ...preset.variables },
    presetId: preset.id,
    createdAt: PRESET_STAMP,
    updatedAt: PRESET_STAMP,
  }));
}

export function presetById(id: string): ScenarioPreset | undefined {
  return SCENARIO_PRESETS.find((preset) => preset.id === id);
}
