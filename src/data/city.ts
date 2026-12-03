
import type { District, CityMetrics } from "@/types/city";

export const initialDistricts: District[] = [
  {
    id: "central",
    name: "Central District",
    population: 185000,
    vehicles: 8200,
    energy: 22.4,
    health: 94,
    congestion: 32,
    status: "normal",
    position: [0, 0, 0],
  },
  {
    id: "financial",
    name: "Financial Quarter",
    population: 92000,
    vehicles: 5600,
    energy: 18.6,
    health: 96,
    congestion: 24,
    status: "normal",
    position: [12, 0, -12],
  },
  {
    id: "residential",
    name: "Residential Zone",
    population: 245000,
    vehicles: 6100,
    energy: 14.2,
    health: 91,
    congestion: 42,
    status: "warning",
    position: [-12, 0, -12],
  },
  {
    id: "industrial",
    name: "Industrial Sector",
    population: 68000,
    vehicles: 3200,
    energy: 12.8,
    health: 88,
    congestion: 51,
    status: "warning",
    position: [12, 0, 12],
  },
  {
    id: "innovation",
    name: "Innovation Park",
    population: 74000,
    vehicles: 1750,
    energy: 4.4,
    health: 98,
    congestion: 18,
    status: "normal",
    position: [-12, 0, 12],
  },
];

export const initialMetrics: CityMetrics = {
  health: 94.2,
  activeVehicles: 24850,
  energyLoad: 72.4,
  activeIncidents: 3,
  congestion: 34,
};
