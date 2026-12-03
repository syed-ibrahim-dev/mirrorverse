
import type {
  CityMetrics,
  CityScenario,
  CityHistorySnapshot,
  District,
} from "@/types/city";

export type IntelligencePriority =
  | "Critical"
  | "High"
  | "Medium"
  | "Low";

export type PredictionConfidence =
  | "High"
  | "Moderate"
  | "Low";

export type IntelligenceAlert = {
  id: string;
  title: string;
  description: string;
  priority: IntelligencePriority;
  category: string;
  districtName?: string;
  metric?: string;
  value?: string;
};

export type DistrictRisk = {
  id: string;
  name: string;
  score: number;
  level: IntelligencePriority;
  health: number;
  congestion: number;
  energy: number;
  status: string;
  primaryRisk: string;
  explanation: string;
};

export type RecommendationImpact = {
  metric: string;
  currentValue: number;
  estimatedChange: number;
  projectedValue: number;
  unit: string;
  direction: "increase" | "decrease";
  explanation: string;
};

export type OperationalRecommendation = {
  id: string;
  title: string;
  description: string;
  priority: IntelligencePriority;
  category: string;
  action: string;
  expectedImpacts: RecommendationImpact[];
  impactSummary: string;
};

export type IntelligenceInsight = {
  id: string;
  title: string;
  description: string;
  category: string;
};

export type PredictiveRisk = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: IntelligencePriority;
  confidence: PredictionConfidence;
  timeframe: string;
  metric: string;
  currentValue: string;
  trigger: string;
  districtName?: string;
};

export type IntelligentRiskAssessment = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: IntelligencePriority;
  confidence: PredictionConfidence;
  score: number;
  timeframe: string;
  signals: string[];
  districtName?: string;
};

export type CityIntelligence = {
  score: number;
  status: IntelligencePriority;
  summary: string;
  alerts: IntelligenceAlert[];
  districtRisks: DistrictRisk[];
  risks: IntelligentRiskAssessment[];
  recommendations: OperationalRecommendation[];
  insights: IntelligenceInsight[];
  predictions: PredictiveRisk[];
  scenarioExplanation: string | null;
  analyzedAt: string;
};

type TrendMetricKey =
  | "health"
  | "congestion"
  | "energyLoad"
  | "activeIncidents";

type TrendAnalysis = {
  metric: TrendMetricKey;
  currentValue: number;
  projectedValue: number;
  change: number;
  slopePerHour: number;
  sampleCount: number;
  confidence: PredictionConfidence;
  intervalHours: number;
  rSquared: number;
};

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(value);
}

function getPriority(score: number): IntelligencePriority {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 35) return "Medium";
  return "Low";
}

function getDistrictRisk(district: District): DistrictRisk {
  const healthRisk = (100 - district.health) * 0.4;
  const congestionRisk = district.congestion * 0.35;
  const energyRisk = Math.min(district.energy * 2, 100) * 0.15;

  const statusRisk =
    district.status === "critical"
      ? 20
      : district.status === "warning"
        ? 10
        : 0;

  const score = round(
    clamp(healthRisk + congestionRisk + energyRisk + statusRisk)
  );

  let primaryRisk = "General district monitoring";
  let explanation =
    "District indicators are within the current simulated operating range.";

  if (district.health < 65) {
    primaryRisk = "Low district health";
    explanation =
      "The district health score is below the preferred operating threshold.";
  } else if (district.congestion >= 65) {
    primaryRisk = "High traffic congestion";
    explanation =
      "Road congestion is elevated and may affect mobility across the district.";
  } else if (district.energy >= 35) {
    primaryRisk = "Elevated energy demand";
    explanation =
      "Energy demand is high relative to the other district indicators.";
  } else if (district.status === "warning") {
    primaryRisk = "District warning status";
    explanation =
      "The simulation engine has marked this district for additional monitoring.";
  } else if (district.status === "critical") {
    primaryRisk = "Critical district status";
    explanation =
      "The simulation engine has identified this district as requiring priority attention.";
  }

  return {
    id: district.id,
    name: district.name,
    score,
    level: getPriority(score),
    health: district.health,
    congestion: district.congestion,
    energy: district.energy,
    status: district.status,
    primaryRisk,
    explanation,
  };
}

