
export type DistrictStatus = "normal" | "warning" | "critical";

export type District = {
  id: string;
  name: string;
  population: number;
  vehicles: number;
  energy: number;
  health: number;
  congestion: number;
  status: DistrictStatus;
  position: [number, number, number];
};

export type SimulationStatus = "running" | "paused" | "stopped";

export type CityMetrics = {
  health: number;
  activeVehicles: number;
  energyLoad: number;
  activeIncidents: number;
  congestion: number;
};

export type CityOverlay = "traffic" | "energy" | "weather" | "incidents";

export type OverlayState = Record<CityOverlay, boolean>;

export type ScenarioType =
  | "traffic-surge"
  | "heavy-rainfall"
  | "heatwave"
  | "power-outage"
  | "emergency-response";

export type ScenarioTarget = "all" | string;

export type ScenarioParameters = {
  intensity: number;
  districtId: ScenarioTarget;
};

export type ScenarioSnapshot = {
  health: number;
  activeVehicles: number;
  energyLoad: number;
  activeIncidents: number;
  congestion: number;
};

export type CityScenario = {
  id: string;
  name: string;
  type: ScenarioType;
  districtId: ScenarioTarget;
  intensity: number;
  createdAt: string;
  summary: string;
  recommendations: string[];
  before: ScenarioSnapshot;
  after: ScenarioSnapshot;
};

export type ScenarioDefinition = {
  type: ScenarioType;
  name: string;
  description: string;
  icon: string;
  defaultIntensity: number;
};

export type ScenarioResult = {
  districts: District[];
  metrics: CityMetrics;
  scenario: CityScenario;
};

/* -------------------------------------------------------------------------- */
/* Historical Data Types                                                      */
/* -------------------------------------------------------------------------- */

export type HistorySnapshotSource =
  | "simulation"
  | "scenario"
  | "incident"
  | "baseline";

export type DistrictHistorySnapshot = {
  id: string;
  name: string;
  health: number;
  congestion: number;
  energy: number;
  vehicles: number;
  status: DistrictStatus;
};

export type CityHistorySnapshot = {
  id: string;
  timestamp: string;
  simulationTime: number;
  source: HistorySnapshotSource;
  metrics: CityMetrics;
  districts: DistrictHistorySnapshot[];
};

/* -------------------------------------------------------------------------- */
/* Decision Intelligence Types                                                */
/* -------------------------------------------------------------------------- */

/**
 * City metric that an intervention can potentially influence.
 */
export type DecisionMetricKey = keyof CityMetrics;

/**
 * Implementation effort required for an intervention.
 */
export type DecisionImplementationEffort =
  | "Low"
  | "Medium"
  | "High";

/**
 * Operational risk associated with implementing an intervention.
 */
export type DecisionOperationalRisk =
  | "Low"
  | "Moderate"
  | "High";

/**
 * Classification of a proposed intervention.
 */
export type DecisionInterventionCategory =
  | "Traffic Management"
  | "Energy Management"
  | "Public Health"
  | "Emergency Response"
  | "Infrastructure"
  | "Resource Management"
  | "Multi-System";

/**
 * Direction of the projected metric change.
 *
 * An increase or decrease is not automatically considered beneficial.
 * Its operational meaning depends on the metric being evaluated.
 */
export type DecisionChangeDirection =
  | "increase"
  | "decrease"
  | "unchanged";

/**
 * Projected change to one city metric under a proposed intervention.
 */
export type DecisionMetricProjection = {
  metric: DecisionMetricKey;
  label: string;
  currentValue: number;
  projectedValue: number;
  estimatedChange: number;
  direction: DecisionChangeDirection;
  unit: string;
  explanation: string;
  isFavorable: boolean;
};

/**
 * A possible intervention that can be compared against other options.
 *
 * Projected metrics are hypothetical estimates. They do not directly
 * modify the actual city simulation.
 */
export type DecisionAlternative = {
  id: string;
  title: string;
  description: string;
  category: DecisionInterventionCategory;

  implementationEffort: DecisionImplementationEffort;
  operationalRisk: DecisionOperationalRisk;
  estimatedTimeframe: string;

  projectedMetrics: CityMetrics;
  metricProjections: DecisionMetricProjection[];

  /**
   * Overall comparative score from 0 to 100.
   */
  decisionScore: number;

  /**
   * Explanation of the alternative's comparative ranking.
   */
  rationale: string;

  /**
   * Potential benefits and trade-offs.
   */
  advantages: string[];
  tradeoffs: string[];

  /**
   * Assumptions used to generate the projection.
   */
  assumptions: string[];
};

/**
 * Overall output from the Decision Intelligence Engine.
 */
export type DecisionIntelligence = {
  analyzedAt: string;
  summary: string;

  baselineMetrics: CityMetrics;

  alternatives: DecisionAlternative[];

  /**
   * ID of the highest-ranked alternative.
   * Null when no valid alternative can be generated.
   */
  recommendedAlternativeId: string | null;

  /**
   * Explanation of why the leading alternative ranks highest.
   */
  recommendationReason: string;

  /**
   * Indicates that projections are illustrative rather than
   * verified real-world or executed simulation outcomes.
   */
  isSimulationOnly: true;
};
