
import type { District, CityScenario } from "@/types/city";
import type {
  CityIncident,
  IncidentEvent,
  IncidentSeverity,
  IncidentStatus,
} from "@/types/incidents";

/* -------------------------------------------------------------------------- */
/* ID AND EVENT HELPERS                                                       */
/* -------------------------------------------------------------------------- */

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createEvent(
  message: string,
  type: IncidentEvent["type"] = "created"
): IncidentEvent {
  return {
    id: createId("event"),
    message,
    timestamp: new Date().toISOString(),
    type,
  };
}

/* -------------------------------------------------------------------------- */
/* INCIDENT CLASSIFICATION                                                    */
/* -------------------------------------------------------------------------- */

function getSeverity(
  district: District
): IncidentSeverity {
  if (
    district.status === "critical" ||
    district.health < 60 ||
    district.congestion >= 75
  ) {
    return "Critical";
  }

  if (
    district.health < 75 ||
    district.congestion >= 60
  ) {
    return "High";
  }

  if (
    district.status === "warning" ||
    district.congestion >= 40
  ) {
    return "Medium";
  }

  return "Low";
}

/* -------------------------------------------------------------------------- */
/* INCIDENT CREATION                                                          */
/* -------------------------------------------------------------------------- */

type IncidentIdentity = {
  incidentId: string;
  eventId: string;
  timestamp: string;
};