function createAlerts(
  districts: District[],
  metrics: CityMetrics
): IntelligenceAlert[] {
  const alerts: IntelligenceAlert[] = [];

  if (metrics.health < 60) {
    alerts.push({
      id: "city-health-critical",
      title: "Critical city health level",
      description:
        "Overall city health has fallen below the critical operating threshold.",
      priority: "Critical",
      category: "City health",
      metric: "City health",
      value: `${metrics.health}%`,
    });
  } else if (metrics.health < 75) {
    alerts.push({
      id: "city-health-low",
      title: "City health requires attention",
      description:
        "Overall city health is below the preferred operating range.",
      priority: "High",
      category: "City health",
      metric: "City health",
      value: `${metrics.health}%`,
    });
  }

  if (metrics.congestion >= 75) {
    alerts.push({
      id: "city-congestion-critical",
      title: "Severe city-wide congestion",
      description:
        "Traffic congestion is at a critical level. Mobility operations require priority review.",
      priority: "Critical",
      category: "Mobility",
      metric: "Congestion",
      value: `${metrics.congestion}%`,
    });
  } else if (metrics.congestion >= 55) {
    alerts.push({
      id: "city-congestion-high",
      title: "Elevated traffic pressure",
      description:
        "City-wide congestion has exceeded the normal monitoring threshold.",
      priority: "High",
      category: "Mobility",
      metric: "Congestion",
      value: `${metrics.congestion}%`,
    });
  } else if (metrics.congestion >= 40) {
    alerts.push({
      id: "city-congestion-medium",
      title: "Moderate traffic pressure",
      description:
        "Traffic conditions should be monitored for further deterioration.",
      priority: "Medium",
      category: "Mobility",
      metric: "Congestion",
      value: `${metrics.congestion}%`,
    });
  }

  if (metrics.energyLoad >= 90) {
    alerts.push({
      id: "energy-critical",
      title: "Critical energy demand",
      description:
        "Energy demand is approaching the upper operating range in this simulation.",
      priority: "Critical",
      category: "Energy",
      metric: "Energy load",
      value: `${metrics.energyLoad} MW`,
    });
  } else if (metrics.energyLoad >= 80) {
    alerts.push({
      id: "energy-high",
      title: "High energy demand",
      description:
        "The simulated city energy load is elevated and should be monitored.",
      priority: "High",
      category: "Energy",
      metric: "Energy load",
      value: `${metrics.energyLoad} MW`,
    });
  }

  if (metrics.activeIncidents >= 6) {
    alerts.push({
      id: "incident-critical",
      title: "High incident volume",
      description:
        "The number of active simulated incidents has reached a critical threshold.",
      priority: "Critical",
      category: "Incident management",
      metric: "Active incidents",
      value: String(metrics.activeIncidents),
    });
  } else if (metrics.activeIncidents >= 4) {
    alerts.push({
      id: "incident-high",
      title: "Incident volume elevated",
      description:
        "Multiple active events require operational monitoring.",
      priority: "High",
      category: "Incident management",
      metric: "Active incidents",
      value: String(metrics.activeIncidents),
    });
  } else if (metrics.activeIncidents >= 2) {
    alerts.push({
      id: "incident-medium",
      title: "Active incidents detected",
      description:
        "Continue monitoring the current operational events.",
      priority: "Medium",
      category: "Incident management",
      metric: "Active incidents",
      value: String(metrics.activeIncidents),
    });
  }

  districts.forEach((district) => {
    if (district.health < 60) {
      alerts.push({
        id: `district-health-${district.id}`,
        title: `Critical health in ${district.name}`,
        description:
          "District health has fallen below the critical threshold.",
        priority: "Critical",
        category: "District health",
        districtName: district.name,
        metric: "District health",
        value: `${district.health}%`,
      });
    } else if (district.health < 75) {
      alerts.push({
        id: `district-health-${district.id}`,
        title: `Low health in ${district.name}`,
        description:
          "District health is below the preferred operating range.",
        priority: "High",
        category: "District health",
        districtName: district.name,
        metric: "District health",
        value: `${district.health}%`,
      });
    }

    if (district.congestion >= 75) {
      alerts.push({
        id: `district-traffic-${district.id}`,
        title: `Severe congestion in ${district.name}`,
        description:
          "The district is experiencing severe simulated traffic pressure.",
        priority: "Critical",
        category: "Mobility",
        districtName: district.name,
        metric: "Congestion",
        value: `${district.congestion}%`,
      });
    } else if (district.congestion >= 60) {
      alerts.push({
        id: `district-traffic-${district.id}`,
        title: `Traffic pressure in ${district.name}`,
        description:
          "District congestion has exceeded the high-risk threshold.",
        priority: "High",
        category: "Mobility",
        districtName: district.name,
        metric: "Congestion",
        value: `${district.congestion}%`,
      });
    }

    if (district.status === "critical") {
      alerts.push({
        id: `district-status-${district.id}`,
        title: `${district.name} marked critical`,
        description:
          "The simulation engine has assigned critical status to this district.",
        priority: "Critical",
        category: "District status",
        districtName: district.name,
      });
    }
  });

  const priorityOrder: Record<IntelligencePriority, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  };

  return alerts.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );
}

/**
 * Performs transparent linear regression on historical city metrics.
 * These are statistical extrapolations, not machine-learning forecasts.
 */
