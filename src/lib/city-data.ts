import type { DistrictId } from "./types";

export interface DistrictPlot {
  id: DistrictId;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  accent: string;
}

export interface CityObject {
  id: string;
  name: string;
  kind: "building" | "park" | "hospital" | "fireStation" | "emergency";
  districtId: DistrictId;
  position: [number, number, number];
  size: [number, number, number];
  accent: string;
  detail: string;
}

export interface RoadSegment {
  id: string;
  districtId: DistrictId | "city";
  position: [number, number, number];
  size: [number, number, number];
}

export interface TreePoint {
  position: [number, number, number];
  scale: number;
}

export const CAMERA_VIEWS = {
  overview: { position: [62, 48, 64] as [number, number, number], target: [0, 0, 0] as [number, number, number] },
  downtown: { position: [22, 16, 24] as [number, number, number], target: [0, 3, 0] as [number, number, number] },
  aerial: { position: [0.2, 86, 18] as [number, number, number], target: [0, 0, 0] as [number, number, number] },
};

export const PLOTS: DistrictPlot[] = [
  {
    id: "downtown",
    name: "Downtown",
    x: 0,
    z: 0,
    width: 24,
    depth: 24,
    accent: "#28D7F2",
  },
  {
    id: "residential",
    name: "Residential",
    x: 0,
    z: -30,
    width: 24,
    depth: 22,
    accent: "#8B72FF",
  },
  {
    id: "industrial",
    name: "Industrial",
    x: 30,
    z: 0,
    width: 22,
    depth: 24,
    accent: "#FFB547",
  },
  {
    id: "techPark",
    name: "Technology Park",
    x: -30,
    z: 0,
    width: 22,
    depth: 24,
    accent: "#7AE1FF",
  },
  {
    id: "green",
    name: "Green District",
    x: 0,
    z: 30,
    width: 24,
    depth: 22,
    accent: "#3DDC97",
  },
];

const DOWNTOWN_NAMES = [
  "Meridian Tower",
  "Ledger House",
  "Civic Spire",
  "North Exchange",
  "Atlas Court",
  "Helio Annex",
  "Vantage House",
  "Quay Offices",
  "Sable Point",
  "Aperture Hall",
  "Kinetic Tower",
  "Harbour Line",
  "Orion Suites",
  "Central Archive",
  "Lumen Court",
  "West Span",
  "Pivot House",
  "Glass Meridian",
  "Ninth Avenue",
  "Signal House",
  "Copper Lane",
  "Alto Rooms",
  "Field & Co",
  "Plaza Edge",
];

