"use client";

import { create } from "zustand";
import type {
  Selection,
  Settings,
  SimSpeed,
  SimulationVariables,
  VariableKey,
} from "./types";
import { scenarioDraftSchema } from "./schemas";
import {
  advanceSession,
  applyVariables,
  cloneVariables,
  createInitialSession,
  makeActivity,
  sessionFromPersisted,
  setVariableValue,
  type SessionState,
} from "./session";
import type { PersistedSession, Scenario } from "./types";
import { computeSnapshot, evaluateIncidents } from "./simulation";
import { BASELINE_VARIABLES, presetScenarios } from "./presets";

export interface SimStore extends SessionState {
  ready: boolean;
  markReady: () => void;
  setVariable: (key: VariableKey, value: number) => void;
  setVariables: (variables: SimulationVariables, logMessage?: string) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setSpeed: (speed: SimSpeed) => void;
  advance: () => void;
  select: (selection: Selection | null) => void;
  acknowledgeIncident: (id: string) => void;
  resolveIncident: (id: string) => void;
  setReviewIndex: (index: number | null) => void;
  saveScenario: (input: {
    id: string | null;
    name: string;
    description: string;
    variables: SimulationVariables;
    presetId?: string | null;
  }) => { ok: true; id: string } | { ok: false; error: string };
  deleteScenario: (id: string) => void;
  duplicateScenario: (id: string) => { ok: true; id: string } | { ok: false; error: string };
  runScenario: (id: string) => { ok: true } | { ok: false; error: string };
  runWithVariables: (variables: SimulationVariables, scenarioId: string | null, label: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  requestCameraReset: () => void;
  resetDemoData: () => void;
  hydrate: (data: PersistedSession) => void;
  note: (message: string, tone?: "info" | "warning" | "critical" | "success") => void;
}

function withLog(
  state: SessionState,
  message: string,
  tone: "info" | "warning" | "critical" | "success" = "info",
): Pick<SessionState, "activity" | "activitySeq"> {
  const event = makeActivity(state.snapshot, message, tone, `act-${state.activitySeq}`);

  return {
    activity: [...state.activity, event].slice(-40),
    activitySeq: state.activitySeq + 1,
  };
}

export const useSim = create<SimStore>((set, get) => ({
  ...createInitialSession(),

  ready: false,

  markReady: () => set({ ready: true }),

  setVariable: (key, value) => {
    const state = get();
    set(applyVariables(state, setVariableValue(state.variables, key, value)));
  },

  setVariables: (variables, logMessage) => {
    set(applyVariables(get(), cloneVariables(variables), logMessage));
  },

  start: () => {
    const state = get();

    if (state.status === "running") return;

    const message =
      state.status === "paused" ? "Simulation resumed." : "Simulation started.";

    set({
      status: "running",
      reviewIndex: null,
      ...withLog(state, message, "success"),
    });
  },

  pause: () => {
    const state = get();

    if (state.status !== "running") return;

    set({
      status: "paused",
      ...withLog(state, "Simulation paused."),
    });
  },

  resume: () => {
    get().start();
  },

  reset: () => {
    const state = get();
    const snapshot = computeSnapshot(state.variables, 0);
    const { incidents, opened } = evaluateIncidents(snapshot, state.variables, []);

    let activitySeq = state.activitySeq;

    const additions = [
      makeActivity(snapshot, "Simulation reset to 06:00.", "info", `act-${activitySeq++}`),
      ...opened.map((incident) =>
        makeActivity(
          snapshot,
          `${incident.title} opened in ${incident.districtName}.`,
          incident.severity === "critical" || incident.severity === "high"
            ? "critical"
            : "warning",
          `act-${activitySeq++}`,
        ),
      ),
    ];

    set({
      status: "idle",
      tick: 0,
      snapshot,
      history: [snapshot],
      incidents,
      reviewIndex: null,
      activity: [...state.activity, ...additions].slice(-40),
      activitySeq,
    });
  },

  setSpeed: (speed) => {
    if (speed !== 1 && speed !== 2 && speed !== 5) return;

    const state = get();

    set({
      speed,
      ...withLog(state, `Simulation speed set to ${speed}x.`),
    });
  },

  advance: () => {
    const next = advanceSession(get());

    if (next) set(next);
  },

  select: (selection) => set({ selection }),

  acknowledgeIncident: (id) => {
    const state = get();
    const incident = state.incidents.find((item) => item.id === id);

    if (!incident || incident.status !== "open") return;

    set({
      incidents: state.incidents.map((item) =>
        item.id === id
          ? { ...item, status: "acknowledged", acknowledgedTick: state.tick }
          : item,
      ),
      ...withLog(state, `${incident.title} acknowledged.`, "info"),
    });
  },

  resolveIncident: (id) => {
    const state = get();
    const incident = state.incidents.find((item) => item.id === id);

    if (!incident || incident.status === "resolved") return;

    set({
      incidents: state.incidents.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "resolved",
              resolvedTick: state.tick,
              acknowledgedTick: item.acknowledgedTick ?? state.tick,
            }
          : item,
      ),
      ...withLog(state, `${incident.title} resolved.`, "success"),
    });
  },

  setReviewIndex: (index) => {
    const state = get();

    if (index == null) {
      set({ reviewIndex: null });
      return;
    }

    if (!state.history[index]) return;

    const paused =
      state.status === "running"
        ? withLog(state, "Simulation paused for timeline review.")
        : {};

    set({
      reviewIndex: index,
      status: state.status === "running" ? "paused" : state.status,
      ...paused,
    });
  },

  saveScenario: (input) => {
    const parsed = scenarioDraftSchema.safeParse({
      name: input.name,
      description: input.description,
      variables: input.variables,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Scenario could not be saved.",
      };
    }

    const state = get();
    const now = new Date().toISOString();

    const existing = input.id
      ? state.scenarios.find((scenario) => scenario.id === input.id)
      : undefined;

    const id = existing?.id ?? `scenario-${crypto.randomUUID()}`;

    const scenario: Scenario = {
      id,
      name: parsed.data.name,
      description: parsed.data.description,
      variables: parsed.data.variables,
      presetId: input.presetId ?? existing?.presetId ?? null,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const scenarios = existing
      ? state.scenarios.map((item) => (item.id === id ? scenario : item))
      : [scenario, ...state.scenarios];

    set({
      scenarios,
      activeScenarioId: id,
      ...withLog(
        state,
        existing
          ? `Scenario “${scenario.name}” updated.`
          : `Scenario “${scenario.name}” saved.`,
        "success",
      ),
    });

    return { ok: true, id };
  },

  deleteScenario: (id) => {
    const state = get();
    const scenario = state.scenarios.find((item) => item.id === id);

    if (!scenario) return;

    set({
      scenarios: state.scenarios.filter((item) => item.id !== id),
      activeScenarioId: state.activeScenarioId === id ? null : state.activeScenarioId,
      ...withLog(state, `Scenario “${scenario.name}” deleted.`),
    });
  },

  duplicateScenario: (id) => {
    const state = get();
    const scenario = state.scenarios.find((item) => item.id === id);

    if (!scenario) {
      return { ok: false, error: "Scenario not found." };
    }

    const now = new Date().toISOString();

    const copy: Scenario = {
      ...scenario,
      id: `scenario-${crypto.randomUUID()}`,
      name: `${scenario.name} copy`.slice(0, 80),
      presetId: null,
      variables: { ...scenario.variables },
      createdAt: now,
      updatedAt: now,
    };

    set({
      scenarios: [copy, ...state.scenarios],
      ...withLog(state, `Scenario “${copy.name}” created.`, "success"),
    });

    return { ok: true, id: copy.id };
  },

  runWithVariables: (variables, scenarioId, label) => {
    const state = get();
    const snapshot = computeSnapshot(variables, 0);
    const { incidents, opened } = evaluateIncidents(snapshot, variables, []);

    let activitySeq = state.activitySeq;

    const additions = [
      makeActivity(snapshot, `Running "${label}".`, "success", `act-${activitySeq++}`),
      ...opened.map((incident) =>
        makeActivity(
          snapshot,
          `${incident.title} opened in ${incident.districtName}.`,
          incident.severity === "critical" || incident.severity === "high"
            ? "critical"
            : "warning",
          `act-${activitySeq++}`,
        ),
      ),
    ];

    set({
      variables: { ...variables },
      tick: 0,
      snapshot,
      history: [snapshot],
      incidents,
      status: "running",
      reviewIndex: null,
      activeScenarioId: scenarioId,
      activity: [...state.activity, ...additions].slice(-40),
      activitySeq,
    });
  },

  runScenario: (id) => {
    const state = get();
    const scenario = state.scenarios.find((item) => item.id === id);

    if (!scenario) {
      return { ok: false, error: "Scenario not found." };
    }

    const snapshot = computeSnapshot(scenario.variables, 0);
    const { incidents, opened } = evaluateIncidents(
      snapshot,
      scenario.variables,
      [],
    );

    let activitySeq = state.activitySeq;

    const additions = [
      makeActivity(
        snapshot,
        `Running “${scenario.name}”.`,
        "success",
        `act-${activitySeq++}`,
      ),
      ...opened.map((incident) =>
        makeActivity(
          snapshot,
          `${incident.title} opened in ${incident.districtName}.`,
          incident.severity === "critical" || incident.severity === "high"
            ? "critical"
            : "warning",
          `act-${activitySeq++}`,
        ),
      ),
    ];

    set({
      variables: { ...scenario.variables },
      tick: 0,
      snapshot,
      history: [snapshot],
      incidents,
      status: "running",
      reviewIndex: null,
      activeScenarioId: scenario.id,
      activity: [...state.activity, ...additions].slice(-40),
      activitySeq,
    });

    return { ok: true };
  },

  updateSettings: (patch) => {
    set({
      settings: {
        ...get().settings,
        ...patch,
      },
    });
  },

  requestCameraReset: () => {
    set({
      cameraResetToken: get().cameraResetToken + 1,
    });
  },

  resetDemoData: () => {
    const fresh = createInitialSession();

    set({
      ...fresh,
      cameraResetToken: get().cameraResetToken + 1,
      activity: [
        ...fresh.activity,
        makeActivity(
          fresh.snapshot,
          "Demo data reset.",
          "warning",
          "act-reset-demo",
        ),
      ],
      activitySeq: fresh.activitySeq + 1,
    });
  },

  hydrate: (data) => {
    const cameraResetToken = get().cameraResetToken;

    set({
      ...sessionFromPersisted(data),
      cameraResetToken,
    });
  },

  note: (message, tone = "info") => {
    const state = get();
    set(withLog(state, message, tone));
  },
}));

export function selectDisplay(state: SimStore) {
  if (state.reviewIndex != null && state.history[state.reviewIndex]) {
    return state.history[state.reviewIndex];
  }

  return state.snapshot;
}

export function selectActiveScenario(state: SimStore): Scenario | null {
  return (
    state.scenarios.find(
      (scenario) => scenario.id === state.activeScenarioId,
    ) ?? null
  );
}

export function selectOpenIncidentCount(state: SimStore): number {
  return state.incidents.filter(
    (incident) => incident.status !== "resolved",
  ).length;
}

export { BASELINE_VARIABLES, presetScenarios };