function analyzeMetricTrend(
  snapshots: CityHistorySnapshot[],
  metric: TrendMetricKey
): TrendAnalysis | null {
  const observations = snapshots
    .filter((snapshot) => {
      const value = snapshot.metrics[metric];

      return (
        Number.isFinite(new Date(snapshot.timestamp).getTime()) &&
        Number.isFinite(value)
      );
    })
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() -
        new Date(b.timestamp).getTime()
    );

  const distinctObservations = observations.reduce<
    CityHistorySnapshot[]
  >((result, snapshot) => {
    const previous = result[result.length - 1];

    if (
      previous &&
      new Date(previous.timestamp).getTime() ===
        new Date(snapshot.timestamp).getTime()
    ) {
      result[result.length - 1] = snapshot;
    } else {
      result.push(snapshot);
    }

    return result;
  }, []);

  if (distinctObservations.length < 3) return null;

  const firstTimestamp = new Date(
    distinctObservations[0].timestamp
  ).getTime();

  const points = distinctObservations.map((snapshot) => ({
    x:
      (new Date(snapshot.timestamp).getTime() - firstTimestamp) /
      (1000 * 60 * 60),
    y: snapshot.metrics[metric],
  }));

  const intervals = points
    .slice(1)
    .map((point, index) => point.x - points[index].x)
    .filter((interval) => interval > 0);

  if (intervals.length < 2) return null;

  const sortedIntervals = [...intervals].sort((a, b) => a - b);
  const middle = Math.floor(sortedIntervals.length / 2);

  const medianInterval =
    sortedIntervals.length % 2 === 0
      ? (sortedIntervals[middle - 1] + sortedIntervals[middle]) / 2
      : sortedIntervals[middle];

  if (!Number.isFinite(medianInterval) || medianInterval <= 0) {
    return null;
  }

  const meanX =
    points.reduce((sum, point) => sum + point.x, 0) / points.length;

  const meanY =
    points.reduce((sum, point) => sum + point.y, 0) / points.length;

  let numerator = 0;
  let denominator = 0;

  points.forEach((point) => {
    numerator += (point.x - meanX) * (point.y - meanY);
    denominator += Math.pow(point.x - meanX, 2);
  });

  if (denominator === 0) return null;

  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;

  const projectedRaw =
    intercept + slope * (points[points.length - 1].x + medianInterval);

  const totalVariation = points.reduce(
    (sum, point) => sum + Math.pow(point.y - meanY, 2),
    0
  );

  const residualVariation = points.reduce((sum, point) => {
    const predicted = intercept + slope * point.x;
    return sum + Math.pow(point.y - predicted, 2);
  }, 0);

  const rSquared =
    totalVariation === 0
      ? residualVariation === 0
        ? 1
        : 0
      : clamp(1 - residualVariation / totalVariation, 0, 1);

  const max =
    metric === "energyLoad" || metric === "activeIncidents"
      ? Number.POSITIVE_INFINITY
      : 100;

  const currentValue = points[points.length - 1].y;
  const projectedValue = Math.max(0, Math.min(max, projectedRaw));
  const change = projectedValue - currentValue;

  let confidence: PredictionConfidence = "Low";

  if (points.length >= 6 && rSquared >= 0.7) {
    confidence = "High";
  } else if (points.length >= 4 && rSquared >= 0.4) {
    confidence = "Moderate";
  }

  return {
    metric,
    currentValue,
    projectedValue,
    change,
    slopePerHour: slope,
    sampleCount: points.length,
    confidence,
    intervalHours: medianInterval,
    rSquared,
  };
}

function formatForecastInterval(hours: number): string {
  const minutes = Math.max(1, Math.round(hours * 60));

  if (minutes < 60) return `Next ~${minutes} minutes`;

  if (minutes < 1440) {
    return `Next ~${Math.round((minutes / 60) * 10) / 10} hours`;
  }

  return `Next ~${Math.round((minutes / 1440) * 10) / 10} days`;
}

function createTrendPredictions(
  snapshots: CityHistorySnapshot[]
): PredictiveRisk[] {
  const predictions: PredictiveRisk[] = [];

  const trends = (
    [
      "health",
      "congestion",
      "energyLoad",
      "activeIncidents",
    ] as TrendMetricKey[]
  )
    .map((metric) => analyzeMetricTrend(snapshots, metric))
    .filter((trend): trend is TrendAnalysis => trend !== null);

  trends.forEach((trend) => {
    const timeframe = formatForecastInterval(trend.intervalHours);
    const projected = round(trend.projectedValue);
    const current = round(trend.currentValue);

    const sampleDescription =
      `The estimate uses ${trend.sampleCount} distinct historical observations and linear trend extrapolation.`;

    const confidenceDescription =
      `Trend fit: ${round(trend.rSquared * 100)}%.`;

    if (trend.metric === "health" && trend.change <= -2) {
      const crossesCritical = trend.projectedValue < 60;
      const crossesWarning = trend.projectedValue < 75;

      if (!crossesWarning) return;

      predictions.push({
        id: "prediction-trend-city-health",
        title: crossesCritical
          ? "Projected critical city health"
          : "Declining city health trend",
        description:
          `Historical observations indicate that city health is declining. The estimated next value is ${projected}%, compared with the current ${current}%. ${sampleDescription} ${confidenceDescription} This is a trend-based estimate, not a guaranteed outcome.`,
        category: "Predictive analytics",
        priority: crossesCritical ? "Critical" : "High",
        confidence: trend.confidence,
        timeframe,
        metric: "City health",
        currentValue: `${current}%`,
        trigger: `Projected health: ${projected}%`,
      });
    }

    if (
      trend.metric === "congestion" &&
      trend.change >= 3 &&
      trend.projectedValue >= 45
    ) {
      const critical = trend.projectedValue >= 75;

      predictions.push({
        id: "prediction-trend-congestion",
        title: critical
          ? "Projected severe traffic congestion"
          : "Increasing city congestion trend",
        description:
          `Historical observations show increasing traffic congestion. The estimated next value is ${projected}%, compared with the current ${current}%. ${sampleDescription} ${confidenceDescription} Traffic conditions may require intervention if this trend continues.`,
        category: "Predictive analytics",
        priority: critical
          ? "Critical"
          : trend.projectedValue >= 55
            ? "High"
            : "Medium",
        confidence: trend.confidence,
        timeframe,
        metric: "Congestion",
        currentValue: `${current}%`,
        trigger: `Projected congestion: ${projected}%`,
      });
    }

    if (
      trend.metric === "energyLoad" &&
      trend.change >= 3 &&
      trend.projectedValue >= 70
    ) {
      const critical = trend.projectedValue >= 90;

      predictions.push({
        id: "prediction-trend-energy",
        title: critical
          ? "Projected critical energy demand"
          : "Increasing energy demand trend",
        description:
          `Historical observations indicate increasing energy demand. The estimated next load is ${projected} MW, compared with the current ${current} MW. ${sampleDescription} ${confidenceDescription} Review capacity if the trend continues.`,
        category: "Predictive analytics",
        priority: critical
          ? "Critical"
          : trend.projectedValue >= 80
            ? "High"
            : "Medium",
        confidence: trend.confidence,
        timeframe,
        metric: "Energy load",
        currentValue: `${current} MW`,
        trigger: `Projected energy load: ${projected} MW`,
      });
    }

    if (
      trend.metric === "activeIncidents" &&
      trend.change >= 1 &&
      trend.projectedValue >= 3
    ) {
      const critical = trend.projectedValue >= 6;

      predictions.push({
        id: "prediction-trend-incidents",
        title: critical
          ? "Projected critical incident workload"
          : "Increasing incident workload trend",
        description:
          `Historical observations indicate an increasing number of active incidents. The estimated next count is ${projected}, compared with the current ${current}. ${sampleDescription} ${confidenceDescription} Review response capacity if this trend continues.`,
        category: "Predictive analytics",
        priority: critical
          ? "Critical"
          : trend.projectedValue >= 4
            ? "High"
            : "Medium",
        confidence: trend.confidence,
        timeframe,
        metric: "Active incidents",
        currentValue: String(current),
        trigger: `Projected active incidents: ${projected}`,
      });
    }
  });

  return predictions;
}

