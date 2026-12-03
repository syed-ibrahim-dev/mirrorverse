export type IncidentSeverity =
  | "Critical"
  | "High"
  | "Medium"
  | "Low";

export type IncidentStatus =
  | "Open"
  | "Investigating"
  | "Resolved";

export type IncidentEvent = {
  id: string;
  message: string;
  timestamp: string;
  type: "created" | "status" | "updated";
};

export type CityIncident = {
  id: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  category: string;
  districtId: string;
  districtName: string;
  source: string;
  createdAt: string;
  updatedAt: string;
  recommendations: string[];
  timeline: IncidentEvent[];
};