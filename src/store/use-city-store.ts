
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { initialDistricts, initialMetrics } from "@/data/city";

import { runCityScenario } from "@/lib/simulation-engine";

import {
  addIncidentRecord,
  createInitialIncidents,
  synchronizeScenarioIncidents,
  updateIncidentStatusRecord,
} from "@/lib/incident-engine";

import { defaultPlatformSettings } from "@/types/platform";

import type {
  CityHistorySnapshot,
  CityMetrics,
  CityOverlay,
  CityScenario,
  District,
  DistrictHistorySnapshot,
  HistorySnapshotSource,
  OverlayState,
  ScenarioParameters,
  ScenarioType,
  SimulationStatus,
  ScenarioSnapshot,
} from "@/types/city";

import type {
  CityIncident,
  IncidentEvent,
  IncidentSeverity,
  IncidentStatus,
} from "@/types/incidents";

import type {
  PlatformBackup,
  PlatformNotification,
  PlatformSettings,
} from "@/types/platform";

const MAX_HISTORY_SNAPSHOTS = 500;

type NewIncidentInput = {
  title: string;
  description: string;
  severity: IncidentSeverity;
  category: string;
  districtId: string;
  recommendations: string[];
};

type CityStore = {
  districts: District[];
  metrics: CityMetrics;

  selectedDistrictId: string | null;

  simulationStatus: SimulationStatus;
  simulationTime: number;

  overlays: OverlayState;

  scenarioHistory: CityScenario[];
  latestScenario: CityScenario | null;

  historicalSnapshots: CityHistorySnapshot[];

  incidents: CityIncident[];

  notifications: PlatformNotification[];
  settings: PlatformSettings;

  setSelectedDistrict: (id: string | null) => void;

  setSimulationStatus: (status: SimulationStatus) => void;

  setOverlay: (overlay: CityOverlay, enabled: boolean) => void;

  advanceSimulation: () => void;

  resetSimulation: () => void;

  runScenario: (
    type: ScenarioType,
    parameters: ScenarioParameters
  ) => void;

  clearScenarioHistory: () => void;

  restoreBaseline: () => void;

  updateIncidentStatus: (
    incidentId: string,
    status: IncidentStatus
  ) => void;

  addIncident: (input: NewIncidentInput) => void;

  clearResolvedIncidents: () => void;

  addNotification: (
    notification: Omit<
      PlatformNotification,
      "id" | "createdAt" | "read"
    >
  ) => void;

  markNotificationRead: (notificationId: string) => void;

  markAllNotificationsRead: () => void;

  clearNotifications: () => void;

  updateSettings: (updates: Partial<PlatformSettings>) => void;

  importPlatformData: (backup: unknown) => void;
};

const defaultOverlays: OverlayState = {
  traffic: true,
  energy: false,
  weather: false,
  incidents: true,
};

/* -------------------------------------------------------------------------- */
/* BASELINE ISOLATION                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Always create fresh district objects from the original city definition.
 *
 * This prevents scenario processing or other state updates from modifying
 * the original district objects and corrupting future reset operations.
 */
function createBaselineDistricts(): District[] {
  return initialDistricts.map((district) => ({
    ...district,
    position: [
      district.position[0],
      district.position[1],
      district.position[2],
    ],
  }));
}

const initialCityMetrics: CityMetrics = {
  ...initialMetrics,
  activeIncidents: createInitialIncidents(
    createBaselineDistricts()
  ).length,
};

const validSimulationStatuses: SimulationStatus[] = [
  "running",
  "paused",
  "stopped",
];

const validDistrictStatuses = [
  "normal",
  "warning",
  "critical",
] as const;

const validScenarioTypes: ScenarioType[] = [
  "traffic-surge",
  "heavy-rainfall",
  "heatwave",
  "power-outage",
  "emergency-response",
];

const validIncidentSeverities: IncidentSeverity[] = [
  "Critical",
  "High",
  "Medium",
  "Low",
];