function createRiskAssessments(
  districts: District[],
  metrics: CityMetrics,
  districtRisks: DistrictRisk[]
): IntelligentRiskAssessment[] {
  const risks: IntelligentRiskAssessment[] = [];

  const addCityRisk = (
    id: string,
    title: string,
    description: string,
    category: string,
    score: number,
    signals: string[],
    critical = false
  ) => {
    const boundedScore = round(clamp(score));

    risks.push({
      id,
      title,
      description,
      category,
      priority: critical ? "Critical" : getPriority(boundedScore),
      confidence: critical
        ? "High"
        : signals.length >= 3
          ? "High"
          : signals.length >= 2
            ? "Moderate"
            : "Low",
      score: boundedScore,
      timeframe: critical
        ? "Immediate"
        : boundedScore >= 60
          ? "Next simulation cycle"
          : "Ongoing monitoring",
      signals,
    });
  };

  if (metrics.energyLoad >= 80) {
    const critical = metrics.energyLoad >= 90;

    addCityRisk(
      "risk-city-energy-capacity",
      critical
        ? "Critical city energy capacity pressure"
        : "Elevated city energy capacity pressure",
      critical
        ? "Simulated energy demand is approaching the upper operating limit. Review demand distribution and available capacity."
        : "City-wide energy demand is elevated. Monitor district consumption and review available capacity.",
      "Resource capacity",
      critical ? 90 : 65,
      [
        `City energy load: ${metrics.energyLoad} MW`,
        critical
          ? "Energy load has reached the critical threshold"
          : "Energy load has reached the high-demand threshold",
      ],
      critical
    );
  }

  if (metrics.health < 70) {
    const critical = metrics.health < 55;

    addCityRisk(
      "risk-city-service-resilience",
      critical
        ? "Critical city service resilience risk"
        : "City service resilience deterioration",
      "Overall city health indicates reduced simulated operating resilience. Review district-level conditions and prioritize recovery measures.",
      "Infrastructure resilience",
      critical ? 90 : 65,
      [
        `City health: ${metrics.health}%`,
        "Overall health is below the preferred operating range",
      ],
      critical
    );
  }

  if (metrics.congestion >= 65) {
    const critical = metrics.congestion >= 80;

    addCityRisk(
      "risk-city-transport-stress",
      critical
        ? "Critical transport network stress"
        : "Elevated transport network stress",
      "City-wide traffic pressure may affect mobility and transport operations. Review traffic distribution and high-pressure districts.",
      "Transport infrastructure",
      critical ? 90 : 65,
      [
        `City congestion: ${metrics.congestion}%`,
        "Congestion exceeds the elevated monitoring threshold",
      ],
      critical
    );
  }

  districts.forEach((district) => {
    const districtRisk = districtRisks.find(
      (item) => item.id === district.id
    );

    if (!districtRisk) return;

    const signals: string[] = [];
    let score = 0;

    if (district.health < 70) {
      score += district.health < 50 ? 35 : 25;
      signals.push(`Low district health: ${district.health}%`);
    }

    if (district.congestion >= 65) {
      score += district.congestion >= 80 ? 30 : 20;
      signals.push(`Elevated congestion: ${district.congestion}%`);
    }

    if (district.energy >= 35) {
      score += district.energy >= 45 ? 25 : 15;
      signals.push(`High district energy demand: ${district.energy}`);
    }

    if (district.status === "warning") {
      score += 15;
      signals.push("District has warning status");
    }

    if (district.status === "critical") {
      score += 30;
      signals.push("District has critical status");
    }

    // Independent resource-capacity detection.
    // This assessment is intentionally independent of compound-risk checks.
    if (district.energy >= 40) {
      const resourceScore = round(
        clamp(45 + (district.energy - 40) * 2)
      );

      risks.push({
        id: `risk-resource-${district.id}`,
        title: `Resource capacity pressure in ${district.name}`,
        description:
          `District energy demand is ${district.energy}. Review simulated resource allocation and local capacity before demand increases further.`,
        category: "Resource capacity",
        priority:
          district.energy >= 50
            ? "Critical"
            : district.energy >= 45
              ? "High"
              : "Medium",
        confidence:
          district.energy >= 45 ? "Moderate" : "Low",
        score: resourceScore,
        timeframe:
          district.energy >= 50
            ? "Immediate"
            : "Next simulation cycle",
        signals: [
          `District energy demand: ${district.energy}`,
          "District energy demand exceeds the elevated threshold",
        ],
        districtName: district.name,
      });
    }

    if (signals.length < 2 && district.status !== "critical") {
      return;
    }

    score = round(clamp(score));

    const critical =
      district.status === "critical" || score >= 80;

    const priority = critical ? "Critical" : getPriority(score);

    let category = "District infrastructure";

    if (
      district.energy >= 35 &&
      (district.health < 70 || district.status !== "normal")
    ) {
      category = "Infrastructure & resource capacity";
    } else if (district.congestion >= 65) {
      category = "Transport infrastructure";
    } else if (district.health < 70) {
      category = "Infrastructure resilience";
    }

    const title = critical
      ? `Critical compound risk in ${district.name}`
      : score >= 60
        ? `High operational stress in ${district.name}`
        : `Combined district pressure in ${district.name}`;

    const description =
      `${district.name} has multiple overlapping risk indicators. ` +
      `${signals.join("; ")}. ` +
      "These combined conditions may increase operational vulnerability and require coordinated review.";

    risks.push({
      id: `risk-compound-${district.id}`,
      title,
      description,
      category,
      priority,
      confidence:
        critical || signals.length >= 3 ? "High" : "Moderate",
      score,
      timeframe: critical ? "Immediate" : "Next simulation cycle",
      signals,
      districtName: district.name,
    });
  });

  if (metrics.activeIncidents >= 4) {
    const critical = metrics.activeIncidents >= 6;

    addCityRisk(
      "risk-response-capacity",
      critical
        ? "Critical incident response capacity pressure"
        : "Incident response workload pressure",
      "The active incident workload may place additional pressure on simulated response coordination. Review incident priorities and resource availability.",
      "Operational response",
      critical ? 90 : 65,
      [
        `Active incidents: ${metrics.activeIncidents}`,
        "Incident workload exceeds the preferred operating range",
      ],
      critical
    );
  }

  const priorityOrder: Record<IntelligencePriority, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  };

  const confidenceOrder: Record<PredictionConfidence, number> = {
    High: 0,
    Moderate: 1,
    Low: 2,
  };

  return risks.sort((a, b) => {
    const priorityDifference =
      priorityOrder[a.priority] - priorityOrder[b.priority];

    if (priorityDifference !== 0) return priorityDifference;

    return confidenceOrder[a.confidence] - confidenceOrder[b.confidence];
  });
}

