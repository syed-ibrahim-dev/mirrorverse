import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BASELINE_VARIABLES, SCENARIO_PRESETS } from "./presets.ts";
import {
  computeEmergencyPressure,
  computeEnergyLoad,
  computeEnvironmentalRisk,
  computeSnapshot,
  computeTrafficPressure,
  evaluateIncidents,
} from "./simulation.ts";
import type { SimulationVariables } from "./types.ts";

const MINUTE = 6 * 60;

function withVars(patch: Partial<SimulationVariables>): SimulationVariables {
  return { ...BASELINE_VARIABLES, ...patch };
}

describe("simulation formulas", () => {
  it("repeats the same snapshot for the same inputs and tick", () => {
    const a = computeSnapshot(SCENARIO_PRESETS[4].variables, 37);
    const b = computeSnapshot(SCENARIO_PRESETS[4].variables, 37);
    assert.deepEqual(a, b);
  });

  it("keeps city metrics inside 0 to 100", () => {
    const extremes: SimulationVariables[] = [
      {
        trafficDensity: 0,
        rainIntensity: 0,
        energyDemand: 0,
        populationDensity: 0,
        infrastructureCapacity: 100,
        emergencyActivity: 0,
      },
      {
        trafficDensity: 100,
        rainIntensity: 100,
        energyDemand: 100,
        populationDensity: 100,
        infrastructureCapacity: 0,
        emergencyActivity: 100,
      },
      ...SCENARIO_PRESETS.map((preset) => preset.variables),
    ];
    for (const variables of extremes) {
      for (const tick of [0, 120, 800]) {
        const snapshot = computeSnapshot(variables, tick);
        for (const value of [
          snapshot.cityHealth,
          snapshot.trafficPressure,
          snapshot.trafficFlow,
          snapshot.energyLoad,
          snapshot.environmentalRisk,
          snapshot.emergencyPressure,
        ]) {
          assert.ok(value >= 0 && value <= 100, `${value} out of range`);
        }
      }
    }
  });

  it("raises traffic pressure when traffic density rises", () => {
    const low = computeTrafficPressure(withVars({ trafficDensity: 10 }), MINUTE, 0);
    const high = computeTrafficPressure(withVars({ trafficDensity: 90 }), MINUTE, 0);
    assert.ok(high > low);
  });

  it("raises energy load when energy demand rises", () => {
    const low = computeEnergyLoad(withVars({ energyDemand: 15 }), MINUTE, 0);
    const high = computeEnergyLoad(withVars({ energyDemand: 95 }), MINUTE, 0);
    assert.ok(high > low);
  });

  it("raises environmental risk when rain rises", () => {
    const low = computeEnvironmentalRisk(withVars({ rainIntensity: 5 }), MINUTE, 0);
    const high = computeEnvironmentalRisk(withVars({ rainIntensity: 95 }), MINUTE, 0);
    assert.ok(high > low);
  });

  it("raises emergency pressure when emergency activity rises", () => {
    const low = computeEmergencyPressure(withVars({ emergencyActivity: 5 }), MINUTE, 0);
    const high = computeEmergencyPressure(withVars({ emergencyActivity: 95 }), MINUTE, 0);
    assert.ok(high > low);
  });

  it("lowers city health when infrastructure capacity falls", () => {
    const strong = computeSnapshot(withVars({ infrastructureCapacity: 90 }), 0);
    const weak = computeSnapshot(withVars({ infrastructureCapacity: 20 }), 0);
    assert.ok(weak.cityHealth < strong.cityHealth);
  });

  it("scores the stress test below normal operations", () => {
    const normal = computeSnapshot(SCENARIO_PRESETS[0].variables, 0);
    const stress = computeSnapshot(SCENARIO_PRESETS[6].variables, 0);
    assert.ok(stress.cityHealth < normal.cityHealth);
    assert.ok(stress.trafficPressure > normal.trafficPressure);
    assert.ok(stress.energyLoad > normal.energyLoad);
  });

  it("moves traffic pressure across the morning peak", () => {
    const atDawn = computeTrafficPressure(BASELINE_VARIABLES, 6 * 60, 0);
    const atPeak = computeTrafficPressure(BASELINE_VARIABLES, 8 * 60, 120);
    assert.ok(atPeak > atDawn);
  });
});

describe("incidents", () => {
  it("leaves normal operations clear at 06:00", () => {
    const snapshot = computeSnapshot(SCENARIO_PRESETS[0].variables, 0);
    const { incidents } = evaluateIncidents(snapshot, SCENARIO_PRESETS[0].variables, []);
    assert.equal(incidents.length, 0);
  });

  it("opens congestion for rush hour and keeps the id stable", () => {
    const variables = SCENARIO_PRESETS[1].variables;
    const snapshot = computeSnapshot(variables, 0);
    const first = evaluateIncidents(snapshot, variables, []);
    const second = evaluateIncidents(snapshot, variables, first.incidents);
    assert.ok(first.incidents.some((incident) => incident.type === "traffic_congestion"));
    assert.equal(second.opened.length, 0);
    assert.equal(second.incidents.length, first.incidents.length);
  });

  it("opens rainfall, energy, closure, and emergency incidents on their presets", () => {
    const expectType = (presetIndex: number, type: string) => {
      const variables = SCENARIO_PRESETS[presetIndex].variables;
      const snapshot = computeSnapshot(variables, 0);
      const { incidents } = evaluateIncidents(snapshot, variables, []);
      assert.ok(
        incidents.some((incident) => incident.type === type),
        `${SCENARIO_PRESETS[presetIndex].name} should open ${type}`,
      );
    };
    expectType(2, "heavy_rainfall");
    expectType(3, "energy_overload");
    expectType(4, "road_blockage");
    expectType(5, "emergency_response");
  });

  it("opens several incidents for the combined stress test", () => {
    const variables = SCENARIO_PRESETS[6].variables;
    const snapshot = computeSnapshot(variables, 0);
    const { incidents } = evaluateIncidents(snapshot, variables, []);
    assert.ok(incidents.length >= 4);
    const ids = incidents.map((incident) => incident.id);
    assert.equal(new Set(ids).size, ids.length);
  });
});