const validIncidentStatuses: IncidentStatus[] = [
  "Open",
  "Investigating",
  "Resolved",
];

const validNotificationCategories = [
  "incident",
  "scenario",
  "system",
] as const;

const validIncidentEventTypes = [
  "created",
  "status",
  "updated",
] as const;

const validHistorySources: HistorySnapshotSource[] = [
  "simulation",
  "scenario",
  "incident",
  "baseline",
];

/* -------------------------------------------------------------------------- */
/* ID and notification helpers                                                */
/* -------------------------------------------------------------------------- */

function createNotificationId(): string {
  return `notification-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createHistorySnapshotId(): string {
  return `history-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function countActiveIncidents(
  incidents: CityIncident[]
): number {
  return incidents.filter(
    (incident) => incident.status !== "Resolved"
  ).length;
}

function createNotification(
  input: Omit<
    PlatformNotification,
    "id" | "createdAt" | "read"
  >
): PlatformNotification {
  return {
    ...input,
    id: createNotificationId(),
    createdAt: new Date().toISOString(),
    read: false,
  };
}

/* -------------------------------------------------------------------------- */
/* Historical snapshot helpers                                                */
/* -------------------------------------------------------------------------- */

function createHistorySnapshot(
  districts: District[],
  metrics: CityMetrics,
  simulationTime: number,
  source: HistorySnapshotSource
): CityHistorySnapshot {
  const districtSnapshots: DistrictHistorySnapshot[] =
    districts.map((district) => ({
      id: district.id,
      name: district.name,
      health: district.health,
      congestion: district.congestion,
      energy: district.energy,
      vehicles: district.vehicles,
      status: district.status,
    }));

  return {
    id: createHistorySnapshotId(),
    timestamp: new Date().toISOString(),
    simulationTime,
    source,
    metrics: { ...metrics },
    districts: districtSnapshots,
  };
}

function appendHistorySnapshot(
  history: CityHistorySnapshot[],
  districts: District[],
  metrics: CityMetrics,
  simulationTime: number,
  source: HistorySnapshotSource
): CityHistorySnapshot[] {
  const snapshot = createHistorySnapshot(
    districts,
    metrics,
    simulationTime,
    source
  );

  return [...history, snapshot].slice(-MAX_HISTORY_SNAPSHOTS);
}

const initialHistoricalSnapshots: CityHistorySnapshot[] = [
  createHistorySnapshot(
    createBaselineDistricts(),
    initialCityMetrics,
    0,
    "baseline"
  ),
];

/* -------------------------------------------------------------------------- */
/* Validation helpers                                                         */
/* -------------------------------------------------------------------------- */

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNonEmptyString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isFiniteNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value)
  );
}

function isNonNegativeNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0;
}

function isPercentage(value: unknown): value is number {
  return (
    isFiniteNumber(value) &&
    value >= 0 &&
    value <= 100
  );
}

function isValidDate(value: unknown): value is string {
  return (
    isString(value) &&
    value.trim().length > 0 &&
    !Number.isNaN(Date.parse(value))
  );
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => isString(item))
  );
}

function hasUniqueIds<T extends { id: string }>(
  items: T[]
): boolean {
  const ids = items.map((item) => item.id);

  return new Set(ids).size === ids.length;
}

function isDistrictId(
  value: unknown,
  districtIds: string[]
): value is string {
  return (
    isNonEmptyString(value) &&
    districtIds.includes(value)
  );
}

function isScenarioTarget(
  value: unknown,
  districtIds: string[]
): boolean {
  return (
    value === "all" ||
    isDistrictId(value, districtIds)
  );
}

/* -------------------------------------------------------------------------- */
/* District validation                                                        */
/* -------------------------------------------------------------------------- */

function isDistrict(value: unknown): value is District {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonNegativeNumber(value.population) &&
    isNonNegativeNumber(value.vehicles) &&
    isNonNegativeNumber(value.energy) &&
    isPercentage(value.health) &&
    isPercentage(value.congestion) &&
    validDistrictStatuses.includes(
      value.status as (typeof validDistrictStatuses)[number]
    ) &&
    Array.isArray(value.position) &&
    value.position.length === 3 &&
    value.position.every(isFiniteNumber)
  );
}

