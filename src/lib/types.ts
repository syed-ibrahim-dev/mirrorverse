export const DISTRICT_IDS = [
  "downtown",
  "residential",
  "industrial",
  "techPark",
  "green",
] as const;

export type DistrictId = (typeof DISTRICT_IDS)[number];

export const VARIABLE_KEYS = [
  "trafficDensity",
  "rainIntensity",
  "energyDemand",
  "populationDensity",
  "infrastructureCapacity",
  "emergencyActivity",
] as const;

export type VariableKey = (typeof VARIABLE_KEYS)[number];

export type SimulationVariables = Record<VariableKey, number>;

export const INCIDENT_TYPES = [
  "traffic_congestion",
  "road_blockage",
  "heavy_rainfall",
  "energy_overload",
  "infrastructure_failure",
  "emergency_response",
] as const;

export type IncidentType = (typeof INCIDENT_TYPES)[number];

export type IncidentSeverity = "low" | "medium" | "high" | "critical";

export type IncidentStatus = "open" | "acknowledged" | "resolved";

export type SimulationStatus = "idle" | "running" | "paused";

export type SimSpeed = 1 | 2 | 5;

export type CameraView = "overview" | "downtown" | "aerial";

export type HealthTone = "good" | "watch" | "bad";

export type SystemStatus = "nominal" | "strained" | "critical";

export interface DistrictProfile {
  id: DistrictId;
  name: string;
  short: string;
  description: string;
  traffic: number;
  energy: number;
  environment: number;
  emergency: number;
  infrastructure: number;
  population: number;
  basePopulation: number;
  healthWeight: number;
}

export interface DistrictSnapshot {
  id: DistrictId;
  name: string;
  health: number;
  trafficPressure: number;
  energyLoad: number;
  environmentalRisk: number;
  emergencyPressure: number;
  infrastructure: number;
  population: number;
  populationCount: number;
}

export interface EnvironmentSnapshot {
  precipitation: number;
  emissionsIndex: number;
  floodRisk: number;
  airQuality: number;
  gridStress: number;
}

export interface InfrastructureSystem {
  id: string;
  name: string;
  load: number;
  status: SystemStatus;
  detail: string;
}

export interface CitySnapshot {
  tick: number;
  totalMinutes: number;
  clock: string;
  timeLabel: string;
  trafficPressure: number;
  trafficFlow: number;
  energyLoad: number;
  environmentalRisk: number;
  emergencyPressure: number;
  cityHealth: number;
  districts: DistrictSnapshot[];
  environment: EnvironmentSnapshot;
  infrastructure: InfrastructureSystem[];
}

export interface Incident {
  id: string;
  districtId: DistrictId;
  districtName: string;
  type: IncidentType;
  severity: IncidentSeverity;
  title: string;
  description: string;
  tick: number;
  totalMinutes: number;
  clock: string;
  status: IncidentStatus;
  acknowledgedTick: number | null;
  resolvedTick: number | null;
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  variables: SimulationVariables;
  presetId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  tick: number;
  totalMinutes: number;
  clock: string;
  message: string;
  tone: "info" | "warning" | "critical" | "success";
}

export interface Settings {
  defaultSpeed: SimSpeed;
  defaultView: CameraView;
  showTraffic: boolean;
  showWeather: boolean;
  showLabels: boolean;
  showIncidents: boolean;
  showVehicles: boolean;
  reducedMotion: boolean;
  showEnvironment: boolean;
  showActivity: boolean;
  compactDashboard: boolean;
}

export interface Selection {
  id: string;
  kind: "building" | "district" | "park" | "hospital" | "fireStation" | "emergency";
  districtId: DistrictId;
}

export interface PersistedSession {
  version: 1;
  settings: Settings;
  scenarios: Scenario[];
  variables: SimulationVariables;
  tick: number;
  incidents: Incident[];
  history: CitySnapshot[];
  activity: ActivityEvent[];
  activeScenarioId: string | null;
  status: SimulationStatus;
  speed: SimSpeed;
}
