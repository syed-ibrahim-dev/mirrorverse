import { z } from "zod";
import { DISTRICT_IDS, INCIDENT_TYPES, VARIABLE_KEYS } from "./types";

export const variablesSchema = z.object({
  trafficDensity: z.number().min(0).max(100),
  rainIntensity: z.number().min(0).max(100),
  energyDemand: z.number().min(0).max(100),
  populationDensity: z.number().min(0).max(100),
  infrastructureCapacity: z.number().min(0).max(100),
  emergencyActivity: z.number().min(0).max(100),
});

export const scenarioSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  description: z.string().max(400),
  variables: variablesSchema,
  presetId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const settingsSchema = z.object({
  defaultSpeed: z.union([z.literal(1), z.literal(2), z.literal(5)]),
  defaultView: z.enum(["overview", "downtown", "aerial"]),
  showTraffic: z.boolean(),
  showWeather: z.boolean(),
  showLabels: z.boolean(),
  showIncidents: z.boolean(),
  showVehicles: z.boolean(),
  reducedMotion: z.boolean(),
  showEnvironment: z.boolean(),
  showActivity: z.boolean(),
  compactDashboard: z.boolean(),
});

const districtSnapshotSchema = z.object({
  id: z.enum(DISTRICT_IDS),
  name: z.string(),
  health: z.number(),
  trafficPressure: z.number(),
  energyLoad: z.number(),
  environmentalRisk: z.number(),
  emergencyPressure: z.number(),
  infrastructure: z.number(),
  population: z.number(),
  populationCount: z.number(),
});

const snapshotSchema = z.object({
  tick: z.number().int().min(0),
  totalMinutes: z.number(),
  clock: z.string(),
  timeLabel: z.string(),
  trafficPressure: z.number(),
  trafficFlow: z.number(),
  energyLoad: z.number(),
  environmentalRisk: z.number(),
  emergencyPressure: z.number(),
  cityHealth: z.number(),
  districts: z.array(districtSnapshotSchema).length(5),
  environment: z.object({
    precipitation: z.number(),
    emissionsIndex: z.number(),
    floodRisk: z.number(),
    airQuality: z.number(),
    gridStress: z.number(),
  }),
  infrastructure: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      load: z.number(),
      status: z.enum(["nominal", "strained", "critical"]),
      detail: z.string(),
    }),
  ),
});

const incidentSchema = z.object({
  id: z.string(),
  districtId: z.enum(DISTRICT_IDS),
  districtName: z.string(),
  type: z.enum(INCIDENT_TYPES),
  severity: z.enum(["low", "medium", "high", "critical"]),
  title: z.string(),
  description: z.string(),
  tick: z.number(),
  totalMinutes: z.number(),
  clock: z.string(),
  status: z.enum(["open", "acknowledged", "resolved"]),
  acknowledgedTick: z.number().nullable(),
  resolvedTick: z.number().nullable(),
});

const activitySchema = z.object({
  id: z.string(),
  tick: z.number(),
  totalMinutes: z.number(),
  clock: z.string(),
  message: z.string(),
  tone: z.enum(["info", "warning", "critical", "success"]),
});

export const persistedSchema = z.object({
  version: z.literal(1),
  settings: settingsSchema,
  scenarios: z.array(scenarioSchema).max(40),
  variables: variablesSchema,
  tick: z.number().int().min(0).max(20000),
  incidents: z.array(incidentSchema).max(80),
  history: z.array(snapshotSchema).max(120),
  activity: z.array(activitySchema).max(40),
  activeScenarioId: z.string().nullable(),
  status: z.enum(["idle", "running", "paused"]),
  speed: z.union([z.literal(1), z.literal(2), z.literal(5)]),
});

export const analystRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  variables: variablesSchema,
  tick: z.number().int().min(0).max(20000),
  incidents: z.array(incidentSchema).max(80),
  scenarioName: z.string().max(80).nullable().optional(),
});

export const scenarioDraftSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  description: z.string().trim().max(400),
  variables: variablesSchema,
});

export function variableKeys(): typeof VARIABLE_KEYS {
  return VARIABLE_KEYS;
}