/* -------------------------------------------------------------------------- */
/* Metrics validation                                                         */
/* -------------------------------------------------------------------------- */

function isCityMetrics(value: unknown): value is CityMetrics {
  if (!isRecord(value)) return false;

  return (
    isPercentage(value.health) &&
    isNonNegativeNumber(value.activeVehicles) &&
    isNonNegativeNumber(value.energyLoad) &&
    isNonNegativeNumber(value.activeIncidents) &&
    isPercentage(value.congestion)
  );
}

function isScenarioSnapshot(
  value: unknown
): value is ScenarioSnapshot {
  if (!isRecord(value)) return false;

  return (
    isPercentage(value.health) &&
    isNonNegativeNumber(value.activeVehicles) &&
    isNonNegativeNumber(value.energyLoad) &&
    isNonNegativeNumber(value.activeIncidents) &&
    isPercentage(value.congestion)
  );
}

/* -------------------------------------------------------------------------- */
/* Historical snapshot validation                                             */
/* -------------------------------------------------------------------------- */

function isDistrictHistorySnapshot(
  value: unknown
): value is DistrictHistorySnapshot {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isPercentage(value.health) &&
    isPercentage(value.congestion) &&
    isNonNegativeNumber(value.energy) &&
    isNonNegativeNumber(value.vehicles) &&
    validDistrictStatuses.includes(
      value.status as (typeof validDistrictStatuses)[number]
    )
  );
}

function isCityHistorySnapshot(
  value: unknown,
  districtIds: string[]
): value is CityHistorySnapshot {
  if (!isRecord(value)) return false;

  if (
    !isNonEmptyString(value.id) ||
    !isValidDate(value.timestamp) ||
    !isNonNegativeNumber(value.simulationTime) ||
    !validHistorySources.includes(
      value.source as HistorySnapshotSource
    ) ||
    !isCityMetrics(value.metrics) ||
    !Array.isArray(value.districts) ||
    !value.districts.every(isDistrictHistorySnapshot)
  ) {
    return false;
  }

  const districts =
    value.districts as DistrictHistorySnapshot[];

  if (
    districts.length !== districtIds.length ||
    !hasUniqueIds(districts)
  ) {
    return false;
  }

  return districts.every((district) =>
    districtIds.includes(district.id)
  );
}

/* -------------------------------------------------------------------------- */
/* Scenario validation                                                        */
/* -------------------------------------------------------------------------- */

function isCityScenario(
  value: unknown,
  districtIds: string[]
): value is CityScenario {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    validScenarioTypes.includes(value.type as ScenarioType) &&
    isScenarioTarget(value.districtId, districtIds) &&
    isPercentage(value.intensity) &&
    isValidDate(value.createdAt) &&
    isNonEmptyString(value.summary) &&
    isStringArray(value.recommendations) &&
    isScenarioSnapshot(value.before) &&
    isScenarioSnapshot(value.after)
  );
}

/* -------------------------------------------------------------------------- */
/* Incident validation                                                        */
/* -------------------------------------------------------------------------- */

function isIncidentEvent(
  value: unknown
): value is IncidentEvent {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.message) &&
    isValidDate(value.timestamp) &&
    validIncidentEventTypes.includes(
      value.type as (typeof validIncidentEventTypes)[number]
    )
  );
}

function isCityIncident(
  value: unknown,
  districtIds: string[]
): value is CityIncident {
  if (!isRecord(value)) return false;

  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.title) ||
    !isNonEmptyString(value.description) ||
    !validIncidentSeverities.includes(
      value.severity as IncidentSeverity
    ) ||
    !validIncidentStatuses.includes(
      value.status as IncidentStatus
    ) ||
    !isNonEmptyString(value.category) ||
    !isDistrictId(value.districtId, districtIds) ||
    !isNonEmptyString(value.districtName) ||
    !isNonEmptyString(value.source) ||
    !isValidDate(value.createdAt) ||
    !isValidDate(value.updatedAt) ||
    !isStringArray(value.recommendations) ||
    !Array.isArray(value.timeline) ||
    !value.timeline.every(isIncidentEvent)
  ) {
    return false;
  }

  return hasUniqueIds(value.timeline as IncidentEvent[]);
}