function createPredictions(
  districts: District[],
  metrics: CityMetrics,
  districtRisks: DistrictRisk[],
  historicalSnapshots: CityHistorySnapshot[] = []
): PredictiveRisk[] {
  const predictions: PredictiveRisk[] = [];

  const addPrediction = (prediction: PredictiveRisk) => {
    predictions.push(prediction);
  };

  if (metrics.health < 60) {
    addPrediction({
      id: "prediction-city-health-critical",
      title: "Sustained city health risk",
      description:
        "City health is already below the critical threshold. Without corrective intervention, overall operating resilience may remain under pressure.",
      category: "City health",
      priority: "Critical",
      confidence: "High",
      timeframe: "Immediate",
      metric: "City health",
      currentValue: `${metrics.health}%`,
      trigger: "Health below 60%",
    });
  } else if (metrics.health < 82) {
    addPrediction({
      id: "prediction-city-health-watch",
      title: "City health deterioration risk",
      description:
        "City health is approaching the preferred operating boundary. Monitor district health indicators for further deterioration.",
      category: "City health",
      priority: metrics.health < 75 ? "High" : "Medium",
      confidence: "Moderate",
      timeframe: "Next simulation cycle",
      metric: "City health",
      currentValue: `${metrics.health}%`,
      trigger: "Health below 82%",
    });
  }

  if (metrics.congestion >= 75) {
    addPrediction({
      id: "prediction-congestion-critical",
      title: "Sustained mobility pressure",
      description:
        "City-wide congestion has reached a critical operating level. Mobility disruption may continue without traffic management intervention.",
      category: "Mobility",
      priority: "Critical",
      confidence: "High",
      timeframe: "Immediate",
      metric: "Congestion",
      currentValue: `${metrics.congestion}%`,
      trigger: "Congestion at or above 75%",
    });
  } else if (metrics.congestion >= 45) {
    addPrediction({
      id: "prediction-congestion-watch",
      title: "Rising congestion exposure",
      description:
        "Traffic pressure is approaching the high-risk threshold. Review mobility conditions before congestion becomes more severe.",
      category: "Mobility",
      priority: metrics.congestion >= 55 ? "High" : "Medium",
      confidence: "Moderate",
      timeframe: "Next simulation cycle",
      metric: "Congestion",
      currentValue: `${metrics.congestion}%`,
      trigger: "Congestion at or above 45%",
    });
  }

  if (metrics.energyLoad >= 90) {
    addPrediction({
      id: "prediction-energy-critical",
      title: "Critical energy capacity exposure",
      description:
        "Energy demand is close to the upper operating limit. Capacity pressure may affect service reliability if demand remains elevated.",
      category: "Energy",
      priority: "Critical",
      confidence: "High",
      timeframe: "Immediate",
      metric: "Energy load",
      currentValue: `${metrics.energyLoad} MW`,
      trigger: "Energy load at or above 90 MW",
    });
  } else if (metrics.energyLoad >= 70) {
    addPrediction({
      id: "prediction-energy-watch",
      title: "Increasing energy demand exposure",
      description:
        "Energy demand is approaching the high-load threshold. Review district consumption and available capacity.",
      category: "Energy",
      priority: metrics.energyLoad >= 80 ? "High" : "Medium",
      confidence: "Moderate",
      timeframe: "Next simulation cycle",
      metric: "Energy load",
      currentValue: `${metrics.energyLoad} MW`,
      trigger: "Energy load at or above 70 MW",
    });
  }

  if (metrics.activeIncidents >= 6) {
    addPrediction({
      id: "prediction-incidents-critical",
      title: "Incident response capacity pressure",
      description:
        "The number of active incidents is already high. Additional events could place further pressure on response coordination.",
      category: "Incident management",
      priority: "Critical",
      confidence: "High",
      timeframe: "Immediate",
      metric: "Active incidents",
      currentValue: String(metrics.activeIncidents),
      trigger: "Six or more active incidents",
    });
  } else if (metrics.activeIncidents >= 3) {
    addPrediction({
      id: "prediction-incidents-watch",
      title: "Increasing incident workload",
      description:
        "Multiple active incidents are creating additional operational workload. Review response priorities and resource availability.",
      category: "Incident management",
      priority: metrics.activeIncidents >= 4 ? "High" : "Medium",
      confidence: "Moderate",
      timeframe: "Next simulation cycle",
      metric: "Active incidents",
      currentValue: String(metrics.activeIncidents),
      trigger: "Three or more active incidents",
    });
  }

  districts.forEach((district) => {
    const risk = districtRisks.find((item) => item.id === district.id);
    if (!risk) return;

    const criticalStatus = district.status === "critical";
    const healthPressure = district.health < 75;
    const congestionPressure = district.congestion >= 55;
    const energyPressure = district.energy >= 30;

    const pressureCount = [
      healthPressure,
      congestionPressure,
      energyPressure,
      criticalStatus,
    ].filter(Boolean).length;

    if (risk.score < 30 && pressureCount === 0) return;

    let title = "District risk exposure detected";
    let description =
      "District indicators show conditions that require additional monitoring.";
    let metric = "District risk score";
    let currentValue = `${risk.score}/100`;
    let trigger = "Elevated combined district risk";
    let priority: IntelligencePriority = "Medium";

    if (criticalStatus || risk.score >= 80) {
      title = `Critical risk exposure in ${district.name}`;
      description =
        `${risk.primaryRisk}. The district requires immediate operational attention to reduce the possibility of further disruption.`;
      priority = "Critical";
      trigger = criticalStatus
        ? "District marked critical"
        : "District risk score at or above 80";
    } else if (risk.score >= 60) {
      title = `High risk exposure in ${district.name}`;
      description =
        `${risk.explanation} Multiple district indicators may contribute to further operational pressure.`;
      priority = "High";
      trigger = "District risk score at or above 60";
    } else if (healthPressure) {
      title = `Health deterioration exposure in ${district.name}`;
      description =
        "District health is approaching the lower operating range. Monitor local service conditions and recovery indicators.";
      metric = "District health";
      currentValue = `${district.health}%`;
      trigger = "District health below 75%";
      priority = "High";
    } else if (congestionPressure) {
      title = `Mobility pressure in ${district.name}`;
      description =
        "District congestion is elevated and may affect local mobility if traffic pressure continues.";
      metric = "District congestion";
      currentValue = `${district.congestion}%`;
      trigger = "District congestion at or above 55%";
      priority = "High";
    } else if (energyPressure) {
      title = `Energy demand exposure in ${district.name}`;
      description =
        "District energy demand is elevated. Review local capacity and resource allocation.";
      metric = "District energy demand";
      currentValue = `${district.energy}`;
      trigger = "District energy demand at or above 30";
      priority = "Medium";
    }

    const confidence: PredictionConfidence =
      criticalStatus || risk.score >= 60
        ? "High"
        : pressureCount >= 2
          ? "Moderate"
          : "Low";

    addPrediction({
      id: `prediction-district-${district.id}`,
      title,
      description,
      category: "District operations",
      priority,
      confidence,
      timeframe:
        priority === "Critical"
          ? "Immediate"
          : "Next simulation cycle",
      metric,
      currentValue,
      trigger,
      districtName: district.name,
    });
  });

  predictions.push(...createTrendPredictions(historicalSnapshots));

  const priorityOrder: Record<IntelligencePriority, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  };

  const confidenceOrder: Record<PredictionConfidence, number> = {
    High: 0,
    Moderate: 1,
    Low: 2,
  };

  return predictions.sort((a, b) => {
    const priorityDifference =
      priorityOrder[a.priority] - priorityOrder[b.priority];

    if (priorityDifference !== 0) return priorityDifference;

    return confidenceOrder[a.confidence] - confidenceOrder[b.confidence];
  });
}

