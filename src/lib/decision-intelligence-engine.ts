
import type {
  CityMetrics,
  DecisionAlternative,
  DecisionChangeDirection,
  DecisionImplementationEffort,
  DecisionIntelligence,
  DecisionInterventionCategory,
  DecisionMetricKey,
  DecisionMetricProjection,
  DecisionOperationalRisk,
  District,
} from "@/types/city";

type InterventionDefinition = {
  id: string;
  title: string;
  description: string;
  category: DecisionInterventionCategory;
  implementationEffort: DecisionImplementationEffort;
  operationalRisk: DecisionOperationalRisk;
  estimatedTimeframe: string;
  changes: Partial<Record<DecisionMetricKey, number>>;
  rationale: string;
  advantages: string[];
  tradeoffs: string[];
  assumptions: string[];
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const round = (value: number, decimals = 1) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

const getMetricLabel = (metric: DecisionMetricKey): string => {
  const labels: Record<DecisionMetricKey, string> = {
    health: "City Health",
    activeVehicles: "Active Vehicles",
    energyLoad: "Energy Load",
    activeIncidents: "Active Incidents",
    congestion: "Traffic Congestion",
  };

  return labels[metric];
};

const getMetricUnit = (metric: DecisionMetricKey): string => {
  switch (metric) {
    case "health":
    case "congestion":
      return "points";
    case "activeVehicles":
      return "vehicles";
    case "activeIncidents":
      return "incidents";
    case "energyLoad":
      return "load units";
    default:
      return "units";
  }
};

const getMetricDirection = (
  metric: DecisionMetricKey,
  currentValue: number,
  projectedValue: number
): DecisionChangeDirection => {
  if (Math.abs(projectedValue - currentValue) < 0.05) {
    return "unchanged";
  }

  return projectedValue > currentValue ? "increase" : "decrease";
};

const isImprovement = (
  metric: DecisionMetricKey,
  change: number
): boolean => {
  switch (metric) {
    case "health":
      return change > 0;
    case "congestion":
    case "activeIncidents":
    case "energyLoad":
      return change < 0;
    case "activeVehicles":
      return false;
    default:
      return false;
  }
};

const projectMetric = (
  metric: DecisionMetricKey,
  currentValue: number,
  estimatedChange: number
): DecisionMetricProjection => {
  let projectedValue = currentValue + estimatedChange;

  if (metric === "health" || metric === "congestion") {
    projectedValue = clamp(projectedValue, 0, 100);
  } else {
    projectedValue = Math.max(0, projectedValue);
  }

  projectedValue = round(projectedValue);

  const actualChange = round(projectedValue - currentValue);

  const explanations: Record<DecisionMetricKey, string> = {
    health:
      "Estimates the potential change in overall city health from the proposed intervention.",
    activeVehicles:
      "Estimates the potential change in the number of active vehicles.",
    energyLoad:
      "Estimates the potential change in city-wide energy demand.",
    activeIncidents:
      "Estimates the potential change in the active incident count, assuming successful response.",
    congestion:
      "Estimates the potential change in city-wide traffic congestion.",
  };

  return {
    metric,
    label: getMetricLabel(metric),
    currentValue: round(currentValue),
    projectedValue,
    estimatedChange: actualChange,
    direction: getMetricDirection(
      metric,
      currentValue,
      projectedValue
    ),
    unit: getMetricUnit(metric),
    explanation: explanations[metric],
    isFavorable: isImprovement(metric, actualChange),
  };
};

const projectCityMetrics = (
  metrics: CityMetrics,
  changes: Partial<Record<DecisionMetricKey, number>>
): {
  projectedMetrics: CityMetrics;
  metricProjections: DecisionMetricProjection[];
} => {
  const metricKeys: DecisionMetricKey[] = [
    "health",
    "activeVehicles",
    "energyLoad",
    "activeIncidents",
    "congestion",
  ];

  const projectedMetrics: CityMetrics = { ...metrics };

  const metricProjections = metricKeys
    .filter((metric) => changes[metric] !== undefined)
    .map((metric) => {
      const projection = projectMetric(
        metric,
        metrics[metric],
        changes[metric] ?? 0
      );

      projectedMetrics[metric] = projection.projectedValue;

      return projection;
    });

  return {
    projectedMetrics,
    metricProjections,
  };
};

const getEffortPenalty = (
  effort: DecisionImplementationEffort
): number => {
  switch (effort) {
    case "Low":
      return 3;
    case "Medium":
      return 8;
    case "High":
      return 14;
  }
};

const getRiskPenalty = (
  risk: DecisionOperationalRisk
): number => {
  switch (risk) {
    case "Low":
      return 2;
    case "Moderate":
      return 7;
    case "High":
      return 13;
  }
};

const calculateBenefitScore = (
  projections: DecisionMetricProjection[]
): number => {
  if (projections.length === 0) return 0;

  const weights: Record<DecisionMetricKey, number> = {
    health: 1.4,
    congestion: 1.2,
    activeIncidents: 1.1,
    energyLoad: 1,
    activeVehicles: 0,
  };

  let totalWeightedBenefit = 0;
  let totalWeight = 0;

  for (const projection of projections) {
    const weight = weights[projection.metric];

    if (weight === 0) continue;

    const current = Math.max(
      Math.abs(projection.currentValue),
      1
    );

    const relativeChange =
      Math.abs(projection.estimatedChange) / current;

    const benefit = projection.isFavorable
      ? clamp(relativeChange * 100, 0, 20)
      : -clamp(relativeChange * 100, 0, 20);

    totalWeightedBenefit += benefit * weight;
    totalWeight += weight;
  }

  if (totalWeight === 0) return 0;

  return totalWeightedBenefit / totalWeight;
};

const calculateDecisionScore = (
  projections: DecisionMetricProjection[],
  effort: DecisionImplementationEffort,
  risk: DecisionOperationalRisk
): number => {
  const benefitScore = calculateBenefitScore(projections);

  const score =
    65 +
    benefitScore * 1.5 -
    getEffortPenalty(effort) -
    getRiskPenalty(risk);

  return Math.round(clamp(score, 0, 100));
};

const createAlternative = (
  metrics: CityMetrics,
  definition: InterventionDefinition
): DecisionAlternative => {
  const { projectedMetrics, metricProjections } =
    projectCityMetrics(metrics, definition.changes);

  const decisionScore = calculateDecisionScore(
    metricProjections,
    definition.implementationEffort,
    definition.operationalRisk
  );

  return {
    id: definition.id,
    title: definition.title,
    description: definition.description,
    category: definition.category,
    implementationEffort: definition.implementationEffort,
    operationalRisk: definition.operationalRisk,
    estimatedTimeframe: definition.estimatedTimeframe,
    projectedMetrics,
    metricProjections,
    decisionScore,
    rationale: definition.rationale,
    advantages: definition.advantages,
    tradeoffs: definition.tradeoffs,
    assumptions: definition.assumptions,
  };
};

const getInterventionDefinitions = (
  metrics: CityMetrics,
  districts: District[]
): InterventionDefinition[] => {
  const congestionPressure = clamp(
    (metrics.congestion - 35) / 65,
    0,
    1
  );

  const energyPressure = clamp(
    (metrics.energyLoad - 45) / 55,
    0,
    1
  );

  const incidentPressure = clamp(
    metrics.activeIncidents / 8,
    0,
    1
  );

  const healthPressure = clamp(
    (75 - metrics.health) / 75,
    0,
    1
  );

  const criticalDistricts = districts.filter(
    (district) => district.status === "critical"
  ).length;

  const warningDistricts = districts.filter(
    (district) => district.status === "warning"
  ).length;

  const trafficReduction = round(
    2 + congestionPressure * 5
  );

  const energyReduction = round(
    1.5 + energyPressure * 4
  );

  const healthRecovery = round(
    1.5 + healthPressure * 3
  );

  const incidentReduction = Math.min(
    metrics.activeIncidents,
    Math.max(1, Math.round(incidentPressure * 2))
  );

  const integratedTrafficReduction = round(
    trafficReduction * 0.65
  );

  const integratedEnergyReduction = round(
    energyReduction * 0.65
  );

  const integratedHealthRecovery = round(
    healthRecovery * 0.8
  );

  const integratedIncidentReduction = Math.min(
    metrics.activeIncidents,
    incidentReduction
  );

  // District status is retained as an input to this analysis.
  // Intervention projections are currently calculated from city metrics.

  void criticalDistricts;
  void warningDistricts;

  return [
    {
      id: "adaptive-traffic-management",
      title: "Adaptive Traffic Management",
      description:
        "Coordinate traffic signals, route distribution and congestion management to improve movement across the city.",
      category: "Traffic Management",
      implementationEffort: "Medium",
      operationalRisk: "Moderate",
      estimatedTimeframe: "1–3 simulation cycles",
      changes: {
        congestion: -trafficReduction,
      },
      rationale:
        "Targets transport pressure through coordinated traffic management. Its estimated benefit increases with the current congestion level.",
      advantages: [
        "Directly addresses traffic congestion",
        "Can improve movement across affected districts",
        "Does not require changes to city-wide infrastructure",
      ],
      tradeoffs: [
        "Requires coordination across traffic systems",
        "Benefits may vary between districts",
      ],
      assumptions: [
        "Traffic signals and routing controls are available",
        "Traffic demand remains reasonably stable during implementation",
        "The estimated congestion reduction is illustrative",
      ],
    },
    {
      id: "energy-load-balancing",
      title: "Energy Load Balancing",
      description:
        "Redistribute energy demand and prioritize high-pressure areas to reduce overall load stress.",
      category: "Energy Management",
      implementationEffort: "Medium",
      operationalRisk: "Low",
      estimatedTimeframe: "1–2 simulation cycles",
      changes: {
        energyLoad: -energyReduction,
      },
      rationale:
        "Focuses on reducing energy demand pressure. The estimated benefit is scaled according to the current energy load.",
      advantages: [
        "Addresses energy-system pressure",
        "Supports more balanced resource distribution",
        "Can reduce the risk of localized overload",
      ],
      tradeoffs: [
        "Requires accurate demand information",
        "Redistribution may shift pressure between districts",
      ],
      assumptions: [
        "Energy distribution can be adjusted",
        "Demand patterns allow some degree of load balancing",
        "The estimate does not represent a verified engineering forecast",
      ],
    },
    {
      id: "coordinated-incident-response",
      title: "Coordinated Incident Response",
      description:
        "Prioritize incident dispatch, coordinate response resources and improve handling of active incidents.",
      category: "Emergency Response",
      implementationEffort: "Low",
      operationalRisk: "Moderate",
      estimatedTimeframe: "1 simulation cycle",
      changes: {
        activeIncidents: -incidentReduction,
      },
      rationale:
        "Prioritizes active incident handling. The projected reduction assumes that the response operation successfully resolves some prioritized incidents.",
      advantages: [
        "Focuses resources on active incidents",
        "Supports coordinated emergency response",
        "Can reduce operational pressure when responses succeed",
      ],
      tradeoffs: [
        "Depends on available response resources",
        "New incidents may offset successful resolutions",
      ],
      assumptions: [
        "Response teams are available",
        "Prioritized incidents can be resolved",
        "This projection does not automatically resolve real incidents",
      ],
    },
    {
      id: "integrated-city-resilience",
      title: "Integrated City Resilience Plan",
      description:
        "Apply a coordinated intervention across traffic, energy, public health and incident response.",
      category: "Multi-System",
      implementationEffort: "High",
      operationalRisk: "High",
      estimatedTimeframe: "2–5 simulation cycles",
      changes: {
        congestion: -integratedTrafficReduction,
        energyLoad: -integratedEnergyReduction,
        health: integratedHealthRecovery,
        activeIncidents: -integratedIncidentReduction,
      },
      rationale:
        "Balances multiple operational priorities. This option is most relevant when several city systems show simultaneous pressure.",
      advantages: [
        "Addresses multiple city systems together",
        "Provides a broader resilience strategy",
        "Can balance competing operational priorities",
      ],
      tradeoffs: [
        "Requires more coordination and resources",
        "Has higher implementation complexity",
        "Individual improvements may be smaller than targeted interventions",
      ],
      assumptions: [
        "Multiple city departments can coordinate their actions",
        "Resources can be allocated across different systems",
        "All projected changes are illustrative and not guaranteed",
      ],
    },
  ];
};

const getRecommendationReason = (
  alternative: DecisionAlternative
): string => {
  const favorableMetrics = alternative.metricProjections
    .filter((projection) => projection.isFavorable)
    .map((projection) => projection.label.toLowerCase());

  if (favorableMetrics.length === 0) {
    return `${alternative.title} has the strongest overall decision score after accounting for its projected benefits, implementation effort and operational risk.`;
  }

  return `${alternative.title} has the strongest overall decision score. Its projected improvements target ${favorableMetrics.join(
    ", "
  )}, while the scoring model also accounts for implementation effort and operational risk.`;
};

const createSummary = (
  alternatives: DecisionAlternative[],
  recommended: DecisionAlternative | undefined
): string => {
  if (!recommended) {
    return "There are not enough alternatives available to generate a decision comparison.";
  }

  const alternativeCount = alternatives.length;

  return `The decision engine compared ${alternativeCount} intervention strategies using projected city-metric changes, implementation effort and operational risk. ${recommended.title} received the highest illustrative decision score of ${recommended.decisionScore}/100.`;
};

/**
 * Generates non-destructive intervention comparisons.
 *
 * This function does not modify city metrics, districts, simulation state,
 * incidents, historical snapshots or the Zustand store.
 *
 * Scores and projections are rule-based estimates, not validated
 * real-world forecasts or machine-learning predictions.
 */
export const analyzeDecisionIntelligence = (
  metrics: CityMetrics,
  districts: District[]
): DecisionIntelligence => {
  const definitions = getInterventionDefinitions(
    metrics,
    districts
  );

  const alternatives = definitions
    .map((definition) =>
      createAlternative(metrics, definition)
    )
    .sort(
      (a, b) => b.decisionScore - a.decisionScore
    );

  const recommended = alternatives[0];

  return {
    analyzedAt: new Date().toISOString(),
    summary: createSummary(alternatives, recommended),
    baselineMetrics: { ...metrics },
    alternatives,
    recommendedAlternativeId: recommended?.id ?? null,
    recommendationReason: recommended
      ? getRecommendationReason(recommended)
      : "No recommendation could be generated.",
    isSimulationOnly: true,
  };
};
