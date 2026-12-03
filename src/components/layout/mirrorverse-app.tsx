
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";

import {
  Activity,
  Layers,
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  Building2,
  ChevronDown,
  CircleHelp,
  Cloud,
  Command,
  Gauge,
  LayoutDashboard,
  Map,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
  Zap,
  CloudRain,
  ThermometerSun,
  ShieldCheck,
  Clock3,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  History,
  Target,
  SlidersHorizontal,
} from "lucide-react";

import { useCityStore } from "@/store/use-city-store";
import { scenarioDefinitions } from "@/lib/simulation-engine";

import {
  PlatformTopbarActions,
  PlatformSettingsPage,
} from "@/components/layout/platform-controls";

import type {
  ScenarioType,
  ScenarioSnapshot,
} from "@/types/city";

const DISTRICT_COLORS: Record<string, string> = {
  central: "#5486ad",
  financial: "#d5a34f",
  residential: "#d47b55",
  industrial: "#8295a8",
  innovation: "#36b8c9",
};

function getDistrictColor(name: string): string {
  const normalizedName = name.toLowerCase();

  if (normalizedName.includes("central")) {
    return DISTRICT_COLORS.central;
  }

  if (normalizedName.includes("financial")) {
    return DISTRICT_COLORS.financial;
  }

  if (normalizedName.includes("residential")) {
    return DISTRICT_COLORS.residential;
  }

  if (normalizedName.includes("industrial")) {
    return DISTRICT_COLORS.industrial;
  }

  if (normalizedName.includes("innovation")) {
    return DISTRICT_COLORS.innovation;
  }

  return DISTRICT_COLORS.central;
}

/*
 * Explicit locale and timezone prevent server/browser
 * differences during the initial render.
 */

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatActivityDate(timestamp: string): string {
  const date = new Date(timestamp);

  if (!Number.isFinite(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function getFormattedDate(): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })
    .format(new Date())
    .toUpperCase();
}

function subscribeToDate(callback: () => void): () => void {
  window.addEventListener("focus", callback);
  document.addEventListener("visibilitychange", callback);

  return () => {
    window.removeEventListener("focus", callback);
    document.removeEventListener("visibilitychange", callback);
  };
}

function getServerFormattedDate(): string {
  return "LOADING...";
}

/* ==========================================
   DYNAMIC MODULE IMPORTS
========================================== */

const AnalyticsDashboard = dynamic(
  () => import("@/components/analytics/analytics-dashboard"),
  {
    ssr: false,
  }
);

const AIIntelligenceDashboard = dynamic(
  () => import("@/components/intelligence/ai-intelligence-dashboard"),
  {
    ssr: false,
  }
);

const IncidentCenter = dynamic(
  () => import("@/components/incidents/incident-center"),
  {
    ssr: false,
  }
);

const CityScene = dynamic(
  () => import("@/components/digital-twin/city-scene"),
  {
    ssr: false,
    loading: () => (
      <div className="scene-loading">
        INITIALIZING DIGITAL TWIN...
      </div>
    ),
  }
);

/* ==========================================
   NAVIGATION
========================================== */

const navigation = [
  { label: "Command Center", icon: LayoutDashboard },
  { label: "Digital Twin", icon: Map },
  { label: "Scenario Lab", icon: Activity },
  { label: "Analytics", icon: Gauge },
  { label: "AI Intelligence", icon: BrainCircuit },
  { label: "Incident Center", icon: ShieldAlert },
];

const scenarioIcons: Record<ScenarioType, typeof Activity> = {
  "traffic-surge": Activity,
  "heavy-rainfall": CloudRain,
  heatwave: ThermometerSun,
  "power-outage": Zap,
  "emergency-response": ShieldCheck,
};

const scenarioColors: Record<ScenarioType, string> = {
  "traffic-surge": "cyan",
  "heavy-rainfall": "blue",
  heatwave: "amber",
  "power-outage": "red",
  "emergency-response": "green",
};

/* ==========================================
   MAIN APPLICATION
========================================== */

