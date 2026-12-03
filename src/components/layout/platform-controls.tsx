
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  AlertTriangle,
  Bell,
  BrainCircuit,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  Download,
  FileJson,
  Gauge,
  LayoutDashboard,
  LoaderCircle,
  Map,
  Search,
  Settings2,
  ShieldAlert,
  Trash2,
  Upload,
  X,
  RotateCcw,
  SlidersHorizontal,
  Monitor,
} from "lucide-react";

import { useCityStore } from "@/store/use-city-store";

import {
  defaultPlatformSettings,
} from "@/types/platform";

import type {
  PlatformNotification,
  PlatformSettings,
} from "@/types/platform";

const platformPages = [
  {
    label: "Command Center",
    icon: LayoutDashboard,
    description: "City operations overview",
  },
  {
    label: "Digital Twin",
    icon: Map,
    description: "Interactive 3D city",
  },
  {
    label: "Scenario Lab",
    icon: Activity,
    description: "Simulate city events",
  },
  {
    label: "Analytics",
    icon: Gauge,
    description: "City performance insights",
  },
  {
    label: "AI Intelligence",
    icon: BrainCircuit,
    description: "Automated risk intelligence",
  },
  {
    label: "Incident Center",
    icon: ShieldAlert,
    description: "Incident monitoring and response",
  },
  {
    label: "Settings",
    icon: Settings2,
    description: "Platform configuration and data management",
  },
];

type PlatformControlsProps = {
  onNavigate: (page: string) => void;
};

type BusyAction = "export" | "import" | "reset" | null;

function formatTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return date.toLocaleString();
}

function notificationColor(
  severity: PlatformNotification["severity"]
): string {
  switch (severity) {
    case "Critical":
      return "#ff647c";
    case "High":
      return "#ff9c62";
    case "Medium":
      return "#ffbe5c";
    case "Low":
      return "#55dfff";
    default:
      return "#a78bfa";
  }
}

function SettingToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="mv-setting-row">
      <div className="mv-setting-copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        className={`mv-switch ${checked ? "active" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