/**
 * Produces a transparent illustrative impact estimate.
 * It is not a measured intervention outcome or guaranteed forecast.
 */
function createImpact(
  metric: string,
  currentValue: number,
  estimatedImprovement: number,
  unit: string,
  direction: "increase" | "decrease",
  explanation: string,
  min = 0,
  max = 100
): RecommendationImpact {
  const boundedImprovement = Math.max(0, estimatedImprovement);

  const estimatedChange =
    direction === "increase"
      ? Math.min(boundedImprovement, max - currentValue)
      : -Math.min(boundedImprovement, currentValue - min);

  return {
    metric,
    currentValue: round(currentValue * 10) / 10,
    estimatedChange: round(estimatedChange * 10) / 10,
    projectedValue:
      round((currentValue + estimatedChange) * 10) / 10,
    unit,
    direction,
    explanation,
  };
}

function createImpactSummary(
  impacts: RecommendationImpact[]
): string {
  if (impacts.length === 0) {
    return "Continue monitoring current conditions.";
  }

  return impacts
    .map((impact) => {
      const change = Math.abs(impact.estimatedChange);
      const sign = impact.direction === "increase" ? "+" : "−";

      return `${impact.metric}: ${sign}${change} ${impact.unit}`;
    })
    .join(" · ");
}

