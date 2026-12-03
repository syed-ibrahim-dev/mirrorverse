
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Filter,
  History,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  XCircle,
} from "lucide-react";

import { useCityStore } from "@/store/use-city-store";

import type {
  CityIncident,
  IncidentSeverity,
  IncidentStatus,
} from "@/types/incidents";

const severityColors: Record<IncidentSeverity, string> = {
  Critical: "#ff647c",
  High: "#ff874d",
  Medium: "#ffbe5c",
  Low: "#35d6a0",
};

const severityBackgrounds: Record<IncidentSeverity, string> = {
  Critical: "rgba(255, 100, 124, 0.11)",
  High: "rgba(255, 135, 77, 0.11)",
  Medium: "rgba(255, 190, 92, 0.11)",
  Low: "rgba(53, 214, 160, 0.11)",
};

const statusColors: Record<IncidentStatus, string> = {
  Open: "#ff647c",
  Investigating: "#ffbe5c",
  Resolved: "#35d6a0",
};

const severityPriority: Record<IncidentSeverity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const severityIcons: Record<
  IncidentSeverity,
  typeof Activity
> = {
  Critical: Siren,
  High: AlertTriangle,
  Medium: ShieldAlert,
  Low: ShieldCheck,
};

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTimelineIcon(type: string) {
  if (type === "created") return AlertTriangle;
  if (type === "status") return CheckCircle2;
  return Activity;
}