export function PlatformTopbarActions({
  onNavigate,
}: PlatformControlsProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [query, setQuery] = useState("");

  const searchRef = useRef<HTMLInputElement>(null);

  const districts = useCityStore((state) => state.districts);
  const incidents = useCityStore((state) => state.incidents);

  const scenarioHistory = useCityStore(
    (state) => state.scenarioHistory
  );

  const notifications = useCityStore(
    (state) => state.notifications
  );

  const markNotificationRead = useCityStore(
    (state) => state.markNotificationRead
  );

  const markAllNotificationsRead = useCityStore(
    (state) => state.markAllNotificationsRead
  );

  const clearNotifications = useCityStore(
    (state) => state.clearNotifications
  );

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  useEffect(() => {
    if (searchOpen) {
      searchRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationOpen(false);
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationOpen(false);
        setQuery("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      return platformPages.map((page) => ({
        id: page.label,
        title: page.label,
        description: page.description,
        category: "Platform",
        destination: page.label,
        districtId: undefined as string | undefined,
      }));
    }

    const pageResults = platformPages
      .filter((page) =>
        `${page.label} ${page.description}`
          .toLowerCase()
          .includes(normalized)
      )
      .map((page) => ({
        id: page.label,
        title: page.label,
        description: page.description,
        category: "Platform",
        destination: page.label,
        districtId: undefined as string | undefined,
      }));

    const districtResults = districts
      .filter((district) =>
        `${district.name} ${district.id}`
          .toLowerCase()
          .includes(normalized)
      )
      .map((district) => ({
        id: district.id,
        title: district.name,
        description: `${district.health}% health · ${district.congestion}% congestion`,
        category: "District",
        destination: "Digital Twin",
        districtId: district.id,
      }));

    const incidentResults = incidents
      .filter((incident) =>
        `${incident.title} ${incident.description} ${incident.districtName} ${incident.category}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 8)
      .map((incident) => ({
        id: incident.id,
        title: incident.title,
        description: `${incident.districtName} · ${incident.severity} · ${incident.status}`,
        category: "Incident",
        destination: "Incident Center",
        districtId: undefined as string | undefined,
      }));

    const scenarioResults = scenarioHistory
      .filter((scenario) =>
        `${scenario.name} ${scenario.summary}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 8)
      .map((scenario) => ({
        id: scenario.id,
        title: scenario.name,
        description: `Intensity ${scenario.intensity}% · ${new Date(
          scenario.createdAt
        ).toLocaleDateString()}`,
        category: "Scenario",
        destination: "Scenario Lab",
        districtId: undefined as string | undefined,
      }));

    return [
      ...pageResults,
      ...districtResults,
      ...incidentResults,
      ...scenarioResults,
    ].slice(0, 20);
  }, [query, districts, incidents, scenarioHistory]);

  const navigateToResult = (result: (typeof results)[number]) => {
    if (result.districtId) {
      useCityStore.getState().setSelectedDistrict(result.districtId);
    }

    onNavigate(result.destination);
    setSearchOpen(false);
    setNotificationOpen(false);
    setQuery("");
  };

  return (
    <>
      <div className="mv-global-actions">
        <button
          type="button"
          className="icon-button"
          aria-label="Open global search"
          aria-haspopup="dialog"
          aria-expanded={searchOpen}
          title="Search (Ctrl+K)"
          onClick={() => {
            setSearchOpen(true);
            setNotificationOpen(false);
          }}
        >
          <Search size={18} />
        </button>

        <button
          type="button"
          className="icon-button mv-notification-trigger"
          aria-label={`Notifications, ${unreadCount} unread`}
          aria-haspopup="dialog"
          aria-expanded={notificationOpen}
          title="Notifications"
          onClick={() => {
            setNotificationOpen((open) => !open);
            setSearchOpen(false);
          }}
        >
          <Bell size={18} />

          {unreadCount > 0 && (
            <span className="mv-notification-count">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </div>

      {searchOpen && (
        <div
          className="mv-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSearchOpen(false);
              setQuery("");
            }
          }}
        >
          <section
            className="mv-search-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Global search"
          >
            <div className="mv-search-input-row">
              <Search size={19} />

              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search modules, districts, incidents..."
                aria-label="Search MIRRORVERSE"
                autoComplete="off"
              />

              <kbd>ESC</kbd>

              <button
                type="button"
                className="mv-close-button"
                aria-label="Close search"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mv-search-results">
              <div className="mv-search-section-label">
                {query.trim()
                  ? `${results.length} SEARCH RESULTS`
                  : "QUICK NAVIGATION"}
              </div>

              {results.length > 0 ? (
                results.map((result) => (
                  <button
                    type="button"
                    className="mv-search-result"
                    key={`${result.category}-${result.id}`}
                    onClick={() => navigateToResult(result)}
                  >
                    <span className="mv-search-result-icon">
                      {result.category === "District" ? (
                        <Map size={17} />
                      ) : result.category === "Incident" ? (
                        <ShieldAlert size={17} />
                      ) : result.category === "Scenario" ? (
                        <Activity size={17} />
                      ) : result.destination === "Settings" ? (
                        <Settings2 size={17} />
                      ) : (
                        <ChevronRight size={17} />
                      )}
                    </span>

                    <span className="mv-search-result-copy">
                      <strong>{result.title}</strong>
                      <small>{result.description}</small>
                    </span>

                    <span className="mv-search-category">
                      {result.category}
                    </span>
                  </button>
                ))
              ) : (
                <div className="mv-empty-state">
                  <Search size={22} />
                  <strong>No matching results</strong>
                  <span>
                    Try another module, district, incident, or scenario.
                  </span>
                </div>
              )}
            </div>

            <div className="mv-search-footer">
              <span>Search across MIRRORVERSE</span>
              <span>CTRL + K</span>
            </div>
          </section>
        </div>
      )}

      {notificationOpen && (
        <div
          className="mv-popover-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setNotificationOpen(false);
            }
          }}
        >
          <section
            className="mv-notification-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Notification center"
          >
            <div className="mv-notification-heading">
              <div>
                <strong>Notifications</strong>
                <span>
                  {unreadCount} unread · {notifications.length} total
                </span>
              </div>

              <button
                type="button"
                className="mv-close-button"
                aria-label="Close notifications"
                onClick={() => setNotificationOpen(false)}
              >
                <X size={17} />
              </button>
            </div>

            {notifications.length > 0 && (
              <div className="mv-notification-toolbar">
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  disabled={unreadCount === 0}
                >
                  <CheckCheck size={14} />
                  Mark all read
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Clear all notifications? This action cannot be undone."
                      )
                    ) {
                      clearNotifications();
                    }
                  }}
                >
                  <Trash2 size={14} />
                  Clear all
                </button>
              </div>
            )}

            <div className="mv-notification-list">
              {notifications.length > 0 ? (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`mv-notification-item ${
                      notification.read ? "read" : "unread"
                    }`}
                  >
                    <span
                      className="mv-notification-severity"
                      style={{
                        backgroundColor: notificationColor(
                          notification.severity
                        ),
                        boxShadow: `0 0 10px ${notificationColor(
                          notification.severity
                        )}55`,
                      }}
                    />

                    <div className="mv-notification-content">
                      <div className="mv-notification-item-heading">
                        <strong>{notification.title}</strong>

                        {!notification.read && (
                          <span className="mv-unread-dot" />
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <span className="mv-notification-time">
                        <Clock3 size={12} />
                        {formatTime(notification.createdAt)}
                      </span>

                      {notification.relatedId && (
                        <button
                          type="button"
                          className="mv-notification-open"
                          onClick={() => {
                            if (
                              notification.category === "incident"
                            ) {
                              onNavigate("Incident Center");
                            } else if (
                              notification.category === "scenario"
                            ) {
                              onNavigate("Scenario Lab");
                            }

                            markNotificationRead(notification.id);
                            setNotificationOpen(false);
                          }}
                        >
                          Open related module
                          <ChevronRight size={13} />
                        </button>
                      )}
                    </div>

                    {!notification.read && (
                      <button
                        type="button"
                        className="mv-mark-read"
                        title="Mark as read"
                        aria-label={`Mark ${notification.title} as read`}
                        onClick={() =>
                          markNotificationRead(notification.id)
                        }
                      >
                        <Check size={14} />
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="mv-empty-state">
                  <Bell size={23} />
                  <strong>You&apos;re all caught up</strong>
                  <span>
                    New platform notifications will appear here.
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <style jsx>{`
        .mv-global-actions {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .mv-notification-trigger {
          position: relative;
        }

        .mv-notification-count {
          position: absolute;
          top: -5px;
          right: -5px;
          min-width: 17px;
          height: 17px;
          padding: 0 4px;
          display: grid;
          place-items: center;
          border: 2px solid #0d1525;
          border-radius: 20px;
          background: #ff647c;
          color: white;
          font-size: 9px;
          font-weight: 800;
        }

        .mv-modal-backdrop,
        .mv-popover-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(2, 7, 16, 0.72);
          backdrop-filter: blur(7px);
        }

        .mv-modal-backdrop {
          display: flex;
          justify-content: center;
          align-items: flex-start;
          padding: min(15vh, 130px) 20px 30px;
        }

        .mv-search-modal {
          width: min(650px, 100%);
          max-height: min(680px, 75vh);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid #2b405b;
          border-radius: 13px;
          background: #101b2d;
          box-shadow: 0 24px 90px rgba(0, 0, 0, 0.48);
        }

        .mv-search-input-row {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 17px 19px;
          border-bottom: 1px solid #26374e;
          color: #8da5c5;
        }

        .mv-search-input-row input {
          flex: 1;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: #f3f7ff;
          font: inherit;
          font-size: 14px;
        }

        .mv-search-input-row input::placeholder {
          color: #7287a5;
        }

        .mv-search-input-row kbd {
          padding: 4px 7px;
          border: 1px solid #30445f;
          border-radius: 5px;
          color: #91a5c5;
          font-size: 10px;
        }

        .mv-close-button {
          width: 29px;
          height: 29px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 6px;
          background: transparent;
          color: #91a5c5;
          cursor: pointer;
        }

        .mv-close-button:hover {
          background: #1b2a40;
          color: #fff;
        }

        .mv-search-results {
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 12px;
        }

        .mv-search-section-label {
          padding: 5px 8px 11px;
          color: #7188a8;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.1px;
        }

        .mv-search-result {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 9px;
          border: 1px solid transparent;
          border-radius: 8px;
          background: transparent;
          color: #f3f7ff;
          text-align: left;
          cursor: pointer;
        }

        .mv-search-result:hover {
          border-color: #2a4562;
          background: #17263b;
        }

        .mv-search-result-icon {
          width: 34px;
          height: 34px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid #2c435e;
          border-radius: 8px;
          background: #14243a;
          color: #55dfff;
        }

        .mv-search-result-copy {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .mv-search-result-copy strong {
          overflow: hidden;
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mv-search-result-copy small {
          overflow: hidden;
          color: #91a5c5;
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mv-search-category {
          padding: 4px 7px;
          border: 1px solid #2c405a;
          border-radius: 5px;
          color: #91a5c5;
          font-size: 9px;
        }

        .mv-search-footer {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          padding: 11px 17px;
          border-top: 1px solid #26374e;
          color: #7188a8;
          font-size: 10px;
        }

        .mv-popover-backdrop {
          background: transparent;
          backdrop-filter: none;
        }

        .mv-notification-panel {
          position: absolute;
          top: 68px;
          right: 25px;
          width: min(410px, calc(100vw - 28px));
          max-height: min(650px, calc(100vh - 90px));
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid #2b405b;
          border-radius: 12px;
          background: #101b2d;
          box-shadow: 0 20px 65px rgba(0, 0, 0, 0.45);
        }

        .mv-notification-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 17px;
          border-bottom: 1px solid #26374e;
        }

        .mv-notification-heading > div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .mv-notification-heading strong {
          color: #f3f7ff;
          font-size: 14px;
        }

        .mv-notification-heading span {
          color: #91a5c5;
          font-size: 10px;
        }

        .mv-notification-toolbar {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          padding: 9px 14px;
          border-bottom: 1px solid #26374e;
        }

        .mv-notification-toolbar button {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px;
          border: 0;
          background: transparent;
          color: #91a5c5;
          font-size: 10px;
          cursor: pointer;
        }

        .mv-notification-toolbar button:hover:not(:disabled) {
          color: #55dfff;
        }

        .mv-notification-toolbar button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .mv-notification-list {
          overflow-y: auto;
          overscroll-behavior: contain;
        }

        .mv-notification-item {
          position: relative;
          display: flex;
          gap: 11px;
          padding: 15px;
          border-bottom: 1px solid #202f44;
        }

        .mv-notification-item.unread {
          background: rgba(85, 223, 255, 0.035);
        }

        .mv-notification-item.read {
          opacity: 0.68;
        }

        .mv-notification-severity {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          margin-top: 5px;
          border-radius: 50%;
        }

        .mv-notification-content {
          min-width: 0;
          flex: 1;
        }

        .mv-notification-item-heading {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .mv-notification-item-heading strong {
          color: #f3f7ff;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .mv-unread-dot {
          width: 6px;
          height: 6px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #55dfff;
        }

        .mv-notification-content p {
          margin: 6px 0 8px;
          color: #91a5c5;
          font-size: 10px;
          line-height: 1.55;
          overflow-wrap: anywhere;
        }

        .mv-notification-time {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #7188a8;
          font-size: 9px;
        }

        .mv-notification-open {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          margin-top: 9px;
          padding: 0;
          border: 0;
          background: transparent;
          color: #55dfff;
          font-size: 10px;
          cursor: pointer;
        }

        .mv-mark-read {
          width: 26px;
          height: 26px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid #30445f;
          border-radius: 6px;
          background: transparent;
          color: #91a5c5;
          cursor: pointer;
        }

        .mv-mark-read:hover {
          border-color: #55dfff;
          color: #55dfff;
        }

        .mv-empty-state {
          min-height: 180px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 9px;
          padding: 25px;
          color: #7188a8;
          text-align: center;
        }

        .mv-empty-state strong {
          color: #dce8f8;
          font-size: 12px;
        }

        .mv-empty-state span {
          max-width: 240px;
          font-size: 10px;
          line-height: 1.5;
        }

        @media (max-width: 560px) {
          .mv-modal-backdrop {
            padding: 9vh 10px 15px;
          }

          .mv-search-modal {
            max-height: 82vh;
          }

          .mv-notification-panel {
            top: 62px;
            right: 10px;
          }

          .mv-search-category {
            display: none;
          }

          .mv-search-input-row {
            gap: 9px;
            padding: 14px;
          }

          .mv-search-footer {
            font-size: 9px;
          }
        }
      `}</style>
    </>
  );
}

export function PlatformSettingsPage() {
  const settings = useCityStore((state) => state.settings);

  const updateSettings = useCityStore(
    (state) => state.updateSettings
  );

  const notifications = useCityStore(
    (state) => state.notifications
  );

  const incidents = useCityStore((state) => state.incidents);

  const scenarioHistory = useCityStore(
    (state) => state.scenarioHistory
  );

  const historicalSnapshots = useCityStore(
    (state) => state.historicalSnapshots
  );

  const districts = useCityStore((state) => state.districts);

  const metrics = useCityStore((state) => state.metrics);

  const selectedDistrictId = useCityStore(
    (state) => state.selectedDistrictId
  );

  const simulationStatus = useCityStore(
    (state) => state.simulationStatus
  );

  const simulationTime = useCityStore(
    (state) => state.simulationTime
  );

  const overlays = useCityStore((state) => state.overlays);

  const latestScenario = useCityStore(
    (state) => state.latestScenario
  );

  const resetSimulation = useCityStore(
    (state) => state.resetSimulation
  );

  const clearNotifications = useCityStore(
    (state) => state.clearNotifications
  );

  const importPlatformData = useCityStore(
    (state) => state.importPlatformData
  );

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<
    "success" | "error"
  >("success");

  const [busyAction, setBusyAction] = useState<BusyAction>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isBusy = busyAction !== null;

  const activeIncidents = incidents.filter(
    (incident) => incident.status !== "Resolved"
  ).length;

  const updateNotificationSetting = (
    key: keyof PlatformSettings["notifications"],
    value: boolean
  ) => {
    updateSettings({
      notifications: {
        ...settings.notifications,
        [key]: value,
      },
    });
  };

  const updateDisplaySetting = (
    key: keyof PlatformSettings["display"],
    value: boolean
  ) => {
    updateSettings({
      display: {
        ...settings.display,
        [key]: value,
      },
    });
  };

  const updateSimulationSetting = (
    key: keyof PlatformSettings["simulation"],
    value: boolean
  ) => {
    updateSettings({
      simulation: {
        ...settings.simulation,
        [key]: value,
      },
    });
  };

  const showMessage = (
    text: string,
    type: "success" | "error" = "success"
  ) => {
    setMessage(text);
    setMessageType(type);
  };

  const exportBackup = async () => {
    if (isBusy) return;

    setBusyAction("export");

    try {
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });

      const backup = {
        format: "MIRRORVERSE_BACKUP",
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
          districts,
          metrics,
          selectedDistrictId,
          simulationStatus,
          simulationTime,
          overlays,
          scenarioHistory,
          historicalSnapshots,
          latestScenario,
          incidents,
          notifications,
          settings,
        },
      };

      const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = `mirrorverse-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

      showMessage("Platform backup exported successfully.");
    } catch {
      showMessage("Unable to export the platform backup.", "error");
    } finally {
      setBusyAction(null);
    }
  };

  const importBackup = async (file: File) => {
    if (isBusy) return;

    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Backup file exceeds the 10 MB limit.");
      }

      setBusyAction("import");

      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });

      const fileContents = await file.text();
      const parsed: unknown = JSON.parse(fileContents);

      if (
        !window.confirm(
          "Import this backup? Your current city state, scenarios, incidents, notifications, and settings will be replaced."
        )
      ) {
        return;
      }

      importPlatformData(parsed);

      showMessage("Backup imported successfully.");
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : "Unable to import this backup.",
        "error"
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setBusyAction(null);
    }
  };

  const resetDemoData = async () => {
    if (isBusy) return;

    if (
      settings.simulation.confirmBeforeReset &&
      !window.confirm(
        "Reset MIRRORVERSE demo data? This will restore the original city, remove scenario history, reset incidents, and clear notifications. This cannot be undone."
      )
    ) {
      return;
    }

    setBusyAction("reset");

    try {
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });

      resetSimulation();
      clearNotifications();

      updateSettings({
        notifications: {
          ...defaultPlatformSettings.notifications,
        },
        display: {
          ...defaultPlatformSettings.display,
        },
        simulation: {
          ...defaultPlatformSettings.simulation,
        },
      });

      showMessage("Demo environment restored to its defaults.");
    } catch {
      showMessage(
        "Unable to reset the demo environment.",
        "error"
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="content mv-settings-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Settings2 size={13} />
            PLATFORM CONFIGURATION
          </div>

          <h1>Settings</h1>

          <p>
            Configure MIRRORVERSE preferences, manage your data, and
            control the simulation environment.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`mv-settings-message ${messageType}`}
          role="status"
          aria-live={messageType === "error" ? "assertive" : "polite"}
        >
          {messageType === "success" ? (
            <Check size={16} />
          ) : (
            <AlertTriangle size={16} />
          )}

          <span>{message}</span>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="mv-settings-grid">
        <section className="panel mv-settings-panel">
          <div className="mv-settings-section-heading">
            <div className="mv-settings-section-icon cyan">
              <Bell size={18} />
            </div>

            <div>
              <h2>Notification preferences</h2>
              <p>Choose which platform events generate alerts.</p>
            </div>
          </div>

          <SettingToggle
            title="Incident alerts "
            description=" Notify when new incidents are registered."
            checked={settings.notifications.incidentAlerts}
            onChange={(value) =>
              updateNotificationSetting("incidentAlerts", value)
            }
          />

          <SettingToggle
            title="Scenario updates"
            description=" Notify when a city simulation completes."
            checked={settings.notifications.scenarioUpdates}
            onChange={(value) =>
              updateNotificationSetting("scenarioUpdates", value)
            }
          />

          <SettingToggle
            title="Incident status changes"
            description=" Notify when an incident status is updated."
            checked={settings.notifications.statusChanges}
            onChange={(value) =>
              updateNotificationSetting("statusChanges", value)
            }
          />
        </section>

        <section className=" panel mv-settings-panel">
          <div className="mv-settings-section-heading">
            <div className="mv-settings-section-icon violet">
              <Monitor size={18} />
            </div>

            <div>
              <h2>Display preferences</h2>
              <p>Adjust the visual behavior of the platform.</p>
            </div>
          </div>

          <SettingToggle
            title="Compact mode"
            description=" Use a denser layout where supported."
            checked={settings.display.compactMode}
            onChange={(value) =>
              updateDisplaySetting("compactMode", value)
            }
          />

          <SettingToggle
            title="Interface animations"
            description=" Enable animated interface transitions."
            checked={settings.display.animations}
            onChange={(value) =>
              updateDisplaySetting("animations", value)
            }
          />
        </section>

        <section className="panel mv-settings-panel">
          <div className="mv-settings-section-heading">
            <div className="mv-settings-section-icon amber">
              <SlidersHorizontal size={18} />
            </div>

            <div>
              <h2>Simulation preferences</h2>
              <p>Control simulation safety behavior.</p>
            </div>
          </div>

          <SettingToggle
            title="Confirm before reset"
            description=" Require confirmation before restoring demo data."
            checked={settings.simulation.confirmBeforeReset}
            onChange={(value) =>
              updateSimulationSetting("confirmBeforeReset", value)
            }
          />
        </section>

        <section className="panel mv-settings-panel">
          <div className="mv-settings-section-heading">
            <div className="mv-settings-section-icon cyan">
              <FileJson size={18} />
            </div>

            <div>
              <h2>Data management</h2>
              <p>Export or restore your local platform data.</p>
            </div>
          </div>

          <div className="mv-data-description">
            Your backup includes district state, metrics, simulation
            history, incidents, notifications, and platform settings.
          </div>

          <div className="mv-data-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => void exportBackup()}
              disabled={isBusy}
            >
              {busyAction === "export" ? (
                <LoaderCircle size={15} className="mv-spin" />
              ) : (
                <Download size={15} />
              )}

              {busyAction === "export"
                ? "Preparing backup..."
                : "Export JSON backup"}
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
            >
              {busyAction === "import" ? (
                <LoaderCircle size={15} className="mv-spin" />
              ) : (
                <Upload size={15} />
              )}

              {busyAction === "import"
                ? "Importing backup..."
                : "Import backup"}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              hidden
              disabled={isBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (file) {
                  void importBackup(file);
                }
              }}
            />
          </div>

          <div className="mv-data-note">
            <AlertTriangle size={14} />
            Importing a backup replaces the current local platform state.
          </div>
        </section>

        <section className="panel mv-settings-panel mv-danger-panel">
          <div className="mv-settings-section-heading">
            <div className="mv-settings-section-icon red">
              <RotateCcw size={18} />
            </div>

            <div>
              <h2>Demo environment reset</h2>
              <p>Restore the original Aether City demo environment.</p>
            </div>
          </div>

          <p className="mv-danger-description">
            This resets district metrics, simulation time, scenario
            history, incidents, and notifications. Your platform
            preferences will also return to their defaults.
          </p>

          <button
            type="button"
            className="mv-danger-button"
            onClick={() => void resetDemoData()}
            disabled={isBusy}
          >
            {busyAction === "reset" ? (
              <LoaderCircle size={15} className="mv-spin" />
            ) : (
              <Trash2 size={15} />
            )}

            {busyAction === "reset"
              ? "Restoring demo environment..."
              : "Reset demo data"}
          </button>
        </section>

        <section className="panel mv-settings-panel">
          <div className="mv-settings-section-heading">
            <div className="mv-settings-section-icon green">
              <Activity size={18} />
            </div>

            <div>
              <h2>Platform overview</h2>
              <p>Current local environment information.</p>
            </div>
          </div>

          <div className="mv-overview-list">
            <div>
              <span>Environment</span>
              <strong>Aether City · Demo</strong>
            </div>

            <div>
              <span>Districts</span>
              <strong>{districts.length}</strong>
            </div>

            <div>
              <span>Active incidents</span>
              <strong>{activeIncidents}</strong>
            </div>

            <div>
              <span>Scenario records</span>
              <strong>{scenarioHistory.length}</strong>
            </div>

            <div>
              <span>Notifications</span>
              <strong>{notifications.length}</strong>
            </div>
          </div>
        </section>
      </div>

      <footer className="app-footer">
        <span>MIRRORVERSE PLATFORM · SETTINGS 1.0</span>
        <span>LOCAL PREFERENCES AND DATA STORAGE</span>
      </footer>

      <style jsx>{`
        .mv-settings-page {
          min-height: 100%;
        }

        .mv-settings-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          align-items: stretch;
        }

        .mv-settings-panel {
          min-width: 0;
          padding: 22px;
        }

        .mv-settings-section-heading {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 20px;
        }

        .mv-settings-section-icon {
          width: 40px;
          height: 40px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid #2c405a;
          border-radius: 9px;
          background: #17283e;
        }

        .mv-settings-section-icon.cyan {
          color: #55dfff;
        }

        .mv-settings-section-icon.violet {
          color: #a78bfa;
        }

        .mv-settings-section-icon.amber {
          color: #ffbe5c;
        }

        .mv-settings-section-icon.red {
          color: #ff647c;
        }

        .mv-settings-section-icon.green {
          color: #35d6a0;
        }

        .mv-settings-section-heading > div:last-child {
          min-width: 0;
        }

        .mv-settings-section-heading h2 {
          margin: 0 0 6px;
          color: #f3f7ff;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.4;
        }

        .mv-settings-section-heading p {
          margin: 0;
          color: #91a5c5;
          font-size: 10px;
          line-height: 1.6;
        }

        .mv-setting-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 18px;
          padding: 17px 0;
          border-top: 1px solid #26374e;
        }

        .mv-setting-copy {
          min-width: 0;
          flex: 1;
          display: flex !important;
          flex-direction: column !important;
          align-items: flex-start;
          gap: 10px !important;
        }

        .mv-setting-copy strong {
          display: block;
          margin: 0 0 2px;
          color: #e5eefb;
          font-size: 11px;
          font-weight: 700;
          line-height: 1.5;
        }

        .mv-setting-copy span {
          display: block;
          max-width: 340px;
          margin: 0;
          padding-top: 2px;
          color: #91a5c5;
          font-size: 10px;
          line-height: 1.7;
        }

        .mv-switch {
          width: 39px;
          height: 22px;
          flex-shrink: 0;
          margin-top: 1px;
          padding: 3px;
          border: 1px solid #3a4d66;
          border-radius: 30px;
          background: #26374e;
          cursor: pointer;
          transition:
            background 160ms ease,
            border-color 160ms ease;
        }

        .mv-switch span {
          width: 14px;
          height: 14px;
          display: block;
          border-radius: 50%;
          background: #d7e2f2;
          transition: transform 160ms ease;
        }

        .mv-switch.active {
          border-color: #3ba8c7;
          background: #187c9a;
        }

        .mv-switch.active span {
          transform: translateX(16px);
          background: #fff;
        }

        .mv-switch:focus-visible {
          outline: 2px solid #55dfff;
          outline-offset: 3px;
        }

        .mv-data-description {
          margin-bottom: 19px;
          color: #91a5c5;
          font-size: 11px;
          line-height: 1.8;
        }

        .mv-data-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .mv-data-actions button:disabled,
        .mv-danger-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          box-shadow: none;
        }

        .mv-data-actions button:disabled {
          filter: grayscale(0.2);
        }

        .mv-data-note {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 17px;
          color: #ffbe5c;
          font-size: 10px;
          line-height: 1.7;
        }

        .mv-data-note :global(svg) {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .mv-danger-panel {
          border-color: rgba(255, 100, 124, 0.35);
        }

        .mv-danger-description {
          margin: 0 0 18px;
          color: #91a5c5;
          font-size: 10px;
          line-height: 1.8;
        }

        .mv-danger-button {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0 13px;
          border: 1px solid rgba(255, 100, 124, 0.45);
          border-radius: 7px;
          background: rgba(255, 100, 124, 0.1);
          color: #ff8496;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition:
            background 160ms ease,
            border-color 160ms ease;
        }

        .mv-danger-button:hover:not(:disabled) {
          border-color: rgba(255, 100, 124, 0.7);
          background: rgba(255, 100, 124, 0.18);
        }

        .mv-overview-list > div {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          padding: 13px 0;
          border-top: 1px solid #26374e;
          font-size: 10px;
          line-height: 1.5;
        }

        .mv-overview-list span {
          color: #91a5c5;
        }

        .mv-overview-list strong {
          color: #e6f0ff;
          text-align: right;
        }

        .mv-settings-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 17px;
          padding: 13px 15px;
          border: 1px solid #2b5360;
          border-radius: 8px;
          background: rgba(53, 214, 160, 0.07);
          color: #65e4b7;
          font-size: 11px;
          line-height: 1.6;
        }

        .mv-settings-message.error {
          border-color: rgba(255, 100, 124, 0.4);
          background: rgba(255, 100, 124, 0.07);
          color: #ff8496;
        }

        .mv-settings-message > svg {
          flex-shrink: 0;
        }

        .mv-settings-message span {
          min-width: 0;
          flex: 1;
          overflow-wrap: anywhere;
        }

        .mv-settings-message button {
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: 0;
          background: transparent;
          color: inherit;
          cursor: pointer;
        }

        .mv-spin {
          animation: mv-spin 1s linear infinite;
        }

        @keyframes mv-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 850px) {
          .mv-settings-grid {
            grid-template-columns: 1fr;
          }

          .mv-settings-panel {
            padding: 19px;
          }
        }

        @media (max-width: 480px) {
          .mv-settings-panel {
            padding: 15px;
          }

          .mv-settings-section-heading {
            gap: 10px;
          }

          .mv-setting-row {
            gap: 12px;
          }

          .mv-setting-copy {
            gap: 9px !important;
          }

          .mv-data-actions {
            flex-direction: column;
          }

          .mv-data-actions button {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .mv-spin {
            animation-duration: 2s;
          }

          .mv-switch,
          .mv-switch span {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
