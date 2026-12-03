
import type {
  ActivityEvent,
  PersistedSession,
  Selection,
  Settings,
  SimSpeed,
  SimulationStatus,
  SimulationVariables,
  VariableKey,
} from "./types";
import { BASELINE_VARIABLES, presetScenarios } from "./presets";
import { computeSnapshot, evaluateIncidents } from "./simulation";

export const STORAGE_KEY = "mirrorverse.v1";

export const DEFAULT_SETTINGS: Settings = {
  defaultSpeed: 1,
  defaultView: "overview",
  showTraffic: true,
  showWeather: true,
  showLabels: true,
  showIncidents: true,
  showVehicles: true,
  reducedMotion: false,
  showEnvironment: true,
  showActivity: true,
  compactDashboard: false,
};

export function createInitialSession() {
  const variables = { ...BASELINE_VARIABLES };
  const snapshot = computeSnapshot(variables, 0);
  const evaluated = evaluateIncidents(snapshot, variables, []);
  const activity: ActivityEvent[] = [
    makeActivity(snapshot, "Neo Meridian baseline established.", "info", "boot"),
  ];

  return {
    status: "idle" as SimulationStatus,
    speed: 1 as SimSpeed,
    tick: 0,
    variables,
    snapshot,
    history: [snapshot],
    incidents: evaluated.incidents,
    activity,
    scenarios: presetScenarios(),
    activeScenarioId: "preset-normal-operations" as string | null,
    selection: null as Selection | null,
    reviewIndex: null as number | null,
    settings: { ...DEFAULT_SETTINGS },
    cameraResetToken: 0,
    activitySeq: 1,
  };
}

export function makeActivity(
  snapshot: { tick: number; totalMinutes: number; clock: string },
  message: string,
  tone: ActivityEvent["tone"],
  id: string,
): ActivityEvent {
  return {
    id,
    tick: snapshot.tick,
    totalMinutes: snapshot.totalMinutes,
    clock: snapshot.clock,
    message,
    tone,
  };
}

export type SessionState = ReturnType<typeof createInitialSession>;

export function applyVariables(
  state: SessionState,
  variables: SimulationVariables,
  logMessage?: string,
): Pick<SessionState, "variables" | "snapshot" | "history" | "incidents" | "activity" | "activitySeq" | "reviewIndex"> {
  const snapshot = computeSnapshot(variables, state.tick);
  const { incidents, opened } = evaluateIncidents(snapshot, variables, state.incidents);

  let activity = state.activity;
  let activitySeq = state.activitySeq;

  const additions: ActivityEvent[] = [];

  if (logMessage) {
    additions.push(makeActivity(snapshot, logMessage, "info", `act-${activitySeq++}`));
  }

  for (const incident of opened) {
    additions.push(
      makeActivity(
        snapshot,
        `${incident.title} opened in ${incident.districtName}.`,
        incident.severity === "critical" || incident.severity === "high" ? "critical" : "warning",
        `act-${activitySeq++}`,
      ),
    );
  }

  if (additions.length > 0) {
    activity = [...activity, ...additions].slice(-40);
  }

  const history =
    state.history.length > 0 && state.history[state.history.length - 1].tick === snapshot.tick
      ? [...state.history.slice(0, -1), snapshot]
      : [...state.history, snapshot].slice(-120);

  return {
    variables,
    snapshot,
    history,
    incidents,
    activity,
    activitySeq,
    reviewIndex: null,
  };
}

export function advanceSession(state: SessionState): Partial<SessionState> | null {
  if (state.status !== "running" || state.reviewIndex != null) return null;

  const tick = state.tick + 1;
  const snapshot = computeSnapshot(state.variables, tick);
  const { incidents, opened } = evaluateIncidents(snapshot, state.variables, state.incidents);

  let activity = state.activity;
  let activitySeq = state.activitySeq;

  if (opened.length > 0) {
    const additions = opened.map((incident) =>
      makeActivity(
        snapshot,
        `${incident.title} opened in ${incident.districtName}.`,
        incident.severity === "critical" || incident.severity === "high" ? "critical" : "warning",
        `act-${activitySeq++}`,
      ),
    );

    activity = [...activity, ...additions].slice(-40);
  }

  return {
    tick,
    snapshot,
    incidents,
    activity,
    activitySeq,
    history: [...state.history, snapshot].slice(-120),
  };
}

export function sessionFromPersisted(data: PersistedSession): SessionState {
  const base = createInitialSession();
  const snapshot = computeSnapshot(data.variables, data.tick);
  const { incidents } = evaluateIncidents(snapshot, data.variables, data.incidents);

  const last = data.history[data.history.length - 1];

  const history =
    last && last.tick === data.tick
      ? [...data.history.slice(0, -1), snapshot].slice(-120)
      : [snapshot];

  const status: SimulationStatus = data.status === "running" ? "paused" : data.status;

  let activity = data.activity.slice(-40);
  let activitySeq = base.activitySeq + activity.length + 1;

  if (data.status === "running") {
    activity = [
      ...activity,
      makeActivity(snapshot, "Session restored and paused.", "info", `act-${activitySeq++}`),
    ].slice(-40);
  }

  return {
    ...base,
    settings: data.settings,
    scenarios: data.scenarios.length > 0 ? data.scenarios : presetScenarios(),
    variables: data.variables,
    tick: data.tick,
    incidents,
    history,
    activity,
    activeScenarioId: data.activeScenarioId,
    status,
    speed: data.speed,
    snapshot,
    activitySeq,
    reviewIndex: null,
    selection: null,
  };
}

export function pickPersisted(state: SessionState): PersistedSession {
  return {
    version: 1,
    settings: state.settings,
    scenarios: state.scenarios,
    variables: state.variables,
    tick: state.tick,
    incidents: state.incidents,
    history: state.history,
    activity: state.activity,
    activeScenarioId: state.activeScenarioId,
    status: state.status,
    speed: state.speed,
  };
}

export function cloneVariables(variables: SimulationVariables): SimulationVariables {
  return { ...variables };
}

export function setVariableValue(
  variables: SimulationVariables,
  key: VariableKey,
  value: number,
): SimulationVariables {
  return { ...variables, [key]: clampVariable(value) };
}

export function clampVariable(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}
