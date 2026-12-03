
import type {
  CityHistorySnapshot,
  CityMetrics,
  CityScenario,
  District,
  OverlayState,
  SimulationStatus,
} from "@/types/city";

import type {
  CityIncident,
  IncidentSeverity,
} from "@/types/incidents";

export type NotificationCategory =
  | "incident"
  | "scenario"
  | "system";

export type PlatformNotification = {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  severity: IncidentSeverity | "Info";
  createdAt: string;
  read: boolean;
  relatedId?: string;
};

export type PlatformSettings = {
  notifications: {
    incidentAlerts: boolean;
    scenarioUpdates: boolean;
    statusChanges: boolean;
  };
  display: {
    compactMode: boolean;
    animations: boolean;
  };
  simulation: {
    confirmBeforeReset: boolean;
  };
};

export type PlatformBackup = {
  format: "MIRRORVERSE_BACKUP";
  version: 1;
  exportedAt: string;
  data: {
    districts: District[];
    metrics: CityMetrics;
    selectedDistrictId: string | null;
    simulationStatus: SimulationStatus;
    simulationTime: number;
    overlays: OverlayState;
    scenarioHistory: CityScenario[];
    latestScenario: CityScenario | null;
    incidents: CityIncident[];
    notifications: PlatformNotification[];
    settings: PlatformSettings;

    // Optional for compatibility with existing version-1 backups.
    historicalSnapshots?: CityHistorySnapshot[];
  };
};

export const defaultPlatformSettings: PlatformSettings = {
  notifications: {
    incidentAlerts: true,
    scenarioUpdates: true,
    statusChanges: true,
  },
  display: {
    compactMode: false,
    animations: true,
  },
  simulation: {
    confirmBeforeReset: true,
  },
};