/* -------------------------------------------------------------------------- */
/* Notification validation                                                    */
/* -------------------------------------------------------------------------- */

function isPlatformNotification(
  value: unknown
): value is PlatformNotification {
  if (!isRecord(value)) return false;

  const validSeverity = [
    ...validIncidentSeverities,
    "Info",
  ];

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.title) &&
    isNonEmptyString(value.message) &&
    validNotificationCategories.includes(
      value.category as (typeof validNotificationCategories)[number]
    ) &&
    validSeverity.includes(
      value.severity as IncidentSeverity | "Info"
    ) &&
    isValidDate(value.createdAt) &&
    typeof value.read === "boolean" &&
    (
      value.relatedId === undefined ||
      isString(value.relatedId)
    )
  );
}

/* -------------------------------------------------------------------------- */
/* Settings validation                                                        */
/* -------------------------------------------------------------------------- */

function isPlatformSettings(
  value: unknown
): value is PlatformSettings {
  if (!isRecord(value)) return false;

  if (
    !isRecord(value.notifications) ||
    !isRecord(value.display) ||
    !isRecord(value.simulation)
  ) {
    return false;
  }

  return (
    typeof value.notifications.incidentAlerts === "boolean" &&
    typeof value.notifications.scenarioUpdates === "boolean" &&
    typeof value.notifications.statusChanges === "boolean" &&
    typeof value.display.compactMode === "boolean" &&
    typeof value.display.animations === "boolean" &&
    typeof value.simulation.confirmBeforeReset === "boolean"
  );
}

/* -------------------------------------------------------------------------- */
/* Overlay validation                                                         */
/* -------------------------------------------------------------------------- */

function isOverlayState(value: unknown): value is OverlayState {
  if (!isRecord(value)) return false;

  return (
    typeof value.traffic === "boolean" &&
    typeof value.energy === "boolean" &&
    typeof value.weather === "boolean" &&
    typeof value.incidents === "boolean"
  );
}

/* -------------------------------------------------------------------------- */
/* Complete backup validation                                                */
/* -------------------------------------------------------------------------- */

function isPlatformBackup(
  value: unknown
): value is PlatformBackup {
  if (!isRecord(value)) return false;

  if (
    value.format !== "MIRRORVERSE_BACKUP" ||
    value.version !== 1 ||
    !isValidDate(value.exportedAt) ||
    !isRecord(value.data)
  ) {
    return false;
  }

  const data = value.data;

  if (
    !Array.isArray(data.districts) ||
    data.districts.length === 0 ||
    !data.districts.every(isDistrict)
  ) {
    return false;
  }

  const districts = data.districts as District[];

  if (!hasUniqueIds(districts)) {
    return false;
  }

  const districtIds = districts.map(
    (district) => district.id
  );

  if (
    !isCityMetrics(data.metrics) ||
    !isOverlayState(data.overlays) ||
    !isPlatformSettings(data.settings)
  ) {
    return false;
  }

  if (
    !validSimulationStatuses.includes(
      data.simulationStatus as SimulationStatus
    ) ||
    !isNonNegativeNumber(data.simulationTime)
  ) {
    return false;
  }

  if (
    data.selectedDistrictId !== null &&
    !isDistrictId(data.selectedDistrictId, districtIds)
  ) {
    return false;
  }

  if (
    !Array.isArray(data.scenarioHistory) ||
    !data.scenarioHistory.every((scenario) =>
      isCityScenario(scenario, districtIds)
    )
  ) {
    return false;
  }

  const scenarioHistory = data.scenarioHistory as CityScenario[];

  if (!hasUniqueIds(scenarioHistory)) {
    return false;
  }

  if (
    data.latestScenario !== null &&
    !isCityScenario(data.latestScenario, districtIds)
  ) {
    return false;
  }

  if (
    !Array.isArray(data.incidents) ||
    !data.incidents.every((incident) =>
      isCityIncident(incident, districtIds)
    )
  ) {
    return false;
  }

  const incidents = data.incidents as CityIncident[];

  if (!hasUniqueIds(incidents)) {
    return false;
  }

  if (
    !Array.isArray(data.notifications) ||
    !data.notifications.every(isPlatformNotification)
  ) {
    return false;
  }

  const notifications =
    data.notifications as PlatformNotification[];

  if (!hasUniqueIds(notifications)) {
    return false;
  }

  if (data.historicalSnapshots !== undefined) {
    if (
      !Array.isArray(data.historicalSnapshots) ||
      data.historicalSnapshots.length > MAX_HISTORY_SNAPSHOTS ||
      !data.historicalSnapshots.every((snapshot) =>
        isCityHistorySnapshot(snapshot, districtIds)
      )
    ) {
      return false;
    }

    const historicalSnapshots =
      data.historicalSnapshots as CityHistorySnapshot[];

    if (!hasUniqueIds(historicalSnapshots)) {
      return false;
    }
  }

  return true;
}