export default function MirrorverseApp() {
  const [activePage, setActivePage] = useState("Command Center");

  const currentDate = useSyncExternalStore(
    subscribeToDate,
    getFormattedDate,
    getServerFormattedDate
  );

  /*
   * The main application is the dedicated
   * scrolling container, not the browser window.
   */

  const mainAreaRef = useRef<HTMLElement | null>(null);

  /* ======================================
     INITIAL APPLICATION SETUP
  ====================================== */

  useEffect(() => {
    /*
     * Restore persisted Zustand state only after
     * the client has mounted. This prevents the
     * server and initial browser render from
     * using different persisted city data.
     */

    void useCityStore.persist.rehydrate();

    mainAreaRef.current?.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, []);

  /* ======================================
     DIRECT PAGE NAVIGATION
  ====================================== */

  const navigateToPage = (page: string) => {
    if (page === activePage) {
      mainAreaRef.current?.scrollTo({
        top: 0,
        left: 0,
        behavior: "smooth",
      });

      return;
    }

    /*
     * Reset only the main content scroll.
     * The sidebar remains independent.
     */

    mainAreaRef.current?.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });

    /*
     * Switch directly to the selected page.
     * No global loader or transition delay.
     */

    setActivePage(page);
  };

  /* ======================================
     STORE STATE
  ====================================== */

  const simulationStatus = useCityStore((s) => s.simulationStatus);
  const setSimulationStatus = useCityStore((s) => s.setSimulationStatus);
  const resetSimulation = useCityStore((s) => s.resetSimulation);
  const simulationTime = useCityStore((s) => s.simulationTime);

  const confirmBeforeReset = useCityStore(
    (s) => s.settings.simulation.confirmBeforeReset
  );

  const districts = useCityStore((s) => s.districts);
  const metrics = useCityStore((s) => s.metrics);

  const scenarioHistory = useCityStore((s) => s.scenarioHistory);
  const incidents = useCityStore((s) => s.incidents);

  const selectedDistrictId = useCityStore(
    (s) => s.selectedDistrictId
  );

  const setSelectedDistrict = useCityStore(
    (s) => s.setSelectedDistrict
  );

  const overlays = useCityStore((s) => s.overlays);
  const setOverlay = useCityStore((s) => s.setOverlay);

  /* ======================================
     REAL SYSTEM ACTIVITY
  ====================================== */

  const recentActivity = useMemo(() => {
    const scenarioEvents = scenarioHistory.map((scenario) => {
      const targetDistrict =
        scenario.districtId === "all"
          ? "Entire city"
          : districts.find(
              (district) => district.id === scenario.districtId
            )?.name ?? "Selected district";

      return {
        id: `scenario-${scenario.id}`,
        color: "violet",
        title: `Scenario executed: ${scenario.name}`,
        timestamp: scenario.createdAt,
        detail: `${scenario.intensity}% intensity · ${targetDistrict}`,
      };
    });

    const incidentEvents = incidents.flatMap((incident) =>
      incident.timeline.map((event) => {
        const title =
          event.type === "created"
            ? "Incident registered"
            : event.type === "status"
              ? "Incident status updated"
              : "Incident updated";

        const color =
          incident.severity === "Critical"
            ? "amber"
            : incident.severity === "High"
              ? "amber"
              : incident.severity === "Medium"
                ? "cyan"
                : "green";

        return {
          id: `incident-${incident.id}-${event.id}`,
          color,
          title: `${title}: ${incident.title}`,
          timestamp: event.timestamp,
          detail: `${incident.districtName} · ${event.message}`,
        };
      })
    );

    return [...scenarioEvents, ...incidentEvents]
      .filter((event) =>
        Number.isFinite(new Date(event.timestamp).getTime())
      )
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() -
          new Date(a.timestamp).getTime()
      )
      .slice(0, 6);
  }, [scenarioHistory, incidents, districts]);

  const selectedDistrict =
    districts.find((d) => d.id === selectedDistrictId) ?? districts[0];

  const handleResetSimulation = () => {
    if (confirmBeforeReset) {
      const confirmed = window.confirm(
        "Reset the city simulation to its original baseline?"
      );

      if (!confirmed) {
        return;
      }
    }

    resetSimulation();
  };

  const isDigitalTwin = activePage === "Digital Twin";
  const isScenarioLab = activePage === "Scenario Lab";
  const isAnalytics = activePage === "Analytics";
  const isAIIntelligence = activePage === "AI Intelligence";
  const isIncidentCenter = activePage === "Incident Center";
  const isSettings = activePage === "Settings";
  const isHelp = activePage === "Help";

  return (
    <main className="app-shell">
      {/* ======================================
          SIDEBAR
      ====================================== */}

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Command size={23} />
          </div>

          <div>
            <div className="brand-name">MIRRORVERSE</div>
            <div className="brand-subtitle">CITY INTELLIGENCE</div>
          </div>
        </div>

        <div className="workspace">
          <div className="workspace-icon">A</div>

          <div className="workspace-info">
            <strong>Aether City</strong>
            <span>DEMO ENVIRONMENT</span>
          </div>

          <ChevronDown size={15} />
        </div>

        <div className="nav-heading">PLATFORM</div>

        <nav className="navigation" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                type="button"
                className={`nav-item ${
                  activePage === item.label ? "active" : ""
                }`}
                aria-current={
                  activePage === item.label ? "page" : undefined
                }
                onClick={() => navigateToPage(item.label)}
              >
                <Icon size={18} />
                <span>{item.label}</span>

                {item.label === "Incident Center" && (
                  <span className="nav-count">
                    {metrics.activeIncidents}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className={`nav-item ${
              isSettings ? "active" : ""
            }`}
            aria-current={isSettings ? "page" : undefined}
            onClick={() => navigateToPage("Settings")}
          >
            <Settings2 size={18} />
            <span>Settings</span>
          </button>

          <button
            type="button"
            className={`nav-item ${
              isHelp ? "active" : ""
            }`}
            aria-current={isHelp ? "page" : undefined}
            onClick={() => navigateToPage("Help")}
          >
            <CircleHelp size={18} />
            <span>Help & Support</span>
          </button>

          <div className="profile">
            <div className="avatar">MV</div>

            <div className="profile-info">
              <strong>City Operator</strong>
              <span>Administrator</span>
            </div>

            <ChevronDown size={15} />
          </div>
        </div>
      </aside>

      {/* ======================================
          MAIN AREA
      ====================================== */}

      <section
        ref={mainAreaRef}
        className="main-area"
        tabIndex={-1}
      >
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="system-status">
              <span className="status-dot" />
              ALL SYSTEMS OPERATIONAL
            </div>

            <PlatformTopbarActions
              onNavigate={navigateToPage}
            />

            <div className="topbar-divider" />

            <div className="date-label">
              {currentDate || "LOADING..."}
            </div>
          </div>
        </header>

        {/* ======================================
            SETTINGS
        ====================================== */}

        {isSettings ? (
          <PlatformSettingsPage />
        ) : isDigitalTwin ? (
          <DigitalTwinPage
            onResetSimulation={handleResetSimulation}
          />
        ) : isScenarioLab ? (
          <ScenarioLab />
        ) : isAnalytics ? (
          <AnalyticsDashboard />
        ) : isAIIntelligence ? (
          <AIIntelligenceDashboard />
        ) : isIncidentCenter ? (
          <IncidentCenter />
        ) : isHelp ? (
          <HelpCenter />
        ) : (
          /* ======================================
             COMMAND CENTER
          ====================================== */

          <div className="content">
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <Sparkles size={13} />
                  INTELLIGENT CITY OPERATIONS
                </div>

                <h1>Command Center</h1>

                <p>
                  Monitor, simulate and understand your city in real time.
                </p>
              </div>

              <div className="heading-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleResetSimulation}
                >
                  <RotateCcw size={15} />
                  Reset
                </button>

                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    setSimulationStatus(
                      simulationStatus === "running"
                        ? "paused"
                        : "running"
                    )
                  }
                >
                  {simulationStatus === "running" ? (
                    <>
                      <Pause size={15} />
                      Pause simulation
                    </>
                  ) : (
                    <>
                      <Play size={15} />
                      Resume simulation
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="metrics-grid">
              <MetricCard
                title="CITY HEALTH"
                value={`${metrics.health}%`}
                change="Live simulation"
                icon={Activity}
                trend="up"
              />

              <MetricCard
                title="ACTIVE VEHICLES"
                value={formatNumber(metrics.activeVehicles)}
                change="City-wide volume"
                icon={Building2}
                trend="down"
              />

              <MetricCard
                title="ENERGY LOAD"
                value={`${metrics.energyLoad} MW`}
                change="Current demand"
                icon={Zap}
                trend="up"
              />

              <MetricCard
                title="ACTIVE INCIDENTS"
                value={String(metrics.activeIncidents).padStart(2, "0")}
                change="Operational events"
                icon={ShieldAlert}
                trend="down"
              />
            </div>

            <div className="section-grid">
              <section className="panel city-panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">
                      DIGITAL TWIN ENVIRONMENT
                    </div>

                    <div className="panel-description">
                      Interactive 3D city infrastructure
                    </div>
                  </div>

                  <div className="panel-heading-actions">
                    <span className="live-indicator">
                      <span className="status-dot" />
                      LIVE
                    </span>

                    <button
                      type="button"
                      className="icon-button small"
                      aria-label="Open digital twin"
                      onClick={() => navigateToPage("Digital Twin")}
                    >
                      <Maximize2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="city-view">
                  <CityScene />

                  <div className="city-overlay city-overlay-top">
                    <span>AE-01 / AETHER METROPOLIS</span>
                    <span>SIMULATION T+{simulationTime}</span>
                  </div>

                  <div className="city-overlay city-overlay-bottom">
                    <div className="city-legend">
                      <span>
                        <i className="legend-cyan" />
                        Normal
                      </span>

                      <span>
                        <i className="legend-amber" />
                        Warning
                      </span>

                      <span>
                        <i className="legend-red" />
                        Critical
                      </span>
                    </div>

                    <span>DRAG TO ORBIT · SCROLL TO ZOOM</span>
                  </div>
                </div>

                <div className="overlay-toolbar">
                  <div className="overlay-toolbar-label">
                    <Layers size={14} />
                    VISUAL LAYERS
                  </div>

                  <button
                    type="button"
                    className={`overlay-button ${
                      overlays.traffic ? "enabled" : ""
                    }`}
                    aria-pressed={overlays.traffic}
                    onClick={() =>
                      setOverlay("traffic", !overlays.traffic)
                    }
                  >
                    <Activity size={13} />
                    Traffic
                  </button>

                  <button
                    type="button"
                    className={`overlay-button ${
                      overlays.energy ? "enabled" : ""
                    }`}
                    aria-pressed={overlays.energy}
                    onClick={() =>
                      setOverlay("energy", !overlays.energy)
                    }
                  >
                    <Zap size={13} />
                    Energy
                  </button>

                  <button
                    type="button"
                    className={`overlay-button ${
                      overlays.weather ? "enabled" : ""
                    }`}
                    aria-pressed={overlays.weather}
                    onClick={() =>
                      setOverlay("weather", !overlays.weather)
                    }
                  >
                    <Cloud size={13} />
                    Weather
                  </button>

                  <button
                    type="button"
                    className={`overlay-button ${
                      overlays.incidents ? "enabled" : ""
                    }`}
                    aria-pressed={overlays.incidents}
                    onClick={() =>
                      setOverlay("incidents", !overlays.incidents)
                    }
                  >
                    <ShieldAlert size={13} />
                    Incidents
                  </button>
                </div>

                <div className="district-strip">
                  {districts.map((district) => {
                    const districtColor = getDistrictColor(
                      district.name
                    );

                    const isSelected =
                      selectedDistrictId === district.id;

                    return (
                      <button
                        key={district.id}
                        type="button"
                        className={`district-chip ${
                          isSelected ? "selected" : ""
                        }`}
                        aria-pressed={isSelected}
                        style={
                          isSelected
                            ? { borderColor: districtColor }
                            : undefined
                        }
                        onClick={() =>
                          setSelectedDistrict(district.id)
                        }
                      >
                        <span
                          className={`district-dot ${district.status}`}
                          style={{
                            backgroundColor: districtColor,
                            boxShadow: `0 0 8px ${districtColor}66`,
                          }}
                        />

                        {district.name}
                      </button>
                    );
                  })}
                </div>
              </section>

              <aside className="panel district-panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">
                      DISTRICT INTELLIGENCE
                    </div>

                    <div className="panel-description">
                      Selected district overview
                    </div>
                  </div>

                  <Building2 size={17} className="muted-icon" />
                </div>

                {selectedDistrict ? (
                  <>
                    <div className="district-detail">
                      <div className="district-detail-name">
                        {selectedDistrict.name}
                      </div>

                      <span
                        className={`status-label ${selectedDistrict.status}`}
                      >
                        {selectedDistrict.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="health-score">
                      <div>
                        <span className="small-label">
                          DISTRICT HEALTH
                        </span>

                        <div className="health-number">
                          {selectedDistrict.health}
                          <small>/100</small>
                        </div>
                      </div>

                      <div className="health-ring">
                        <span>{selectedDistrict.health}%</span>
                      </div>
                    </div>

                    <div className="detail-list">
                      <Detail
                        label="Population"
                        value={formatNumber(selectedDistrict.population)}
                      />

                      <Detail
                        label="Active vehicles"
                        value={formatNumber(selectedDistrict.vehicles)}
                      />

                      <Detail
                        label="Energy demand"
                        value={`${selectedDistrict.energy} MW`}
                      />

                      <Detail
                        label="Road congestion"
                        value={`${selectedDistrict.congestion}%`}
                      />
                    </div>

                    <div className="district-insight">
                      <Sparkles size={16} />

                      <div>
                        <strong>Operational insight</strong>

                        <p>
                          {selectedDistrict.congestion > 40
                            ? "Traffic pressure is elevated. Consider evaluating alternative traffic routing."
                            : "District conditions are currently stable under the baseline simulation."}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="scenario-empty">
                    No district data available.
                  </div>
                )}
              </aside>
            </div>

            <div className="bottom-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">
                      OPERATIONAL OVERVIEW
                    </div>

                    <div className="panel-description">
                      Current city infrastructure indicators
                    </div>
                  </div>

                  <span className="muted-tag">SIMULATED DATA</span>
                </div>

                <div className="operation-list">
                  <Operation
                    icon={Cloud}
                    label="Weather conditions"
                    value="Clear skies"
                    status="Normal"
                  />

                  <Operation
                    icon={Zap}
                    label="Power grid"
                    value={`${metrics.energyLoad} MW load`}
                    status="Stable"
                  />

                  <Operation
                    icon={Activity}
                    label="Traffic network"
                    value={`${metrics.congestion}% congestion`}
                    status="Monitoring"
                  />

                  <Operation
                    icon={ShieldAlert}
                    label="Emergency services"
                    value={`${metrics.activeIncidents} active events`}
                    status="Monitoring"
                  />
                </div>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">SYSTEM ACTIVITY</div>

                    <div className="panel-description">
                      Recent scenario and incident events
                    </div>
                  </div>

                  <span className="muted-tag">
                    {recentActivity.length} EVENTS
                  </span>
                </div>

                <div className="activity-list">
                  {recentActivity.length > 0 ? (
                    recentActivity.map((event) => (
                      <ActivityItem
                        key={event.id}
                        color={event.color}
                        title={event.title}
                        time={formatActivityDate(event.timestamp)}
                        detail={event.detail}
                      />
                    ))
                  ) : (
                    <div className="scenario-history-empty">
                      <History size={22} />

                      <span>
                        No recent activity yet. Run a scenario or register
                        an incident to see events here.
                      </span>
                    </div>
                  )}
                </div>
              </section>
            </div>

            <footer className="app-footer">
              <span>MIRRORVERSE PLATFORM · DEMO BUILD 1.0</span>
              <span>ALL VALUES ARE SIMULATED</span>
            </footer>
          </div>
        )}
      </section>

      {/* ======================================
          GLOBAL SCROLL AND LAYOUT STYLES
      ====================================== */}

      <style jsx global>{`
        html,
        body {
          width: 100%;
          height: 100%;
          min-height: 100%;
          overflow: hidden !important;
          overscroll-behavior: none;
        }

        body {
          position: relative;
        }

        .app-shell {
          width: 100%;
          height: 100vh;
          height: 100dvh;
          min-height: 0 !important;
          display: flex;
          align-items: stretch;
          overflow: hidden !important;
        }

        .app-shell > .sidebar {
          position: relative;
          top: 0;
          height: 100vh;
          height: 100dvh;
          min-height: 0 !important;
          flex-shrink: 0;
          overflow-x: hidden;
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: #263c56 transparent;
        }

        .app-shell > .sidebar::-webkit-scrollbar {
          width: 5px;
        }

        .app-shell > .sidebar::-webkit-scrollbar-track {
          background: transparent;
        }

        .app-shell > .sidebar::-webkit-scrollbar-thumb {
          border-radius: 10px;
          background: #263c56;
        }

        .app-shell > .main-area {
          flex: 1 1 0%;
          width: 0;
          height: 100vh;
          height: 100dvh;
          min-width: 0;
          min-height: 0;
          overflow-x: hidden;
          overflow-y: auto;
          overscroll-behavior-y: contain;
          scrollbar-width: thin;
          scrollbar-color: #263c56 transparent;
          scroll-behavior: auto;
          -webkit-overflow-scrolling: touch;
        }

        .app-shell > .main-area::-webkit-scrollbar {
          width: 7px;
        }

        .app-shell > .main-area::-webkit-scrollbar-track {
          background: #080d18;
        }

        .app-shell > .main-area::-webkit-scrollbar-thumb {
          border: 1px solid #080d18;
          border-radius: 10px;
          background: #263c56;
        }

        .app-shell > .main-area > .topbar {
          position: sticky;
          top: 0;
          z-index: 100;
          flex-shrink: 0;
          background: rgba(9, 16, 29, 0.96);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }

        .app-shell > .main-area > .content {
          width: 100%;
          min-width: 0;
        }

        .app-shell > .main-area > * {
          min-width: 0;
        }

        /* ======================================
           DIGITAL TWIN PAGE
        ====================================== */

        .mv-digital-twin-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(260px, 300px);
          gap: 15px;
          align-items: start;
        }

        .mv-digital-twin-view {
          height: min(68vh, 720px);
          min-height: 430px;
        }

        .mv-digital-twin-view canvas {
          display: block;
          width: 100%;
          height: 100%;
          max-width: 100%;
        }

        .mv-digital-twin-view .scene-loading {
          min-height: 100%;
        }

        .mv-digital-twin-side-panel {
          min-width: 0;
          padding-bottom: 15px;
        }

        .mv-digital-twin-side-panel .district-detail {
          padding-top: 20px;
        }

        .mv-digital-twin-footer {
          margin-top: 15px;
        }

        .mv-digital-twin-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 9px;
        }

        /* ======================================
           RESPONSIVE SCROLL BEHAVIOR
        ====================================== */

        @media (max-width: 1050px) {
          .mv-digital-twin-layout {
            grid-template-columns: 1fr;
          }

          .mv-digital-twin-view {
            height: 520px;
          }
        }

        @media (max-width: 800px) {
          .app-shell > .sidebar {
            flex: 0 0 66px;
            width: 66px;
          }

          .app-shell > .main-area {
            flex: 1 1 0%;
            width: 0;
          }

          .app-shell > .main-area > .topbar {
            z-index: 100;
          }
        }

        @media (max-width: 600px) {
          .mv-digital-twin-view {
            height: 360px;
            min-height: 300px;
          }

          .mv-digital-twin-actions {
            width: 100%;
          }

          .mv-digital-twin-actions button {
            flex: 1;
          }
        }

        @media (max-height: 550px) {
          .app-shell > .sidebar {
            overflow-y: auto;
          }

          .app-shell > .main-area {
            overflow-y: auto;
          }
        }
      `}</style>
    </main>
  );
}

/* ==========================================
   DEDICATED DIGITAL TWIN PAGE
========================================== */

function DigitalTwinPage({
  onResetSimulation,
}: {
  onResetSimulation: () => void;
}) {
  const districts = useCityStore((s) => s.districts);
  const metrics = useCityStore((s) => s.metrics);

  const selectedDistrictId = useCityStore(
    (s) => s.selectedDistrictId
  );

  const setSelectedDistrict = useCityStore(
    (s) => s.setSelectedDistrict
  );

  const simulationStatus = useCityStore((s) => s.simulationStatus);
  const simulationTime = useCityStore((s) => s.simulationTime);
  const setSimulationStatus = useCityStore((s) => s.setSimulationStatus);

  const overlays = useCityStore((s) => s.overlays);
  const setOverlay = useCityStore((s) => s.setOverlay);

  const selectedDistrict =
    districts.find((district) => district.id === selectedDistrictId) ??
    districts[0];

  return (
    <div className="content mv-digital-twin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Map size={13} />
            IMMERSIVE CITY ENVIRONMENT
          </div>

          <h1>Digital Twin</h1>

          <p>
            Explore the live 3D city, inspect districts and monitor
            simulated infrastructure systems.
          </p>
        </div>

        <div className="heading-actions mv-digital-twin-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onResetSimulation}
          >
            <RotateCcw size={15} />
            Reset
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() =>
              setSimulationStatus(
                simulationStatus === "running" ? "paused" : "running"
              )
            }
          >
            {simulationStatus === "running" ? (
              <>
                <Pause size={15} />
                Pause simulation
              </>
            ) : (
              <>
                <Play size={15} />
                Resume simulation
              </>
            )}
          </button>
        </div>
      </div>

      <div className="metrics-grid">
        <MetricCard
          title="CITY HEALTH"
          value={`${metrics.health}%`}
          change="Live city condition"
          icon={Activity}
          trend="up"
        />

        <MetricCard
          title="ACTIVE VEHICLES"
          value={formatNumber(metrics.activeVehicles)}
          change="Across all districts"
          icon={Building2}
          trend="down"
        />

        <MetricCard
          title="ENERGY LOAD"
          value={`${metrics.energyLoad} MW`}
          change="Current city demand"
          icon={Zap}
          trend="up"
        />

        <MetricCard
          title="CITY CONGESTION"
          value={`${metrics.congestion}%`}
          change="Traffic network"
          icon={TrendingUp}
          trend="down"
        />
      </div>

      <div className="mv-digital-twin-layout">
        <section className="panel city-panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">
                LIVE 3D CITY ENVIRONMENT
              </div>

              <div className="panel-description">
                Interactive city infrastructure and district visualization
              </div>
            </div>

            <div className="panel-heading-actions">
              <span className="live-indicator">
                <span className="status-dot" />
                LIVE
              </span>
            </div>
          </div>

          <div className="city-view mv-digital-twin-view">
            <CityScene />

            <div className="city-overlay city-overlay-top">
              <span>AE-01 / AETHER METROPOLIS</span>
              <span>SIMULATION T+{simulationTime}</span>
            </div>

            <div className="city-overlay city-overlay-bottom">
              <div className="city-legend">
                <span>
                  <i className="legend-cyan" />
                  Normal
                </span>

                <span>
                  <i className="legend-amber" />
                  Warning
                </span>

                <span>
                  <i className="legend-red" />
                  Critical
                </span>
              </div>

              <span>DRAG TO ORBIT · SCROLL TO ZOOM</span>
            </div>
          </div>

          <div className="overlay-toolbar">
            <div className="overlay-toolbar-label">
              <Layers size={14} />
              VISUAL LAYERS
            </div>

            <button
              type="button"
              className={`overlay-button ${
                overlays.traffic ? "enabled" : ""
              }`}
              aria-pressed={overlays.traffic}
              onClick={() =>
                setOverlay("traffic", !overlays.traffic)
              }
            >
              <Activity size={13} />
              Traffic
            </button>

            <button
              type="button"
              className={`overlay-button ${
                overlays.energy ? "enabled" : ""
              }`}
              aria-pressed={overlays.energy}
              onClick={() =>
                setOverlay("energy", !overlays.energy)
              }
            >
              <Zap size={13} />
              Energy
            </button>

            <button
              type="button"
              className={`overlay-button ${
                overlays.weather ? "enabled" : ""
              }`}
              aria-pressed={overlays.weather}
              onClick={() =>
                setOverlay("weather", !overlays.weather)
              }
            >
              <Cloud size={13} />
              Weather
            </button>

            <button
              type="button"
              className={`overlay-button ${
                overlays.incidents ? "enabled" : ""
              }`}
              aria-pressed={overlays.incidents}
              onClick={() =>
                setOverlay("incidents", !overlays.incidents)
              }
            >
              <ShieldAlert size={13} />
              Incidents
            </button>
          </div>

          <div className="district-strip">
            {districts.map((district) => {
              const districtColor = getDistrictColor(district.name);
              const isSelected = selectedDistrictId === district.id;

              return (
                <button
                  key={district.id}
                  type="button"
                  className={`district-chip ${
                    isSelected ? "selected" : ""
                  }`}
                  aria-pressed={isSelected}
                  style={
                    isSelected
                      ? { borderColor: districtColor }
                      : undefined
                  }
                  onClick={() => setSelectedDistrict(district.id)}
                >
                  <span
                    className={`district-dot ${district.status}`}
                    style={{
                      backgroundColor: districtColor,
                      boxShadow: `0 0 8px ${districtColor}66`,
                    }}
                  />

                  {district.name}
                </button>
              );
            })}
          </div>
        </section>

        <aside className="panel district-panel mv-digital-twin-side-panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">
                DISTRICT INTELLIGENCE
              </div>

              <div className="panel-description">
                Selected district overview
              </div>
            </div>

            <Building2 size={17} className="muted-icon" />
          </div>

          {selectedDistrict ? (
            <>
              <div className="district-detail">
                <div className="district-detail-name">
                  {selectedDistrict.name}
                </div>

                <span
                  className={`status-label ${selectedDistrict.status}`}
                >
                  {selectedDistrict.status.toUpperCase()}
                </span>
              </div>

              <div className="health-score">
                <div>
                  <span className="small-label">
                    DISTRICT HEALTH
                  </span>

                  <div className="health-number">
                    {selectedDistrict.health}
                    <small>/100</small>
                  </div>
                </div>

                <div className="health-ring">
                  <span>{selectedDistrict.health}%</span>
                </div>
              </div>

              <div className="detail-list">
                <Detail
                  label="Population"
                  value={formatNumber(selectedDistrict.population)}
                />

                <Detail
                  label="Active vehicles"
                  value={formatNumber(selectedDistrict.vehicles)}
                />

                <Detail
                  label="Energy demand"
                  value={`${selectedDistrict.energy} MW`}
                />

                <Detail
                  label="Road congestion"
                  value={`${selectedDistrict.congestion}%`}
                />
              </div>

              <div className="district-insight">
                <Sparkles size={16} />

                <div>
                  <strong>Operational insight</strong>

                  <p>
                    {selectedDistrict.congestion > 40
                      ? "Traffic pressure is elevated. Consider evaluating alternative traffic routing."
                      : "District conditions are currently stable under the baseline simulation."}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="scenario-empty">
              <Building2 size={23} />
              <strong>No district selected</strong>
              <p>District intelligence will appear here.</p>
            </div>
          )}
        </aside>
      </div>

      <div className="bottom-grid mv-digital-twin-footer">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">
                CITY INFRASTRUCTURE
              </div>

              <div className="panel-description">
                Simulated system indicators
              </div>
            </div>

            <span className="muted-tag">LIVE STATE</span>
          </div>

          <div className="operation-list">
            <Operation
              icon={Cloud}
              label="Weather conditions"
              value="Clear skies"
              status="Normal"
            />

            <Operation
              icon={Zap}
              label="Power grid"
              value={`${metrics.energyLoad} MW load`}
              status="Stable"
            />

            <Operation
              icon={Activity}
              label="Traffic network"
              value={`${metrics.congestion}% congestion`}
              status="Monitoring"
            />

            <Operation
              icon={ShieldAlert}
              label="Emergency services"
              value={`${metrics.activeIncidents} active events`}
              status="Monitoring"
            />
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">
                DISTRICT STATUS
              </div>

              <div className="panel-description">
                Current district health conditions
              </div>
            </div>

            <span className="muted-tag">
              {districts.length} DISTRICTS
            </span>
          </div>

          <div className="operation-list">
            {districts.map((district) => (
              <Operation
                key={district.id}
                icon={Building2}
                label={district.name}
                value={`${district.health}% district health`}
                status={district.status.toUpperCase()}
              />
            ))}
          </div>
        </section>
      </div>

      <footer className="app-footer">
        <span>MIRRORVERSE PLATFORM · DIGITAL TWIN 1.0</span>
        <span>ALL VALUES ARE SIMULATED</span>
      </footer>
    </div>
  );
}

/* ==========================================
   HELP CENTER
========================================== */

function HelpCenter() {
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Sparkles size={13} />
            PLATFORM DOCUMENTATION
          </div>

          <h1>Help & Support</h1>

          <p>
            Learn how to navigate and operate the MIRRORVERSE demo
            environment.
          </p>
        </div>
      </div>

      <div className="bottom-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">PLATFORM MODULES</div>

              <div className="panel-description">
                Overview of the available modules
              </div>
            </div>
          </div>

          <div className="operation-list">
            <Operation
              icon={LayoutDashboard}
              label="Command Center"
              value="Monitor city-wide operational metrics."
              status="Available"
            />

            <Operation
              icon={Map}
              label="Digital Twin"
              value="Explore the interactive 3D city."
              status="Available"
            />

            <Operation
              icon={Activity}
              label="Scenario Lab"
              value="Run deterministic city simulations."
              status="Available"
            />

            <Operation
              icon={Gauge}
              label="Analytics"
              value="Compare city and district performance."
              status="Available"
            />

            <Operation
              icon={BrainCircuit}
              label="AI Intelligence"
              value="Explore predictive forecasts, emerging risks, operational recommendations and Decision Intelligence comparisons."
              status="Available"
            />

            <Operation
              icon={ShieldAlert}
              label="Incident Center"
              value="Manage and review operational incidents."
              status="Available"
            />
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">QUICK GUIDANCE</div>

              <div className="panel-description">
                Important platform behavior
              </div>
            </div>
          </div>

          <div className="activity-list">
            <ActivityItem
              color="cyan"
              title="Global search"
              time="Ctrl + K"
              detail="Search modules, districts, incidents, and scenarios."
            />

            <ActivityItem
              color="violet"
              title="Notifications"
              time="Top navigation"
              detail="Review scenario updates and incident alerts."
            />

            <ActivityItem
              color="amber"
              title="Data backup"
              time="Settings"
              detail="Export or import your local MIRRORVERSE JSON backup, including supported historical simulation data."
            />

            <ActivityItem
              color="green"
              title="Demo data"
              time="Settings"
              detail="Restore the original Aether City demo environment."
            />

            <ActivityItem
              color="cyan"
              title="Predictive analytics"
              time="AI Intelligence"
              detail="Review historical simulation trends, estimated future conditions, forecast confidence and prediction timeframes."
            />

            <ActivityItem
              color="amber"
              title="Intelligent risk detection"
              time="AI Intelligence"
              detail="Identify potential infrastructure pressure, resource shortages, district risks and operational vulnerabilities."
            />

            <ActivityItem
              color="violet"
              title="Operational recommendations"
              time="AI Intelligence"
              detail="Review suggested actions, illustrative expected impacts, advantages and potential trade-offs. Recommendations do not execute automatically."
            />

            <ActivityItem
              color="green"
              title="Decision Intelligence"
              time="AI Intelligence"
              detail="Compare intervention alternatives, projected metric changes, implementation effort, operational risk and estimated outcomes."
            />
          </div>
        </section>
      </div>

      <footer className="app-footer">
        <span>MIRRORVERSE PLATFORM · HELP CENTER</span>
        <span>DEMO ENVIRONMENT</span>
      </footer>
    </div>
  );
}

/* ==========================================
   SCENARIO LAB
========================================== */

function ScenarioLab() {
  const [selectedScenario, setSelectedScenario] =
    useState<ScenarioType>("traffic-surge");

  const [intensity, setIntensity] = useState(65);
  const [targetDistrict, setTargetDistrict] = useState("all");
  const [runError, setRunError] = useState("");

  const districts = useCityStore((s) => s.districts);
  const metrics = useCityStore((s) => s.metrics);

  const confirmBeforeReset = useCityStore(
    (s) => s.settings.simulation.confirmBeforeReset
  );

  const scenarioHistory = useCityStore(
    (s) => s.scenarioHistory
  );

  const latestScenario = useCityStore(
    (s) => s.latestScenario
  );

  const runScenario = useCityStore((s) => s.runScenario);

  const clearScenarioHistory = useCityStore(
    (s) => s.clearScenarioHistory
  );

  const restoreBaseline = useCityStore(
    (s) => s.restoreBaseline
  );

  const validTargetDistrict =
    targetDistrict === "all" ||
    districts.some((district) => district.id === targetDistrict)
      ? targetDistrict
      : "all";

  const selectedDefinition =
    scenarioDefinitions.find(
      (scenario) => scenario.type === selectedScenario
    ) ?? scenarioDefinitions[0];

  const SelectedIcon = scenarioIcons[selectedScenario];

  const handleScenarioChange = (type: ScenarioType) => {
    setSelectedScenario(type);

    const definition = scenarioDefinitions.find(
      (scenario) => scenario.type === type
    );

    if (definition) {
      setIntensity(definition.defaultIntensity);
    }

    setRunError("");
  };

  const handleRunScenario = () => {
    try {
      setRunError("");

      runScenario(selectedScenario, {
        intensity,
        districtId: validTargetDistrict,
      });
    } catch (error) {
      setRunError(
        error instanceof Error
          ? error.message
          : "Unable to run the selected scenario."
      );
    }
  };

  const handleRestoreBaseline = () => {
    if (confirmBeforeReset) {
      const confirmed = window.confirm(
        "Restore the original city baseline? This will reset the current city state and incidents."
      );

      if (!confirmed) {
        return;
      }
    }

    restoreBaseline();
  };

  const handleClearHistory = () => {
    const confirmed = window.confirm(
      "Clear all scenario history and the latest result?"
    );

    if (confirmed) {
      clearScenarioHistory();
    }
  };

  return (
    <div className="content scenario-lab-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Sparkles size={13} />
            CITY SIMULATION ENVIRONMENT
          </div>

          <h1>Scenario Lab</h1>

          <p>
            Model disruptions, explore outcomes and evaluate city resilience.
          </p>
        </div>

        <div className="heading-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={handleRestoreBaseline}
          >
            <RotateCcw size={15} />
            Restore baseline
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={handleClearHistory}
          >
            <History size={15} />
            Clear history
          </button>
        </div>
      </div>

      <div className="scenario-status-banner">
        <div className="scenario-status-icon">
          <Activity size={19} />
        </div>

        <div className="scenario-status-copy">
          <strong>Simulation engine operational</strong>

          <span>
            Deterministic scenario calculations · Aether City demo environment
          </span>
        </div>

        <span className="live-indicator">
          <span className="status-dot" />
          READY
        </span>
      </div>

      <div className="scenario-layout">
        <section className="panel scenario-config-panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title">SCENARIO CONFIGURATION</div>

              <div className="panel-description">
                Configure a city event to simulate
              </div>
            </div>

            <SlidersHorizontal size={17} className="muted-icon" />
          </div>

          <div className="scenario-form-section">
            <label className="scenario-field-label">
              SELECT SCENARIO
            </label>

            <div className="scenario-options">
              {scenarioDefinitions.map((scenario) => {
                const Icon = scenarioIcons[scenario.type];

                return (
                  <button
                    key={scenario.type}
                    type="button"
                    className={`scenario-option ${
                      selectedScenario === scenario.type
                        ? "selected"
                        : ""
                    }`}
                    aria-pressed={selectedScenario === scenario.type}
                    onClick={() =>
                      handleScenarioChange(scenario.type)
                    }
                  >
                    <span
                      className={`scenario-option-icon ${scenarioColors[scenario.type]}`}
                    >
                      <Icon size={19} />
                    </span>

                    <span className="scenario-option-copy">
                      <strong>{scenario.name}</strong>

                      <small>{scenario.description}</small>
                    </span>

                    {selectedScenario === scenario.type && (
                      <CheckCircle2
                        size={17}
                        className="scenario-selected-check"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="scenario-form-section">
            <label
              className="scenario-field-label"
              htmlFor="scenario-district"
            >
              TARGET AREA
            </label>

            <div className="scenario-select-wrap">
              <Target size={16} />

              <select
                id="scenario-district"
                className="scenario-select"
                value={validTargetDistrict}
                onChange={(event) =>
                  setTargetDistrict(event.target.value)
                }
              >
                <option value="all">Entire city — all districts</option>

                {districts.map((district) => (
                  <option key={district.id} value={district.id}>
                    {district.name}
                  </option>
                ))}
              </select>

              <ChevronDown size={15} />
            </div>
          </div>

          <div className="scenario-form-section">
            <div className="scenario-intensity-heading">
              <label
                className="scenario-field-label"
                htmlFor="scenario-intensity"
              >
                SCENARIO INTENSITY
              </label>

              <strong>{intensity}%</strong>
            </div>

            <input
              id="scenario-intensity"
              className="scenario-range"
              type="range"
              min="1"
              max="100"
              value={intensity}
              onChange={(event) =>
                setIntensity(Number(event.target.value))
              }
              style={{
                background: `linear-gradient(to right, #55dfff ${intensity}%, #26364c ${intensity}%)`,
              }}
            />

            <div className="scenario-range-labels">
              <span>LOW IMPACT</span>
              <span>MODERATE</span>
              <span>EXTREME</span>
            </div>
          </div>

          <div className="scenario-preview">
            <div className="scenario-preview-icon">
              <SelectedIcon size={20} />
            </div>

            <div>
              <strong>{selectedDefinition.name}</strong>

              <p>{selectedDefinition.description}</p>

              <span>
                TARGET:{" "}
                {validTargetDistrict === "all"
                  ? "ALL DISTRICTS"
                  : districts
                      .find(
                        (district) =>
                          district.id === validTargetDistrict
                      )
                      ?.name.toUpperCase()}
              </span>
            </div>
          </div>

          {runError && (
            <div className="scenario-error" role="alert">
              <AlertTriangle size={16} />
              {runError}
            </div>
          )}

          <button
            type="button"
            className="scenario-run-button"
            onClick={handleRunScenario}
          >
            <Play size={17} fill="currentColor" />
            Run simulation
          </button>

          <p className="scenario-disclaimer">
            This operation updates the current simulated city state.
            Results are saved in local application storage.
          </p>
        </section>

        <div className="scenario-results-column">
          <section className="panel scenario-metrics-panel">
            <div className="panel-heading">
              <div>
                <div className="panel-title">
                  LIVE CITY METRICS
                </div>

                <div className="panel-description">
                  Current values after applied scenarios
                </div>
              </div>

              <span className="muted-tag">LIVE STATE</span>
            </div>

            <div className="scenario-metric-grid">
              <ScenarioMetric
                label="City health"
                value={`${metrics.health}%`}
                icon={Activity}
              />

              <ScenarioMetric
                label="Active vehicles"
                value={formatNumber(metrics.activeVehicles)}
                icon={Building2}
              />

              <ScenarioMetric
                label="Energy load"
                value={`${metrics.energyLoad} MW`}
                icon={Zap}
              />

              <ScenarioMetric
                label="Congestion"
                value={`${metrics.congestion}%`}
                icon={TrendingUp}
              />

              <ScenarioMetric
                label="Active incidents"
                value={String(metrics.activeIncidents)}
                icon={ShieldAlert}
              />
            </div>
          </section>

          <section className="panel scenario-result-panel">
            <div className="panel-heading">
              <div>
                <div className="panel-title">
                  LATEST SIMULATION RESULT
                </div>

                <div className="panel-description">
                  Outcome and operational recommendations
                </div>
              </div>

              <span className="muted-tag">ANALYSIS</span>
            </div>

            {latestScenario ? (
              <ScenarioResultView scenario={latestScenario} />
            ) : (
              <div className="scenario-empty">
                <div className="scenario-empty-icon">
                  <Activity size={25} />
                </div>

                <strong>No simulation results yet</strong>

                <p>
                  Configure a scenario and run your first simulation.
                  Results and recommendations will appear here.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="panel scenario-history-panel">
        <div className="panel-heading">
          <div>
            <div className="panel-title">SIMULATION HISTORY</div>

            <div className="panel-description">
              Previously executed scenarios and their outcomes
            </div>
          </div>

          <div className="history-count">
            <History size={14} />
            {scenarioHistory.length} RUNS
          </div>
        </div>

        {scenarioHistory.length > 0 ? (
          <div className="scenario-history-list">
            {scenarioHistory.map((scenario) => {
              const Icon = scenarioIcons[scenario.type];

              return (
                <div
                  className="scenario-history-row"
                  key={scenario.id}
                >
                  <div
                    className={`scenario-history-icon ${scenarioColors[scenario.type]}`}
                  >
                    <Icon size={17} />
                  </div>

                  <div className="scenario-history-main">
                    <strong>{scenario.name}</strong>

                    <span>
                      {scenario.districtId === "all"
                        ? "Entire city"
                        : districts.find(
                            (district) =>
                              district.id === scenario.districtId
                          )?.name ?? "Selected district"}
                      {" · "}
                      Intensity {scenario.intensity}%
                    </span>
                  </div>

                  <div className="scenario-history-health">
                    <span>HEALTH</span>

                    <strong>
                      {scenario.before.health}% → {scenario.after.health}%
                    </strong>
                  </div>

                  <div className="scenario-history-time">
                    <Clock3 size={13} />
                    {formatActivityDate(scenario.createdAt)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="scenario-history-empty">
            <History size={22} />

            <span>Your completed simulations will appear here.</span>
          </div>
        )}
      </section>

      <footer className="app-footer">
        <span>MIRRORVERSE PLATFORM · SCENARIO ENGINE 1.0</span>
        <span>DETERMINISTIC SIMULATED RESULTS</span>
      </footer>
    </div>
  );
}

/* ==========================================
   SCENARIO RESULT VIEW
========================================== */

function ScenarioResultView({
  scenario,
}: {
  scenario: {
    name: string;
    summary: string;
    recommendations: string[];
    before: ScenarioSnapshot;
    after: ScenarioSnapshot;
    createdAt: string;
    intensity: number;
  };
}) {
  const comparisons = [
    {
      label: "City health",
      before: scenario.before.health,
      after: scenario.after.health,
      suffix: "%",
    },
    {
      label: "Active vehicles",
      before: scenario.before.activeVehicles,
      after: scenario.after.activeVehicles,
      suffix: "",
    },
    {
      label: "Energy load",
      before: scenario.before.energyLoad,
      after: scenario.after.energyLoad,
      suffix: " MW",
    },
    {
      label: "Congestion",
      before: scenario.before.congestion,
      after: scenario.after.congestion,
      suffix: "%",
    },
    {
      label: "Active incidents",
      before: scenario.before.activeIncidents,
      after: scenario.after.activeIncidents,
      suffix: "",
    },
  ];

  return (
    <div className="scenario-result-content">
      <div className="scenario-result-heading">
        <div>
          <span className="result-overline">SIMULATION COMPLETED</span>

          <h3>{scenario.name}</h3>
        </div>

        <span className="result-success">
          <CheckCircle2 size={14} />
          COMPLETED
        </span>
      </div>

      <p className="scenario-result-summary">
        {scenario.summary}
      </p>

      <div className="comparison-heading">
        <span>METRIC COMPARISON</span>

        <div>
          <span className="comparison-before-dot" />
          Before

          <span className="comparison-after-dot" />
          After
        </div>
      </div>

      <div className="comparison-table">
        {comparisons.map((item) => {
          const difference = item.after - item.before;

          return (
            <div className="comparison-row" key={item.label}>
              <span className="comparison-label">
                {item.label}
              </span>

              <strong>
                {formatNumber(item.before)}
                {item.suffix}
              </strong>

              <span className="comparison-arrow">→</span>

              <strong>
                {formatNumber(item.after)}
                {item.suffix}
              </strong>

              <span
                className={`comparison-difference ${
                  difference > 0
                    ? "negative-change"
                    : difference < 0
                      ? "positive-change"
                      : ""
                }`}
              >
                {difference > 0 ? "+" : ""}
                {Number(difference.toFixed(1))}
                {item.suffix === "%" ? " pp" : ""}
              </span>
            </div>
          );
        })}
      </div>

      <div className="recommendation-section">
        <div className="recommendation-title">
          <Sparkles size={16} />
          OPERATIONAL RECOMMENDATIONS
        </div>

        {scenario.recommendations.map((recommendation, index) => (
          <div
            className="recommendation-item"
            key={`${index}-${recommendation}`}
          >
            <CheckCircle2 size={15} />
            <span>{recommendation}</span>
          </div>
        ))}
      </div>

      <div className="scenario-result-timestamp">
        <Clock3 size={13} />
        Executed {formatActivityDate(scenario.createdAt)}
      </div>
    </div>
  );
}

/* ==========================================
   REUSABLE METRIC COMPONENTS
========================================== */

function ScenarioMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Activity;
}) {
  return (
    <div className="scenario-metric-card">
      <div className="scenario-metric-icon">
        <Icon size={16} />
      </div>

      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MetricCard({
  title,
  value,
  change,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string;
  change: string;
  icon: typeof Activity;
  trend: "up" | "down";
}) {
  const Trend = trend === "up" ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{title}</span>

        <div className="metric-icon">
          <Icon size={17} />
        </div>
      </div>

      <div className="metric-value">{value}</div>

      <div className="metric-footer">
        <span className="metric-change">
          <Trend size={14} />
          {change}
        </span>

        <span>Current reading</span>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Operation({
  icon: Icon,
  label,
  value,
  status,
}: {
  icon: typeof Cloud;
  label: string;
  value: string;
  status: string;
}) {
  return (
    <div className="operation-row">
      <div className="operation-icon">
        <Icon size={17} />
      </div>

      <div className="operation-info">
        <strong>{label}</strong>
        <span>{value}</span>
      </div>

      <span className="operation-status">{status}</span>
    </div>
  );
}

function ActivityItem({
  color,
  title,
  time,
  detail,
}: {
  color: string;
  title: string;
  time: string;
  detail: string;
}) {
  return (
    <div className="activity-item">
      <span className={`activity-marker ${color}`} />

      <div className="activity-copy">
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>

      <span className="activity-time">{time}</span>
    </div>
  );
}