export default function IncidentCenter() {
  const incidents = useCityStore((state) => state.incidents);
  const districts = useCityStore((state) => state.districts);

  const updateIncidentStatus = useCityStore(
    (state) => state.updateIncidentStatus
  );

  const clearResolvedIncidents = useCityStore(
    (state) => state.clearResolvedIncidents
  );

  const setSelectedDistrict = useCityStore(
    (state) => state.setSelectedDistrict
  );

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [selectedIncidentId, setSelectedIncidentId] =
    useState<string | null>(null);

  const activeCount = incidents.filter(
    (incident) => incident.status !== "Resolved"
  ).length;

  const openCount = incidents.filter(
    (incident) => incident.status === "Open"
  ).length;

  const investigatingCount = incidents.filter(
    (incident) => incident.status === "Investigating"
  ).length;

  const resolvedCount = incidents.filter(
    (incident) => incident.status === "Resolved"
  ).length;

  const criticalCount = incidents.filter(
    (incident) =>
      incident.severity === "Critical" &&
      incident.status !== "Resolved"
  ).length;

  const filteredIncidents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return incidents
      .filter((incident) => {
        const matchesSearch =
          !query ||
          incident.title.toLowerCase().includes(query) ||
          incident.description.toLowerCase().includes(query) ||
          incident.districtName.toLowerCase().includes(query) ||
          incident.category.toLowerCase().includes(query) ||
          incident.source.toLowerCase().includes(query);

        const matchesSeverity =
          severityFilter === "All" ||
          incident.severity === severityFilter;

        const matchesStatus =
          statusFilter === "All" ||
          incident.status === statusFilter;

        const matchesDistrict =
          districtFilter === "All" ||
          incident.districtId === districtFilter;

        return (
          matchesSearch &&
          matchesSeverity &&
          matchesStatus &&
          matchesDistrict
        );
      })
      .sort((a, b) => {
        if (a.status === "Resolved" && b.status !== "Resolved") {
          return 1;
        }

        if (a.status !== "Resolved" && b.status === "Resolved") {
          return -1;
        }

        const severityDifference =
          severityPriority[a.severity] -
          severityPriority[b.severity];

        if (severityDifference !== 0) {
          return severityDifference;
        }

        return (
          new Date(b.updatedAt).getTime() -
          new Date(a.updatedAt).getTime()
        );
      });
  }, [
    incidents,
    search,
    severityFilter,
    statusFilter,
    districtFilter,
  ]);

  const selectedIncident =
    filteredIncidents.find(
      (incident) => incident.id === selectedIncidentId
    ) ??
    filteredIncidents[0] ??
    null;

  /**
   * Keep the selected district synchronized with the incident.
   * The Digital Twin reads this shared store selection.
   */
  const handleIncidentSelect = (incident: CityIncident) => {
    setSelectedIncidentId(incident.id);
    setSelectedDistrict(incident.districtId);
  };

  const handleStatusChange = (
    incident: CityIncident,
    status: IncidentStatus
  ) => {
    updateIncidentStatus(incident.id, status);
    setSelectedIncidentId(incident.id);
    setSelectedDistrict(incident.districtId);
  };

  const resetFilters = () => {
    setSearch("");
    setSeverityFilter("All");
    setStatusFilter("All");
    setDistrictFilter("All");
  };

  return (
    <div className="content incident-center-page">
      <style>{`
        .incident-center-page {
          --inc-panel: #111d32;
          --inc-border: #24344b;
          --inc-text: #f3f7ff;
          --inc-muted: #91a5c5;
          --inc-cyan: #55dfff;
          color: var(--inc-text);
        }

        .inc-demo-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          border: 1px solid rgba(85, 223, 255, 0.15);
          background: rgba(85, 223, 255, 0.045);
          border-radius: 10px;
          margin-bottom: 17px;
        }

        .inc-demo-banner svg {
          color: var(--inc-cyan);
          flex: 0 0 auto;
        }

        .inc-demo-banner p {
          color: var(--inc-muted);
          font-size: 10px;
          line-height: 1.6;
          margin: 0;
        }

        .inc-demo-banner strong {
          color: var(--inc-text);
        }

        .inc-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 18px;
        }

        .inc-kpi {
          padding: 15px;
          background: #101b2e;
          border: 1px solid var(--inc-border);
          border-radius: 12px;
          min-width: 0;
        }

        .inc-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 7px;
        }

        .inc-kpi-top span {
          color: var(--inc-muted);
          font-size: 9px;
          font-weight: 750;
          letter-spacing: 0.065em;
        }

        .inc-kpi-icon {
          width: 29px;
          height: 29px;
          display: grid;
          place-items: center;
          border-radius: 9px;
        }

        .inc-kpi strong {
          display: block;
          margin-top: 12px;
          font-size: 26px;
          letter-spacing: -0.04em;
        }

        .inc-kpi small {
          display: block;
          margin-top: 4px;
          color: var(--inc-muted);
          font-size: 10px;
        }

        .inc-workspace {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(330px, 0.95fr);
          gap: 14px;
          align-items: start;
        }

        .inc-panel {
          min-width: 0;
          background: linear-gradient(145deg, #111d32, #0e192b);
          border: 1px solid var(--inc-border);
          border-radius: 13px;
          padding: 17px;
        }

        .inc-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 15px;
        }

        .inc-panel-heading h2 {
          font-size: 11px;
          letter-spacing: 0.075em;
          margin: 0;
        }

        .inc-panel-heading p {
          color: var(--inc-muted);
          font-size: 10px;
          margin: 5px 0 0;
        }

        .inc-panel-count {
          color: var(--inc-cyan);
          background: rgba(85, 223, 255, 0.09);
          border-radius: 6px;
          padding: 5px 8px;
          font-size: 9px;
          font-weight: 750;
          white-space: nowrap;
        }

        .inc-filter-area {
          display: flex;
          flex-direction: column;
          gap: 9px;
          margin-bottom: 14px;
        }

        .inc-search-wrap {
          position: relative;
        }

        .inc-search-wrap svg {
          position: absolute;
          left: 11px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--inc-muted);
          pointer-events: none;
        }

        .inc-search {
          width: 100%;
          height: 38px;
          border-radius: 8px;
          border: 1px solid var(--inc-border);
          background: #0b1526;
          color: var(--inc-text);
          padding: 0 12px 0 35px;
          outline: none;
          font: inherit;
          font-size: 11px;
        }

        .inc-search:focus,
        .inc-select:focus {
          border-color: rgba(85, 223, 255, 0.55);
        }

        .inc-search::placeholder {
          color: #7186a6;
        }

        .inc-filter-row {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 7px;
        }

        .inc-select {
          width: 100%;
          min-width: 0;
          height: 35px;
          padding: 0 8px;
          color: var(--inc-muted);
          background: #0b1526;
          border: 1px solid var(--inc-border);
          border-radius: 7px;
          outline: none;
          font: inherit;
          font-size: 10px;
        }

        .inc-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 690px;
          overflow-y: auto;
          padding-right: 3px;
        }

        .inc-list-item {
          width: 100%;
          text-align: left;
          display: flex;
          gap: 10px;
          padding: 12px;
          border-radius: 10px;
          border: 1px solid rgba(145, 165, 197, 0.13);
          background: rgba(8, 13, 24, 0.28);
          color: inherit;
          cursor: pointer;
          font: inherit;
          transition: border-color 0.15s ease, background 0.15s ease;
        }

        .inc-list-item:hover {
          border-color: rgba(85, 223, 255, 0.35);
        }

        .inc-list-item.selected {
          border-color: rgba(85, 223, 255, 0.55);
          background: rgba(85, 223, 255, 0.055);
        }

        .inc-list-icon {
          width: 32px;
          height: 32px;
          flex: 0 0 32px;
          display: grid;
          place-items: center;
          border-radius: 9px;
        }

        .inc-list-content {
          min-width: 0;
          flex: 1;
        }

        .inc-list-title-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 7px;
        }

        .inc-list-title-row strong {
          font-size: 11px;
          line-height: 1.5;
        }

        .inc-severity {
          display: inline-flex;
          align-items: center;
          padding: 4px 6px;
          border-radius: 5px;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.055em;
          white-space: nowrap;
        }

        .inc-list-description {
          color: var(--inc-muted);
          font-size: 10px;
          line-height: 1.55;
          margin: 5px 0 8px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .inc-list-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          color: var(--inc-muted);
          font-size: 9px;
        }

        .inc-list-meta span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .inc-status {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 9px;
          font-weight: 700;
        }

        .inc-status i {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
        }

        .inc-empty {
          min-height: 190px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          color: var(--inc-muted);
          padding: 20px;
        }

        .inc-empty svg {
          margin-bottom: 10px;
          opacity: 0.8;
        }

        .inc-empty strong {
          color: var(--inc-text);
          font-size: 12px;
        }

        .inc-empty span {
          font-size: 10px;
          margin-top: 6px;
          line-height: 1.6;
        }

        .inc-detail-top {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          padding-bottom: 15px;
          border-bottom: 1px solid rgba(145, 165, 197, 0.12);
        }

        .inc-detail-icon {
          width: 40px;
          height: 40px;
          flex: 0 0 40px;
          display: grid;
          place-items: center;
          border-radius: 11px;
        }

        .inc-detail-heading {
          flex: 1;
          min-width: 0;
        }

        .inc-detail-heading h3 {
          font-size: 14px;
          line-height: 1.45;
          margin: 0;
        }

        .inc-detail-heading p {
          color: var(--inc-muted);
          font-size: 10px;
          margin: 5px 0 0;
        }

        .inc-detail-description {
          color: var(--inc-muted);
          font-size: 11px;
          line-height: 1.7;
          margin: 15px 0;
        }

        .inc-detail-badges {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 9px;
        }

        .inc-detail-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 7px;
          border-radius: 6px;
          font-size: 9px;
          font-weight: 700;
        }

        .inc-detail-section {
          margin-top: 17px;
        }

        .inc-detail-section h4 {
          color: var(--inc-muted);
          font-size: 9px;
          letter-spacing: 0.09em;
          margin: 0 0 10px;
        }

        .inc-info-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }

        .inc-info-cell {
          padding: 10px;
          background: rgba(8, 13, 24, 0.32);
          border: 1px solid rgba(145, 165, 197, 0.1);
          border-radius: 8px;
          min-width: 0;
        }

        .inc-info-cell span {
          display: block;
          color: var(--inc-muted);
          font-size: 9px;
          margin-bottom: 5px;
        }

        .inc-info-cell strong {
          display: block;
          font-size: 10px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .inc-action-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .inc-action-item {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          color: var(--inc-muted);
          font-size: 10px;
          line-height: 1.6;
        }

        .inc-action-item svg {
          color: #55dfff;
          flex: 0 0 auto;
          margin-top: 1px;
        }

        .inc-status-controls {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .inc-status-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 34px;
          padding: 0 10px;
          border-radius: 7px;
          border: 1px solid var(--inc-border);
          background: #0b1526;
          color: var(--inc-muted);
          font: inherit;
          font-size: 9px;
          font-weight: 700;
          cursor: pointer;
        }

        .inc-status-button:hover {
          border-color: rgba(85, 223, 255, 0.4);
          color: var(--inc-text);
        }

        .inc-status-button.active {
          color: #55dfff;
          border-color: rgba(85, 223, 255, 0.45);
          background: rgba(85, 223, 255, 0.08);
        }

        .inc-status-button.resolve {
          color: #35d6a0;
          border-color: rgba(53, 214, 160, 0.3);
          background: rgba(53, 214, 160, 0.06);
        }

        .inc-status-button.reopen {
          color: #ffbe5c;
          border-color: rgba(255, 190, 92, 0.3);
          background: rgba(255, 190, 92, 0.06);
        }

        .inc-timeline {
          display: flex;
          flex-direction: column;
          gap: 0;
        }

        .inc-timeline-item {
          display: flex;
          gap: 10px;
          min-height: 53px;
        }

        .inc-timeline-marker {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 15px;
          flex: 0 0 15px;
        }

        .inc-timeline-marker i {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #55dfff;
          margin-top: 4px;
          box-shadow: 0 0 9px rgba(85, 223, 255, 0.25);
        }

        .inc-timeline-marker b {
          flex: 1;
          width: 1px;
          background: rgba(145, 165, 197, 0.2);
          margin-top: 5px;
        }

        .inc-timeline-copy {
          flex: 1;
          padding-bottom: 13px;
          min-width: 0;
        }

        .inc-timeline-copy p {
          font-size: 10px;
          line-height: 1.55;
          margin: 0;
        }

        .inc-timeline-copy span {
          display: block;
          color: var(--inc-muted);
          font-size: 9px;
          margin-top: 4px;
        }

        .inc-clear-button {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 1px solid var(--inc-border);
          background: transparent;
          color: var(--inc-muted);
          padding: 7px 9px;
          border-radius: 7px;
          cursor: pointer;
          font: inherit;
          font-size: 9px;
        }

        .inc-clear-button:hover {
          color: var(--inc-text);
          border-color: rgba(85, 223, 255, 0.35);
        }

        .inc-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 20px;
          padding-top: 14px;
          border-top: 1px solid rgba(145, 165, 197, 0.12);
          color: var(--inc-muted);
          font-size: 9px;
          letter-spacing: 0.07em;
        }

        @media (max-width: 1050px) {
          .inc-workspace {
            grid-template-columns: 1fr;
          }

          .inc-list {
            max-height: 480px;
          }
        }

        @media (max-width: 700px) {
          .inc-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .inc-filter-row {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 420px) {
          .inc-panel {
            padding: 12px;
          }

          .inc-list-title-row {
            flex-direction: column;
          }

          .inc-info-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <ShieldAlert size={13} />
            CITY INCIDENT MANAGEMENT
          </div>

          <h1>Incident Center</h1>

          <p>
            Monitor operational events, manage response status
            and track incident activity across Aether City.
          </p>
        </div>

        <div className="heading-actions">
          <button
            className="secondary-button"
            onClick={clearResolvedIncidents}
            disabled={resolvedCount === 0}
          >
            <XCircle size={15} />
            Clear resolved
          </button>
        </div>
      </div>

      <div className="inc-demo-banner">
        <ShieldCheck size={17} />

        <p>
          <strong>Simulation environment:</strong> These are
          generated demo incidents. Status changes and scenario
          events are saved in your browser&apos;s local application
          storage.
        </p>
      </div>

      <div className="inc-kpi-grid">
        <KpiCard
          label="ACTIVE INCIDENTS"
          value={activeCount}
          subtitle="Open and investigating"
          icon={ShieldAlert}
          color="#55dfff"
        />

        <KpiCard
          label="CRITICAL INCIDENTS"
          value={criticalCount}
          subtitle="Unresolved critical events"
          icon={Siren}
          color="#ff647c"
        />

        <KpiCard
          label="INVESTIGATING"
          value={investigatingCount}
          subtitle="Under active review"
          icon={Activity}
          color="#ffbe5c"
        />

        <KpiCard
          label="RESOLVED"
          value={resolvedCount}
          subtitle="Completed incident records"
          icon={CheckCircle2}
          color="#35d6a0"
        />
      </div>

      <div className="inc-workspace">
        <section className="inc-panel">
          <div className="inc-panel-heading">
            <div>
              <h2>INCIDENT REGISTER</h2>
              <p>
                {incidents.length} total records · {activeCount} active
              </p>
            </div>

            <span className="inc-panel-count">
              {filteredIncidents.length} RESULTS
            </span>
          </div>

          <div className="inc-filter-area">
            <div className="inc-search-wrap">
              <Search size={15} />

              <input
                className="inc-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search incidents, districts or categories..."
                aria-label="Search incidents"
              />
            </div>

            <div className="inc-filter-row">
              <select
                className="inc-select"
                value={severityFilter}
                onChange={(event) =>
                  setSeverityFilter(event.target.value)
                }
                aria-label="Filter by severity"
              >
                <option value="All">All severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <select
                className="inc-select"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                aria-label="Filter by status"
              >
                <option value="All">All statuses</option>
                <option value="Open">Open</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
              </select>

              <select
                className="inc-select"
                value={districtFilter}
                onChange={(event) =>
                  setDistrictFilter(event.target.value)
                }
                aria-label="Filter by district"
              >
                <option value="All">All districts</option>

                {districts.map((district) => (
                  <option key={district.id} value={district.id}>
                    {district.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredIncidents.length > 0 ? (
            <div className="inc-list">
              {filteredIncidents.map((incident) => {
                const Icon = severityIcons[incident.severity];
                const color = severityColors[incident.severity];

                return (
                  <button
                    key={incident.id}
                    className={`inc-list-item ${
                      selectedIncident?.id === incident.id
                        ? "selected"
                        : ""
                    }`}
                    onClick={() => handleIncidentSelect(incident)}
                  >
                    <div
                      className="inc-list-icon"
                      style={{
                        color,
                        background:
                          severityBackgrounds[incident.severity],
                      }}
                    >
                      <Icon size={16} />
                    </div>

                    <div className="inc-list-content">
                      <div className="inc-list-title-row">
                        <strong>{incident.title}</strong>

                        <span
                          className="inc-severity"
                          style={{
                            color,
                            background:
                              severityBackgrounds[incident.severity],
                          }}
                        >
                          {incident.severity.toUpperCase()}
                        </span>
                      </div>

                      <p className="inc-list-description">
                        {incident.description}
                      </p>

                      <div className="inc-list-meta">
                        <span>
                          <MapPin size={11} />
                          {incident.districtName}
                        </span>

                        <span
                          className="inc-status"
                          style={{
                            color: statusColors[incident.status],
                          }}
                        >
                          <i />
                          {incident.status}
                        </span>

                        <span>
                          <Clock3 size={11} />
                          {formatDate(incident.updatedAt)}
                        </span>
                      </div>
                    </div>

                    <ChevronRight
                      size={15}
                      style={{
                        color: "var(--inc-muted)",
                        flex: "0 0 auto",
                        alignSelf: "center",
                      }}
                    />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="inc-empty">
              <Filter size={25} />
              <strong>No matching incidents</strong>
              <span>
                Try changing your search terms or filters.
              </span>

              <button
                className="inc-clear-button"
                onClick={resetFilters}
                style={{ marginTop: 12 }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        <section className="inc-panel">
          <div className="inc-panel-heading">
            <div>
              <h2>INCIDENT DETAILS</h2>
              <p>Selected event and response information</p>
            </div>

            <span className="inc-panel-count">
              {selectedIncident ? "SELECTED" : "NO SELECTION"}
            </span>
          </div>

          {selectedIncident ? (
            <IncidentDetails
              incident={selectedIncident}
              onStatusChange={(status) =>
                handleStatusChange(selectedIncident, status)
              }
            />
          ) : (
            <div className="inc-empty">
              <ShieldAlert size={27} />
              <strong>No incident selected</strong>
              <span>
                Select an incident from the register to inspect its
                details and activity timeline.
              </span>
            </div>
          )}
        </section>
      </div>

      <footer className="inc-footer">
        <span>
          MIRRORVERSE · INCIDENT MANAGEMENT 1.0
        </span>

        <span>
          {openCount} OPEN · {investigatingCount} INVESTIGATING ·{" "}
          {resolvedCount} RESOLVED
        </span>
      </footer>
    </div>
  );
}

function IncidentDetails({
  incident,
  onStatusChange,
}: {
  incident: CityIncident;
  onStatusChange: (status: IncidentStatus) => void;
}) {
  const Icon = severityIcons[incident.severity];
  const color = severityColors[incident.severity];

  return (
    <>
      <div className="inc-detail-top">
        <div
          className="inc-detail-icon"
          style={{
            color,
            background: severityBackgrounds[incident.severity],
          }}
        >
          <Icon size={20} />
        </div>

        <div className="inc-detail-heading">
          <h3>{incident.title}</h3>

          <p>Incident ID: {incident.id}</p>

          <div className="inc-detail-badges">
            <span
              className="inc-detail-badge"
              style={{
                color,
                background: severityBackgrounds[incident.severity],
              }}
            >
              {incident.severity.toUpperCase()} SEVERITY
            </span>

            <span
              className="inc-detail-badge"
              style={{
                color: statusColors[incident.status],
                background: `${statusColors[incident.status]}14`,
              }}
            >
              {incident.status.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      <p className="inc-detail-description">
        {incident.description}
      </p>

      <div className="inc-detail-section">
        <h4>INCIDENT INFORMATION</h4>

        <div className="inc-info-grid">
          <InfoCell
            label="Affected district"
            value={incident.districtName}
          />

          <InfoCell
            label="Category"
            value={incident.category}
          />

          <InfoCell
            label="Detection source"
            value={incident.source}
          />

          <InfoCell
            label="Last updated"
            value={formatDate(incident.updatedAt)}
          />

          <InfoCell
            label="Created"
            value={formatDate(incident.createdAt)}
          />

          <InfoCell
            label="Timeline events"
            value={String(incident.timeline.length)}
          />
        </div>
      </div>

      <div className="inc-detail-section">
        <h4>RECOMMENDED ACTIONS</h4>

        <div className="inc-action-list">
          {incident.recommendations.map((recommendation, index) => (
            <div
              className="inc-action-item"
              key={`${incident.id}-recommendation-${index}`}
            >
              <CheckCircle2 size={13} />
              <span>{recommendation}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="inc-detail-section">
        <h4>INCIDENT STATUS MANAGEMENT</h4>

        <div className="inc-status-controls">
          <button
            className={`inc-status-button ${
              incident.status === "Open" ? "active" : ""
            }`}
            onClick={() => onStatusChange("Open")}
          >
            <AlertTriangle size={13} />
            Open
          </button>

          <button
            className={`inc-status-button ${
              incident.status === "Investigating" ? "active" : ""
            }`}
            onClick={() => onStatusChange("Investigating")}
          >
            <Activity size={13} />
            Investigating
          </button>

          <button
            className={`inc-status-button ${
              incident.status === "Resolved"
                ? "active resolve"
                : "resolve"
            }`}
            onClick={() => onStatusChange("Resolved")}
          >
            <CheckCircle2 size={13} />
            Resolved
          </button>
        </div>

        {incident.status === "Resolved" && (
          <button
            className="inc-status-button reopen"
            style={{ marginTop: 8 }}
            onClick={() => onStatusChange("Open")}
          >
            <History size={13} />
            Reopen incident
          </button>
        )}

        {incident.status === "Open" && (
          <p
            style={{
              color: "var(--inc-muted)",
              fontSize: 9,
              lineHeight: 1.6,
              margin: "9px 0 0",
            }}
          >
            Move this incident to Investigating when an operator
            begins reviewing it.
          </p>
        )}

        {incident.status === "Investigating" && (
          <p
            style={{
              color: "var(--inc-muted)",
              fontSize: 9,
              lineHeight: 1.6,
              margin: "9px 0 0",
            }}
          >
            Mark this incident as Resolved when the simulated
            operational issue has been addressed.
          </p>
        )}
      </div>

      <div className="inc-detail-section">
        <h4>
          <History
            size={12}
            style={{
              display: "inline",
              verticalAlign: "middle",
              marginRight: 5,
            }}
          />
          ACTIVITY TIMELINE
        </h4>

        <div className="inc-timeline">
          {[...incident.timeline]
            .reverse()
            .map((event, index, events) => {
              const EventIcon = getTimelineIcon(event.type);

              return (
                <div
                  className="inc-timeline-item"
                  key={event.id}
                >
                  <div className="inc-timeline-marker">
                    <i />
                    {index !== events.length - 1 && <b />}
                  </div>

                  <div className="inc-timeline-copy">
                    <p>{event.message}</p>
                    <span>
                      <EventIcon
                        size={10}
                        style={{
                          display: "inline",
                          verticalAlign: "middle",
                          marginRight: 4,
                        }}
                      />
                      {formatDate(event.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </>
  );
}

function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  subtitle: string;
  icon: typeof Activity;
  color: string;
}) {
  return (
    <div className="inc-kpi">
      <div className="inc-kpi-top">
        <span>{label}</span>

        <div
          className="inc-kpi-icon"
          style={{
            color,
            background: `${color}14`,
          }}
        >
          <Icon size={16} />
        </div>
      </div>

      <strong>{String(value).padStart(2, "0")}</strong>
      <small>{subtitle}</small>
    </div>
  );
}

function InfoCell({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="inc-info-cell">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
