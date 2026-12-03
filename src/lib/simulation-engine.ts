import type {
  CityMetrics,
  CityScenario,
  District,
  DistrictStatus,
  ScenarioParameters,
  ScenarioResult,
  ScenarioSnapshot,
  ScenarioType,
} from "@/types/city";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const round = (value: number, decimals = 1) => {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
};

const createId = () =>
  `scenario-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const scenarioDefinitions = [
  {
    type: "traffic-surge",
    name: "Traffic Surge",
    description: "Simulate a sudden increase in city traffic volume.",
    icon: "activity",
    defaultIntensity: 65,
  },
  {
    type: "heavy-rainfall",
    name: "Heavy Rainfall",
    description: "Simulate severe rainfall and transport disruption.",
    icon: "cloud-rain",
    defaultIntensity: 70,
  },
  {
    type: "heatwave",
    name: "Heatwave",
    description: "Simulate elevated temperatures and increased energy demand.",
    icon: "thermometer-sun",
    defaultIntensity: 75,
  },
  {
    type: "power-outage",
    name: "District Power Outage",
    description: "Simulate a power grid failure in a selected district.",
    icon: "zap",
    defaultIntensity: 80,
  },
  {
    type: "emergency-response",
    name: "Emergency Response",
    description: "Deploy emergency response resources to improve conditions.",
    icon: "shield-check",
    defaultIntensity: 60,
  },
] as const;

export function createSnapshot(metrics: CityMetrics): ScenarioSnapshot {
  return {
    health: metrics.health,
    activeVehicles: metrics.activeVehicles,
    energyLoad: metrics.energyLoad,
    activeIncidents: metrics.activeIncidents,
    congestion: metrics.congestion,
  };
}

function calculateStatus(
  health: number,
  congestion: number
): DistrictStatus {
  if (health < 65 || congestion >= 75) {
    return "critical";
  }

  if (health < 85 || congestion >= 45) {
    return "warning";
  }

  return "normal";
}

function calculateMetrics(
  districts: District[],
  previousMetrics: CityMetrics
): CityMetrics {
  const totalDistricts = Math.max(districts.length, 1);

  const health =
    districts.reduce((sum, district) => sum + district.health, 0) /
    totalDistricts;

  const congestion =
    districts.reduce((sum, district) => sum + district.congestion, 0) /
    totalDistricts;

  const energyLoad = districts.reduce(
    (sum, district) => sum + district.energy,
    0
  );

  const activeVehicles = districts.reduce(
    (sum, district) => sum + district.vehicles,
    0
  );

  return {
    health: round(health),
    activeVehicles: Math.round(activeVehicles),
    energyLoad: round(energyLoad),
    activeIncidents: Math.max(
      0,
      Math.round(previousMetrics.activeIncidents)
    ),
    congestion: round(congestion),
  };
}

function getAffectedDistricts(
  districts: District[],
  districtId: string
): District[] {
  if (districtId === "all") {
    return districts;
  }

  return districts.filter((district) => district.id === districtId);
}

function applyScenarioEffect(
  district: District,
  type: ScenarioType,
  intensity: number
): District {
  const result = { ...district };

  switch (type) {
    case "traffic-surge": {
      result.vehicles = Math.round(
        district.vehicles * (1 + intensity / 250)
      );

      result.congestion = clamp(
        district.congestion + intensity * 0.48,
        0,
        100
      );

      result.health = clamp(
        district.health - intensity * 0.075,
        0,
        100
      );

      break;
    }

    case "heavy-rainfall": {
      result.congestion = clamp(
        district.congestion + intensity * 0.34,
        0,
        100
      );

      result.health = clamp(
        district.health - intensity * 0.065,
        0,
        100
      );

      result.vehicles = Math.round(
        district.vehicles * (1 + intensity / 500)
      );

      break;
    }

    case "heatwave": {
      result.energy = round(
        district.energy * (1 + intensity / 180)
      );

      result.health = clamp(
        district.health - intensity * 0.055,
        0,
        100
      );

      break;
    }

    case "power-outage": {
      result.energy = round(
        district.energy * (1 - intensity / 120)
      );

      result.health = clamp(
        district.health - intensity * 0.22,
        0,
        100
      );

      result.congestion = clamp(
        district.congestion + intensity * 0.12,
        0,
        100
      );

      break;
    }

    case "emergency-response": {
      result.congestion = clamp(
        district.congestion - intensity * 0.24,
        0,
        100
      );

      result.health = clamp(
        district.health + intensity * 0.12,
        0,
        100
      );

      break;
    }
  }

  result.health = round(clamp(result.health, 0, 100));
  result.congestion = round(clamp(result.congestion, 0, 100));
  result.energy = round(Math.max(0, result.energy));
  result.status = calculateStatus(result.health, result.congestion);

  return result;
}

function getScenarioText(
  type: ScenarioType,
  intensity: number,
  affectedCount: number
) {
  const scope =
    affectedCount === 1
      ? "1 district"
      : `${affectedCount} districts`;

  switch (type) {
    case "traffic-surge":
      return {
        summary: `Traffic demand increased by ${intensity}% across ${scope}. Congestion and vehicle volumes have been recalculated.`,
        recommendations: [
          "Evaluate alternative traffic routing.",
          "Increase traffic signal coordination.",
          "Monitor high-congestion intersections.",
        ],
      };

    case "heavy-rainfall":
      return {
        summary: `Heavy rainfall with an intensity of ${intensity}% affected ${scope}. Transport pressure and district health were recalculated.`,
        recommendations: [
          "Monitor drainage and flood-prone infrastructure.",
          "Prioritize emergency access routes.",
          "Review transport disruption in affected districts.",
        ],
      };

    case "heatwave":
      return {
        summary: `A heatwave with an intensity of ${intensity}% increased energy demand across ${scope}.`,
        recommendations: [
          "Monitor electrical grid capacity.",
          "Prioritize cooling infrastructure.",
          "Review energy distribution between districts.",
        ],
      };

    case "power-outage":
      return {
        summary: `A power outage with an intensity of ${intensity}% affected ${scope}. Energy availability and district health were reduced.`,
        recommendations: [
          "Prioritize critical infrastructure restoration.",
          "Activate backup power resources.",
          "Monitor affected district conditions.",
        ],
      };

    case "emergency-response":
      return {
        summary: `Emergency response resources were deployed at ${intensity}% intensity across ${scope}. District health and congestion were adjusted.`,
        recommendations: [
          "Continue monitoring incident resolution.",
          "Review resource allocation.",
          "Maintain emergency response readiness.",
        ],
      };
  }
}

export function runCityScenario(
  districts: District[],
  metrics: CityMetrics,
  type: ScenarioType,
  parameters: ScenarioParameters
): ScenarioResult {
  const intensity = clamp(
    Math.round(parameters.intensity),
    1,
    100
  );

  const affectedDistricts = getAffectedDistricts(
    districts,
    parameters.districtId
  );

  if (affectedDistricts.length === 0) {
    throw new Error("The selected district could not be found.");
  }

  const before = createSnapshot(metrics);

  const updatedDistricts = districts.map((district) => {
    const isAffected =
      parameters.districtId === "all" ||
      district.id === parameters.districtId;

    if (!isAffected) {
      return district;
    }

    return applyScenarioEffect(district, type, intensity);
  });

  const updatedMetrics = calculateMetrics(
    updatedDistricts,
    metrics
  );

  const incidentAdjustment =
    type === "power-outage"
      ? 2
      : type === "heavy-rainfall"
        ? 1
        : type === "traffic-surge"
          ? 1
          : type === "emergency-response"
            ? -1
            : 0;

  updatedMetrics.activeIncidents = Math.max(
    0,
    metrics.activeIncidents + incidentAdjustment
  );

  const definition = scenarioDefinitions.find(
    (scenario) => scenario.type === type
  );

  if (!definition) {
    throw new Error("Unknown simulation scenario.");
  }

  const text = getScenarioText(
    type,
    intensity,
    affectedDistricts.length
  );

  const scenario: CityScenario = {
    id: createId(),
    name: definition.name,
    type,
    districtId: parameters.districtId,
    intensity,
    createdAt: new Date().toISOString(),
    summary: text.summary,
    recommendations: text.recommendations,
    before,
    after: createSnapshot(updatedMetrics),
  };

  return {
    districts: updatedDistricts,
    metrics: updatedMetrics,
    scenario,
  };
}