function hash(index: number): number {
  let x = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function plotById(id: DistrictId): DistrictPlot {
  const plot = PLOTS.find((item) => item.id === id);
  if (!plot) throw new Error(`Unknown district ${id}`);
  return plot;
}

function buildingsFor(districtId: DistrictId, height: (n: number) => number, footprint: number): CityObject[] {
  const plot = plotById(districtId);
  const objects: CityObject[] = [];
  let nameIndex = 0;
  const span = districtId === "downtown" ? 2 : 1;
  for (let ix = -span; ix <= span; ix += 1) {
    for (let iz = -span; iz <= span; iz += 1) {
      if (districtId === "downtown" && ix === 0 && iz === 0) continue;
      if (districtId === "downtown" && ix >= 2 && iz >= 2) continue;
      const x = plot.x + ix * (span === 2 ? 4 : 5.2);
      const z = plot.z + iz * (span === 2 ? 4 : 5.2);
      if (districtId === "residential" && x > 3 && z < -28) continue;
      const seed = hash(ix * 17 + iz * 31 + districtId.length * 13 + 4);
      const width = footprint * (0.82 + hash(ix + 3) * 0.3);
      const depth = footprint * (0.82 + hash(iz + 8) * 0.28);
      const h = height(seed);
      const name =
        districtId === "downtown"
          ? DOWNTOWN_NAMES[nameIndex] ?? `Downtown Block ${nameIndex + 1}`
          : `${plot.name} Block ${nameIndex + 1}`;
      nameIndex += 1;
      objects.push({
        id: `${districtId}-b-${ix}-${iz}`,
        name,
        kind: "building",
        districtId,
        position: [x, h / 2, z],
        size: [Number(width.toFixed(2)), Number(h.toFixed(2)), Number(depth.toFixed(2))],
        accent: plot.accent,
        detail: `${h.toFixed(0)} storey-equivalent massing in ${plot.name}.`,
      });
    }
  }
  return objects;
}

const generated: CityObject[] = [
  ...buildingsFor("downtown", (n) => (n > 0.72 ? 18 + n * 16 : 7 + n * 12), 2.7),
  ...buildingsFor("residential", (n) => 2.2 + n * 5.5, 3.1),
  ...buildingsFor("industrial", (n) => 3 + n * 6.5, 4.2),
  ...buildingsFor("techPark", (n) => 3.5 + n * 9, 3.4),
  ...buildingsFor("green", (n) => 1.4 + n * 2.2, 3.6),
];

const landmarks: CityObject[] = [
  {
    id: "hospital",
    name: "Meridian General Hospital",
    kind: "hospital",
    districtId: "residential",
    position: [7, 2.1, -32],
    size: [6.2, 4.2, 4.4],
    accent: "#28D7F2",
    detail: "Acute care campus serving the residential north and downtown response routes.",
  },
  {
    id: "fire-station",
    name: "Station 1 Firehouse",
    kind: "fireStation",
    districtId: "downtown",
    position: [9.2, 1.6, 8.4],
    size: [5.4, 3.2, 4.2],
    accent: "#FF5263",
    detail: "Primary fire and rescue house on the southeast downtown edge.",
  },
  {
    id: "green-park",
    name: "Canopy Park",
    kind: "park",
    districtId: "green",
    position: [0, 0.05, 30],
    size: [16, 0.08, 14],
    accent: "#3DDC97",
    detail: "Central parkland and stormwater basin for the Green District.",
  },
  {
    id: "residential-park",
    name: "North Lawn",
    kind: "park",
    districtId: "residential",
    position: [-7.2, 0.05, -36],
    size: [6.5, 0.08, 5],
    accent: "#3DDC97",
    detail: "Neighbourhood park west of the hospital campus.",
  },
  {
    id: "beacon-hospital",
    name: "Hospital response beacon",
    kind: "emergency",
    districtId: "residential",
    position: [7, 4.6, -32],
    size: [0.28, 1.1, 0.28],
    accent: "#FF5263",
    detail: "Emergency marker for medical approach lanes.",
  },
  {
    id: "beacon-fire",
    name: "Firehouse response beacon",
    kind: "emergency",
    districtId: "downtown",
    position: [9.2, 3.5, 8.4],
    size: [0.28, 1.1, 0.28],
    accent: "#FF5263",
    detail: "Emergency marker for Station 1.",
  },
  {
    id: "beacon-plaza",
    name: "Plaza response beacon",
    kind: "emergency",
    districtId: "downtown",
    position: [0, 1.3, 0],
    size: [0.28, 2.4, 0.28],
    accent: "#FFB547",
    detail: "Civic plaza marker used when downtown incidents are active.",
  },
];

export const CITY_OBJECTS: CityObject[] = [...generated, ...landmarks];

export const ROADS: RoadSegment[] = [
  { id: "arterial-n", districtId: "city", position: [0, 0.04, -15.6], size: [92, 0.06, 3.3] },
  { id: "arterial-s", districtId: "city", position: [0, 0.04, 15.6], size: [92, 0.06, 3.3] },
  { id: "arterial-w", districtId: "city", position: [-15.6, 0.04, 0], size: [3.3, 0.06, 92] },
  { id: "arterial-e", districtId: "city", position: [15.6, 0.04, 0], size: [3.3, 0.06, 92] },
  { id: "ring-n", districtId: "city", position: [0, 0.03, -43], size: [90, 0.05, 2.2] },
  { id: "ring-s", districtId: "city", position: [0, 0.03, 43], size: [90, 0.05, 2.2] },
  { id: "ring-w", districtId: "city", position: [-43, 0.03, 0], size: [2.2, 0.05, 90] },
  { id: "ring-e", districtId: "city", position: [43, 0.03, 0], size: [2.2, 0.05, 90] },
  { id: "dt-x", districtId: "downtown", position: [0, 0.05, 0], size: [18, 0.05, 1.6] },
  { id: "dt-z", districtId: "downtown", position: [0, 0.05, 0], size: [1.6, 0.05, 18] },
  { id: "res-x", districtId: "residential", position: [0, 0.05, -30], size: [16, 0.05, 1.4] },
  { id: "ind-z", districtId: "industrial", position: [30, 0.05, 0], size: [1.5, 0.05, 16] },
  { id: "tech-z", districtId: "techPark", position: [-30, 0.05, 0], size: [1.5, 0.05, 16] },
  { id: "green-x", districtId: "green", position: [0, 0.05, 30], size: [14, 0.04, 1.2] },
];

export const INTERSECTIONS: RoadSegment[] = [
  { id: "ix-nw", districtId: "city", position: [-15.6, 0.07, -15.6], size: [4.2, 0.05, 4.2] },
  { id: "ix-ne", districtId: "city", position: [15.6, 0.07, -15.6], size: [4.2, 0.05, 4.2] },
  { id: "ix-sw", districtId: "city", position: [-15.6, 0.07, 15.6], size: [4.2, 0.05, 4.2] },
  { id: "ix-se", districtId: "city", position: [15.6, 0.07, 15.6], size: [4.2, 0.05, 4.2] },
  { id: "ix-plaza", districtId: "downtown", position: [0, 0.06, 0], size: [3.4, 0.05, 3.4] },
];

export const LANES: { from: [number, number, number]; to: [number, number, number] }[] = [
  { from: [-44, 0.32, -16.7], to: [44, 0.32, -16.7] },
  { from: [44, 0.32, 14.5], to: [-44, 0.32, 14.5] },
  { from: [-16.8, 0.32, 42], to: [-16.8, 0.32, -42] },
  { from: [16.8, 0.32, -42], to: [16.8, 0.32, 42] },
];

function treesIn(originX: number, originZ: number, count: number, spread: number, salt: number): TreePoint[] {
  const points: TreePoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = originX + (hash(i + salt) - 0.5) * spread;
    const z = originZ + (hash(i + salt + 20) - 0.5) * spread;
    points.push({ position: [x, 0, z], scale: 0.7 + hash(i + salt + 40) * 0.8 });
  }
  return points;
}

export const TREES: TreePoint[] = [
  ...treesIn(0, 30, 18, 12, 11),
  ...treesIn(-7.2, -36, 6, 4.5, 29),
];

export function getCityObject(id: string): CityObject | undefined {
  return CITY_OBJECTS.find((object) => object.id === id);
}

export function getPlot(id: DistrictId): DistrictPlot {
  return plotById(id);
}