function createRecommendations(
  metrics: CityMetrics,
  districtRisks: DistrictRisk[]
): OperationalRecommendation[] {
  const recommendations: OperationalRecommendation[] = [];

  const highestRiskDistrict = [...districtRisks].sort(
    (a, b) => b.score - a.score
  )[0];

  if (metrics.congestion >= 55) {
    const improvement = Math.min(
      10,
      Math.max(3, Math.round(metrics.congestion * 0.1))
    );

    const expectedImpacts = [
      createImpact(
        "City congestion",
        metrics.congestion,
        improvement,
        "percentage points",
        "decrease",
        "Illustrative reduction if traffic redistribution successfully reduces pressure."
      ),
    ];

    recommendations.push({
      id: "traffic-routing",
      title: "Review traffic distribution",
      description:
        "Evaluate alternative traffic routes and redistribute vehicle flow across high-pressure corridors. Prioritize the districts contributing most to city-wide congestion.",
      priority: metrics.congestion >= 75 ? "Critical" : "High",
      category: "Mobility",
      action: "Evaluate traffic routing",
      expectedImpacts,
      impactSummary: createImpactSummary(expectedImpacts),
    });
  }

  if (metrics.health < 75) {
    const improvement = Math.min(
      6,
      Math.max(2, Math.round((100 - metrics.health) * 0.15))
    );

    const expectedImpacts = [
      createImpact(
        "City health",
        metrics.health,
        improvement,
        "percentage points",
        "increase",
        "Illustrative recovery if corrective measures improve the affected city indicators."
      ),
    ];

    recommendations.push({
      id: "health-recovery",
      title: "Prioritize city health recovery",
      description:
        "Review the districts contributing most to the reduction in overall city health. Coordinate targeted recovery actions and monitor the resulting health indicators.",
      priority: metrics.health < 60 ? "Critical" : "High",
      category: "City health",
      action: "Review health indicators",
      expectedImpacts,
      impactSummary: createImpactSummary(expectedImpacts),
    });
  }

  if (metrics.energyLoad >= 80) {
    const improvement = Math.min(
      7,
      Math.max(2, Math.round(metrics.energyLoad * 0.07))
    );

    const expectedImpacts = [
      createImpact(
        "Energy load",
        metrics.energyLoad,
        improvement,
        "MW",
        "decrease",
        "Illustrative reduction if demand balancing reduces the simulated city energy load.",
        0,
        Number.POSITIVE_INFINITY
      ),
    ];

    recommendations.push({
      id: "energy-balancing",
      title: "Evaluate energy distribution",
      description:
        "Review simulated district demand and consider redistributing available energy capacity. Identify high-demand districts before adjusting allocation.",
      priority: metrics.energyLoad >= 90 ? "Critical" : "High",
      category: "Energy",
      action: "Review energy allocation",
      expectedImpacts,
      impactSummary: createImpactSummary(expectedImpacts),
    });
  }

  // Incident coordination is an operational recommendation.
  // It does not claim that incidents will automatically be resolved.
  if (metrics.activeIncidents >= 4) {
    recommendations.push({
      id: "incident-coordination",
      title: "Coordinate incident response",
      description:
        "Review active events and prioritize response resources for the highest-risk districts. Focus on incidents that contribute most to operational pressure.",
      priority: metrics.activeIncidents >= 6 ? "Critical" : "High",
      category: "Incident management",
      action: "Review incident response",
      expectedImpacts: [],
      impactSummary:
        "No automatic reduction in active incidents is assumed. Improved response coordination requires operational action and incident resolution.",
    });
  }

  if (highestRiskDistrict && highestRiskDistrict.score >= 35) {
    const expectedImpacts: RecommendationImpact[] = [];

    if (highestRiskDistrict.health < 75) {
      expectedImpacts.push(
        createImpact(
          "District health",
          highestRiskDistrict.health,
          Math.min(
            5,
            Math.max(1, Math.round((100 - highestRiskDistrict.health) * 0.12))
          ),
          "percentage points",
          "increase",
          "Illustrative district health improvement following targeted recovery."
        )
      );
    }

    if (highestRiskDistrict.congestion >= 55) {
      expectedImpacts.push(
        createImpact(
          "District congestion",
          highestRiskDistrict.congestion,
          Math.min(
            8,
            Math.max(2, Math.round(highestRiskDistrict.congestion * 0.1))
          ),
          "percentage points",
          "decrease",
          "Illustrative congestion reduction following local traffic management."
        )
      );
    }

    if (highestRiskDistrict.energy >= 35) {
      expectedImpacts.push(
        createImpact(
          "District energy demand",
          highestRiskDistrict.energy,
          Math.min(5, Math.max(1, Math.round(highestRiskDistrict.energy * 0.08))),
          "units",
          "decrease",
          "Illustrative reduction following local demand balancing.",
          0,
          Number.POSITIVE_INFINITY
        )
      );
    }

    recommendations.push({
      id: `district-priority-${highestRiskDistrict.id}`,
      title: `Prioritize ${highestRiskDistrict.name}`,
      description:
        `${highestRiskDistrict.primaryRisk}. Review district indicators and operational capacity. Target the underlying pressure rather than applying a general city-wide response.`,
      priority: highestRiskDistrict.level,
      category: "District operations",
      action: "Inspect district conditions",
      expectedImpacts,
      impactSummary:
        expectedImpacts.length > 0
          ? createImpactSummary(expectedImpacts)
          : "No numerical impact estimate is available for the current district conditions.",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "maintain-baseline",
      title: "Maintain current operating conditions",
      description:
        "Current simulated indicators do not show a major threshold breach. Continue routine monitoring and preserve current operating practices.",
      priority: "Low",
      category: "Preventive operations",
      action: "Continue monitoring",
      expectedImpacts: [],
      impactSummary: "No intervention estimate required.",
    });
  }

  return recommendations.sort((a, b) => {
    const order: Record<IntelligencePriority, number> = {
      Critical: 0,
      High: 1,
      Medium: 2,
      Low: 3,
    };

    return order[a.priority] - order[b.priority];
  });
}