/* -------------------------------------------------------------------------- */
/* Settings merge                                                             */
/* -------------------------------------------------------------------------- */

function mergeSettings(
  current: PlatformSettings,
  updates: Partial<PlatformSettings>
): PlatformSettings {
  return {
    notifications: {
      ...current.notifications,
      ...updates.notifications,
    },
    display: {
      ...current.display,
      ...updates.display,
    },
    simulation: {
      ...current.simulation,
      ...updates.simulation,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Zustand store                                                              */
/* -------------------------------------------------------------------------- */

export const useCityStore = create<CityStore>()(
  persist(
    (set, get) => ({
      districts: createBaselineDistricts(),

      metrics: { ...initialCityMetrics },

      selectedDistrictId: "central",

      simulationStatus: "running",
      simulationTime: 0,

      overlays: { ...defaultOverlays },

      scenarioHistory: [],
      latestScenario: null,

      historicalSnapshots: initialHistoricalSnapshots,

      incidents: createInitialIncidents(
        createBaselineDistricts()
      ),

      notifications: [],

      settings: defaultPlatformSettings,

      setSelectedDistrict: (id) =>
        set({
          selectedDistrictId: id,
        }),

      setSimulationStatus: (status) =>
        set({
          simulationStatus: status,
        }),

      setOverlay: (overlay, enabled) =>
        set((state) => ({
          overlays: {
            ...state.overlays,
            [overlay]: enabled,
          },
        })),

      advanceSimulation: () =>
        set((state) => {
          if (state.simulationStatus !== "running") {
            return state;
          }

          return {
            simulationTime: state.simulationTime + 1,
          };
        }),

      resetSimulation: () => {
        const districts = createBaselineDistricts();
        const incidents = createInitialIncidents(districts);

        const metrics = {
          ...initialMetrics,
          activeIncidents: incidents.length,
        };

        const historicalSnapshots = [
          createHistorySnapshot(
            districts,
            metrics,
            0,
            "baseline"
          ),
        ];

        set({
          districts,
          metrics,
          selectedDistrictId: "central",
          simulationStatus: "running",
          simulationTime: 0,
          overlays: { ...defaultOverlays },
          scenarioHistory: [],
          latestScenario: null,
          historicalSnapshots,
          incidents,
        });
      },

      runScenario: (type, parameters) => {
        const state = get();

        const result = runCityScenario(
          state.districts,
          state.metrics,
          type,
          parameters
        );

        const incidents = synchronizeScenarioIncidents(
          state.incidents,
          result.districts,
          result.scenario
        );

        const metrics = {
          ...result.metrics,
          activeIncidents: countActiveIncidents(incidents),
        };

        const newIncidents = incidents.filter(
          (incident) =>
            !state.incidents.some(
              (existing) => existing.id === incident.id
            )
        );

        const notifications = [
          ...state.notifications,
        ];

        if (state.settings.notifications.scenarioUpdates) {
          notifications.unshift(
            createNotification({
              title: "Scenario simulation completed",
              message: `${result.scenario.name} completed at ${result.scenario.intensity}% intensity.`,
              category: "scenario",
              severity: "Info",
              relatedId: result.scenario.id,
            })
          );
        }

        if (state.settings.notifications.incidentAlerts) {
          newIncidents.forEach((incident) => {
            notifications.unshift(
              createNotification({
                title: incident.title,
                message: `${incident.districtName} · ${incident.severity} severity`,
                category: "incident",
                severity: incident.severity,
                relatedId: incident.id,
              })
            );
          });
        }

        const historicalSnapshots = appendHistorySnapshot(
          state.historicalSnapshots,
          result.districts,
          metrics,
          state.simulationTime,
          "scenario"
        );

        set({
          districts: result.districts,
          metrics,
          incidents,
          latestScenario: result.scenario,
          scenarioHistory: [
            result.scenario,
            ...state.scenarioHistory,
          ].slice(0, 50),
          historicalSnapshots,
          notifications: notifications.slice(0, 100),
        });
      },

      clearScenarioHistory: () =>
        set({
          scenarioHistory: [],
          latestScenario: null,
        }),

      restoreBaseline: () => {
        const state = get();

        const districts = createBaselineDistricts();
        const incidents = createInitialIncidents(districts);

        const metrics = {
          ...initialMetrics,
          activeIncidents: incidents.length,
        };

        const historicalSnapshots = appendHistorySnapshot(
          state.historicalSnapshots,
          districts,
          metrics,
          0,
          "baseline"
        );

        set({
          districts,
          metrics,
          selectedDistrictId: "central",
          simulationStatus: "running",
          simulationTime: 0,
          latestScenario: null,
          incidents,
          historicalSnapshots,
        });
      },

      updateIncidentStatus: (incidentId, status) => {
        const state = get();

        const existingIncident = state.incidents.find(
          (incident) => incident.id === incidentId
        );

        const incidents = updateIncidentStatusRecord(
          state.incidents,
          incidentId,
          status
        );

        const statusChanged =
          existingIncident !== undefined &&
          existingIncident.status !== status;

        const metrics = {
          ...state.metrics,
          activeIncidents: countActiveIncidents(incidents),
        };

        const notifications = [...state.notifications];

        if (
          statusChanged &&
          state.settings.notifications.statusChanges
        ) {
          notifications.unshift(
            createNotification({
              title: "Incident status updated",
              message: `${existingIncident.title} is now ${status.toLowerCase()}.`,
              category: "incident",
              severity: existingIncident.severity,
              relatedId: incidentId,
            })
          );
        }

        const historicalSnapshots = statusChanged
          ? appendHistorySnapshot(
              state.historicalSnapshots,
              state.districts,
              metrics,
              state.simulationTime,
              "incident"
            )
          : state.historicalSnapshots;

        set({
          incidents,
          metrics,
          historicalSnapshots,
          notifications: notifications.slice(0, 100),
        });
      },

      addIncident: (input) => {
        const state = get();

        const district = state.districts.find(
          (item) => item.id === input.districtId
        );

        if (!district) {
          throw new Error("The selected district could not be found.");
        }

        const incidents = addIncidentRecord(
          state.incidents,
          district,
          {
            title: input.title,
            description: input.description,
            severity: input.severity,
            category: input.category,
            recommendations: input.recommendations,
          }
        );

        const createdIncident = incidents[0];

        const metrics = {
          ...state.metrics,
          activeIncidents: countActiveIncidents(incidents),
        };

        const notifications = [
          ...state.notifications,
        ];

        if (state.settings.notifications.incidentAlerts) {
          notifications.unshift(
            createNotification({
              title: "New incident registered",
              message: `${createdIncident.title} · ${district.name}`,
              category: "incident",
              severity: createdIncident.severity,
              relatedId: createdIncident.id,
            })
          );
        }

        const historicalSnapshots = appendHistorySnapshot(
          state.historicalSnapshots,
          state.districts,
          metrics,
          state.simulationTime,
          "incident"
        );

        set({
          incidents,
          metrics,
          historicalSnapshots,
          notifications: notifications.slice(0, 100),
        });
      },

      clearResolvedIncidents: () => {
        set((state) => {
          const incidents = state.incidents.filter(
            (incident) => incident.status !== "Resolved"
          );

          const incidentsChanged =
            incidents.length !== state.incidents.length;

          const metrics = {
            ...state.metrics,
            activeIncidents: countActiveIncidents(incidents),
          };

          const historicalSnapshots = incidentsChanged
            ? appendHistorySnapshot(
                state.historicalSnapshots,
                state.districts,
                metrics,
                state.simulationTime,
                "incident"
              )
            : state.historicalSnapshots;

          return {
            incidents,
            metrics,
            historicalSnapshots,
          };
        });
      },

      addNotification: (input) =>
        set((state) => ({
          notifications: [
            createNotification(input),
            ...state.notifications,
          ].slice(0, 100),
        })),

      markNotificationRead: (notificationId) =>
        set((state) => ({
          notifications: state.notifications.map(
            (notification) =>
              notification.id === notificationId
                ? { ...notification, read: true }
                : notification
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map(
            (notification) => ({
              ...notification,
              read: true,
            })
          ),
        })),

      clearNotifications: () =>
        set({
          notifications: [],
        }),

      updateSettings: (updates) =>
        set((state) => ({
          settings: mergeSettings(state.settings, updates),
        })),

      importPlatformData: (backup) => {
        if (!isPlatformBackup(backup)) {
          throw new Error(
            "Invalid backup file. Please select a valid MIRRORVERSE backup with complete and correctly formatted data."
          );
        }

        const data = backup.data;

        const importedDistricts = data.districts.map((district) => ({
          ...district,
          position: [
            district.position[0],
            district.position[1],
            district.position[2],
          ] as [number, number, number],
        }));

        const selectedDistrictId =
          data.selectedDistrictId &&
          importedDistricts.some(
            (district) => district.id === data.selectedDistrictId
          )
            ? data.selectedDistrictId
            : importedDistricts[0]?.id ?? null;

        const metrics: CityMetrics = {
          ...data.metrics,
          activeIncidents: countActiveIncidents(data.incidents),
        };

        const importedHistory = data.historicalSnapshots;

        const historicalSnapshots =
          importedHistory && importedHistory.length > 0
            ? importedHistory.slice(-MAX_HISTORY_SNAPSHOTS)
            : [
                createHistorySnapshot(
                  importedDistricts,
                  metrics,
                  data.simulationTime,
                  "baseline"
                ),
              ];

        set({
          districts: importedDistricts,
          metrics,
          selectedDistrictId,
          simulationStatus: data.simulationStatus,
          simulationTime: data.simulationTime,
          overlays: { ...data.overlays },
          scenarioHistory: data.scenarioHistory,
          latestScenario: data.latestScenario,
          historicalSnapshots,
          incidents: data.incidents,
          notifications: data.notifications,
          settings: mergeSettings(
            defaultPlatformSettings,
            data.settings
          ),
        });
      },
    }),
    {
      name: "mirrorverse-city-state",

      skipHydration: true,

      partialize: (state) => ({
        districts: state.districts,
        metrics: state.metrics,
        selectedDistrictId: state.selectedDistrictId,
        simulationStatus: state.simulationStatus,
        simulationTime: state.simulationTime,
        overlays: state.overlays,
        scenarioHistory: state.scenarioHistory,
        latestScenario: state.latestScenario,
        historicalSnapshots: state.historicalSnapshots,
        incidents: state.incidents,
        notifications: state.notifications,
        settings: state.settings,
      }),
    }
  )
);