function createIncident(
  district: District,
  title: string,
  description: string,
  category: string,
  source: string,
  severity: IncidentSeverity,
  recommendations: string[],
  identity?: IncidentIdentity
): CityIncident {
  const now = identity?.timestamp ?? new Date().toISOString();

  return {
    id: identity?.incidentId ?? createId("incident"),
    title,
    description,
    severity,
    status: "Open",
    category,
    districtId: district.id,
    districtName: district.name,
    source,
    createdAt: now,
    updatedAt: now,
    recommendations,
    timeline: [
      {
        id: identity?.eventId ?? createId("event"),
        message: "Incident detected and automatically registered.",
        timestamp: now,
        type: "created",
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* DETERMINISTIC INITIAL INCIDENTS                                            */
/* -------------------------------------------------------------------------- */

/*
 * Initial incidents must produce identical data during server rendering
 * and the browser's first render.
 *
 * Therefore, their IDs and timestamps are intentionally stable.
 *
 * Dynamically generated incidents continue using real timestamps and
 * generated IDs through createIncident().
 */

const BASELINE_TIMESTAMP = "2026-01-01T00:00:00.000Z";

export function createInitialIncidents(
  districts: District[]
): CityIncident[] {
  const residential = districts.find(
    (district) => district.id === "residential"
  );

  const industrial = districts.find(
    (district) => district.id === "industrial"
  );

  const central = districts.find(
    (district) => district.id === "central"
  );

  const incidents: CityIncident[] = [];

  if (residential) {
    incidents.push(
      createIncident(
        residential,
        "Elevated residential traffic",
        "Traffic pressure in the residential zone is above the preferred baseline. Mobility conditions require continued monitoring.",
        "Mobility",
        "Baseline city monitoring",
        "Medium",
        [
          "Review traffic routing around residential corridors.",
          "Monitor vehicle volume during simulated peak periods.",
        ],
        {
          incidentId: "incident-baseline-residential",
          eventId: "event-baseline-residential",
          timestamp: BASELINE_TIMESTAMP,
        }
      )
    );
  }

  if (industrial) {
    incidents.push(
      createIncident(
        industrial,
        "Industrial congestion watch",
        "The industrial sector has elevated congestion compared with other districts. Operational traffic flow should be reviewed.",
        "Mobility",
        "Baseline city monitoring",
        "High",
        [
          "Evaluate freight and service vehicle routing.",
          "Review congestion distribution across industrial roads.",
        ],
        {
          incidentId: "incident-baseline-industrial",
          eventId: "event-baseline-industrial",
          timestamp: BASELINE_TIMESTAMP,
        }
      )
    );
  }

  if (central) {
    incidents.push(
      createIncident(
        central,
        "Central operations monitoring",
        "A routine operational monitoring event is active for the central district.",
        "Operations",
        "Baseline city monitoring",
        "Low",
        [
          "Continue routine district monitoring.",
          "Review city health and infrastructure indicators.",
        ],
        {
          incidentId: "incident-baseline-central",
          eventId: "event-baseline-central",
          timestamp: BASELINE_TIMESTAMP,
        }
      )
    );
  }

  return incidents;
}

/* -------------------------------------------------------------------------- */
/* SCENARIO INCIDENT DETAILS                                                  */
/* -------------------------------------------------------------------------- */

function getScenarioIncidentDetails(
  scenario: CityScenario
): {
  title: string;
  description: string;
  category: string;
  recommendations: string[];
} {
  switch (scenario.type) {
    case "traffic-surge":
      return {
        title: "Traffic surge detected",
        description:
          "A simulated traffic surge has increased vehicle pressure and may affect road mobility in the selected area.",
        category: "Mobility",
        recommendations: [
          "Review traffic routing and alternative corridors.",
          "Monitor vehicle density in affected areas.",
          "Evaluate traffic distribution after the scenario.",
        ],
      };

    case "heavy-rainfall":
      return {
        title: "Heavy rainfall disruption",
        description:
          "A simulated rainfall event has affected district operating conditions and may increase mobility disruption.",
        category: "Weather",
        recommendations: [
          "Monitor weather-related mobility disruption.",
          "Review vulnerable road and drainage infrastructure.",
          "Prioritize affected district conditions.",
        ],
      };

    case "heatwave":
      return {
        title: "Heatwave conditions detected",
        description:
          "A simulated heatwave has increased pressure on city energy demand and district health indicators.",
        category: "Environment",
        recommendations: [
          "Monitor energy demand across affected districts.",
          "Review simulated cooling and energy allocation.",
          "Prioritize districts with reduced health indicators.",
        ],
      };

    case "power-outage":
      return {
        title: "Power disruption detected",
        description:
          "A simulated power outage has affected energy availability and may reduce operational resilience.",
        category: "Energy",
        recommendations: [
          "Review district energy availability.",
          "Prioritize critical infrastructure in affected areas.",
          "Monitor recovery of district health indicators.",
        ],
      };

    case "emergency-response":
      return {
        title: "Emergency response operation",
        description:
          "A simulated emergency response operation has been executed to improve affected city conditions.",
        category: "Emergency response",
        recommendations: [
          "Verify improvements in affected district conditions.",
          "Continue monitoring unresolved operational events.",
          "Review whether further response actions are required.",
        ],
      };
  }
}

/* -------------------------------------------------------------------------- */
/* AFFECTED DISTRICT HELPERS                                                  */
/* -------------------------------------------------------------------------- */

function getAffectedDistricts(
  districts: District[],
  scenario: CityScenario
): District[] {
  if (scenario.districtId === "all") {
    return districts;
  }

  return districts.filter(
    (district) => district.id === scenario.districtId
  );
}

/* -------------------------------------------------------------------------- */
/* SCENARIO INCIDENT CREATION                                                 */
/* -------------------------------------------------------------------------- */

function createScenarioIncident(
  district: District,
  scenario: CityScenario
): CityIncident {
  const details = getScenarioIncidentDetails(scenario);

  const severity = getSeverity(district);

  return createIncident(
    district,
    details.title,
    `${details.description} Scenario intensity: ${scenario.intensity}%.`,
    details.category,
    `Scenario Lab · ${scenario.name}`,
    severity,
    details.recommendations
  );
}

/* -------------------------------------------------------------------------- */
/* ADD SCENARIO EVENT TO EXISTING INCIDENT                                    */
/* -------------------------------------------------------------------------- */

function addScenarioEvent(
  incident: CityIncident,
  scenario: CityScenario
): CityIncident {
  const event = createEvent(
    `Related scenario executed: ${scenario.name} at ${scenario.intensity}% intensity.`,
    "updated"
  );

  return {
    ...incident,
    updatedAt: event.timestamp,
    timeline: [...incident.timeline, event].slice(-30),
  };
}

/* -------------------------------------------------------------------------- */
/* SCENARIO AND INCIDENT SYNCHRONIZATION                                      */
/* -------------------------------------------------------------------------- */

export function synchronizeScenarioIncidents(
  currentIncidents: CityIncident[],
  districts: District[],
  scenario: CityScenario
): CityIncident[] {
  const incidents = [...currentIncidents];

  const beforeCount = scenario.before.activeIncidents;
  const afterCount = scenario.after.activeIncidents;

  const activeIncidents = incidents.filter(
    (incident) => incident.status !== "Resolved"
  );

  const difference = afterCount - beforeCount;

  /* Create incidents when scenario increases incident count. */

  if (difference > 0) {
    const affectedDistricts = getAffectedDistricts(
      districts,
      scenario
    );

    for (let index = 0; index < difference; index += 1) {
      const district =
        affectedDistricts[
          index % Math.max(affectedDistricts.length, 1)
        ] ?? districts[0];

      if (!district) break;

      incidents.unshift(
        createScenarioIncident(district, scenario)
      );
    }
  }

  /* Resolve incidents when scenario reduces incident count. */

  if (difference < 0) {
    let remaining = Math.abs(difference);

    const candidates = [...incidents]
      .filter((incident) => incident.status !== "Resolved")
      .sort((a, b) => {
        const priority: Record<IncidentSeverity, number> = {
          Low: 0,
          Medium: 1,
          High: 2,
          Critical: 3,
        };

        return priority[a.severity] - priority[b.severity];
      });

    for (const incident of candidates) {
      if (remaining <= 0) break;

      const event = createEvent(
        `Automatically resolved following the ${scenario.name} response scenario.`,
        "status"
      );

      const index = incidents.findIndex(
        (item) => item.id === incident.id
      );

      if (index !== -1) {
        incidents[index] = {
          ...incidents[index],
          status: "Resolved",
          updatedAt: event.timestamp,
          timeline: [
            ...incidents[index].timeline,
            event,
          ].slice(-30),
        };

        remaining -= 1;
      }
    }
  }

  /* Record scenario activity when incident count remains unchanged. */

  if (difference === 0 && activeIncidents.length > 0) {
    const affectedIds = new Set(
      getAffectedDistricts(districts, scenario).map(
        (district) => district.id
      )
    );

    const relatedIndex = incidents.findIndex(
      (incident) =>
        incident.status !== "Resolved" &&
        affectedIds.has(incident.districtId)
    );

    if (relatedIndex !== -1) {
      incidents[relatedIndex] = addScenarioEvent(
        incidents[relatedIndex],
        scenario
      );
    }
  }

  return incidents;
}

/* -------------------------------------------------------------------------- */
/* INCIDENT STATUS UPDATES                                                    */
/* -------------------------------------------------------------------------- */

export function updateIncidentStatusRecord(
  incidents: CityIncident[],
  incidentId: string,
  status: IncidentStatus
): CityIncident[] {
  return incidents.map((incident) => {
    if (incident.id !== incidentId) {
      return incident;
    }

    if (incident.status === status) {
      return incident;
    }

    const event = createEvent(
      `Incident status changed from ${incident.status} to ${status}.`,
      "status"
    );

    return {
      ...incident,
      status,
      updatedAt: event.timestamp,
      timeline: [
        ...incident.timeline,
        event,
      ].slice(-30),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* MANUAL INCIDENT CREATION                                                   */
/* -------------------------------------------------------------------------- */

export function addIncidentRecord(
  incidents: CityIncident[],
  district: District,
  input: {
    title: string;
    description: string;
    severity: IncidentSeverity;
    category: string;
    recommendations: string[];
  }
): CityIncident[] {
  const incident = createIncident(
    district,
    input.title,
    input.description,
    input.category,
    "Manual operator entry",
    input.severity,
    input.recommendations
  );

  return [incident, ...incidents];
}