function createInsights(
  metrics: CityMetrics,
  districtRisks: DistrictRisk[],
  latestScenario: CityScenario | null
): IntelligenceInsight[] {
  const insights: IntelligenceInsight[] = [];

  const stableDistricts = districtRisks.filter(
    (district) => district.score < 35
  );

  const highestRiskDistrict = [...districtRisks].sort(
    (a, b) => b.score - a.score
  )[0];

  if (stableDistricts.length > 0) {
    insights.push({
      id: "stable-districts",
      title: "Stable district coverage",
      description:
        `${stableDistricts.length} of ${districtRisks.length} districts currently have a low calculated risk score.`,
      category: "District analysis",
    });
  }

  if (highestRiskDistrict) {
    insights.push({
      id: "highest-risk-district",
      title: "Highest-risk district identified",
      description:
        `${highestRiskDistrict.name} currently has the highest calculated district risk score of ${highestRiskDistrict.score}/100.`,
      category: "Risk analysis",
    });
  }

  if (metrics.congestion < 35) {
    insights.push({
      id: "mobility-stable",
      title: "Mobility indicators stable",
      description:
        "City-wide congestion remains below the elevated traffic monitoring threshold.",
      category: "Mobility",
    });
  }

  if (metrics.health >= 90) {
    insights.push({
      id: "health-strong",
      title: "Strong city health",
      description:
        "The overall city health indicator is currently within the strong operating range.",
      category: "City health",
    });
  }

  if (latestScenario) {
    insights.push({
      id: "scenario-insight",
      title: "Scenario analysis available",
      description:
        `The latest ${latestScenario.name.toLowerCase()} simulation has been incorporated into the current city assessment.`,
      category: "Scenario analysis",
    });
  } else {
    insights.push({
      id: "scenario-ready",
      title: "Scenario analysis ready",
      description:
        "Run a scenario in Scenario Lab to evaluate how a simulated event changes city risk indicators.",
      category: "Scenario analysis",
    });
  }

  return insights.slice(0, 5);
}

function createScenarioExplanation(
  scenario: CityScenario | null
): string | null {
  if (!scenario) return null;

  const changes = [
    {
      label: "city health",
      difference: scenario.after.health - scenario.before.health,
      suffix: "percentage points",
    },
    {
      label: "congestion",
      difference:
        scenario.after.congestion - scenario.before.congestion,
      suffix: "percentage points",
    },
    {
      label: "energy load",
      difference:
        scenario.after.energyLoad - scenario.before.energyLoad,
      suffix: "MW",
    },
    {
      label: "active incidents",
      difference:
        scenario.after.activeIncidents -
        scenario.before.activeIncidents,
      suffix: "incidents",
    },
  ];

  const significantChanges = changes
    .filter((change) => change.difference !== 0)
    .map((change) => {
      const direction =
        change.difference > 0 ? "increased" : "decreased";

      return `${change.label} ${direction} by ${Math.abs(
        Number(change.difference.toFixed(1))
      )} ${change.suffix}`;
    });

  if (significantChanges.length === 0) {
    return `The latest ${scenario.name.toLowerCase()} scenario did not produce a measurable change in the tracked city indicators.`;
  }

  return `The latest ${scenario.name.toLowerCase()} scenario ran at ${scenario.intensity}% intensity. Compared with the previous state, ${significantChanges.join(
    ", "
  )}. These are simulated outcomes calculated by the scenario engine.`;
}

export function analyzeCityIntelligence(
  districts: District[],
  metrics: CityMetrics,
  latestScenario: CityScenario | null,
  historicalSnapshots: CityHistorySnapshot[] = []
): CityIntelligence {
  const districtRisks = districts
    .map(getDistrictRisk)
    .sort((a, b) => b.score - a.score);

  const alerts = createAlerts(districts, metrics);

  const predictions = createPredictions(
    districts,
    metrics,
    districtRisks,
    historicalSnapshots
  );

  const risks = createRiskAssessments(
    districts,
    metrics,
    districtRisks
  );

  const recommendations = createRecommendations(
    metrics,
    districtRisks
  );

  const healthScore = clamp(metrics.health);
  const mobilityScore = 100 - clamp(metrics.congestion);
  const energyScore = 100 - clamp(metrics.energyLoad);

  const incidentScore = clamp(
    100 - metrics.activeIncidents * 12
  );

  const score = round(
    clamp(
      healthScore * 0.4 +
        mobilityScore * 0.25 +
        energyScore * 0.15 +
        incidentScore * 0.2
    )
  );

  const status = getPriority(100 - score);

  let summary =
    "City indicators are within the current simulated operating range. Continue routine monitoring.";

  if (score < 40) {
    summary =
      "Multiple city indicators require immediate attention. Review critical alerts and prioritize high-risk districts.";
  } else if (score < 60) {
    summary =
      "City resilience is under pressure. Several operational indicators should be reviewed.";
  } else if (score < 80) {
    summary =
      "The city is operating with some areas requiring attention. Monitor elevated indicators and review recommendations.";
  }

  return {
    score,
    status,
    summary,
    alerts,
    districtRisks,
    risks,
    recommendations,
    insights: createInsights(
      metrics,
      districtRisks,
      latestScenario
    ),
    predictions,
    scenarioExplanation:
      createScenarioExplanation(latestScenario),
    analyzedAt: new Date().toISOString(),
  };
}
