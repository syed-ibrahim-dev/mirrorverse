"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  FileText,
  LayoutDashboard,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Siren,
  Sparkles,
} from "lucide-react";
import { toneForScore } from "@/lib/simulation";
import { selectOpenIncidentCount, useSim } from "@/lib/store";

const NAV = [
  { href: "/", label: "City Explorer", icon: Box },
  { href: "/dashboard", label: "Intelligence", icon: LayoutDashboard },
  { href: "/scenarios", label: "Scenario Studio", icon: Layers },
  { href: "/incidents", label: "Incidents", icon: Siren },
  { href: "/analyst", label: "AI Analyst", icon: Sparkles },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

const TITLES: Record<string, { kicker: string; title: string }> = {
  "/": { kicker: "Neo Meridian", title: "City Explorer" },
  "/dashboard": { kicker: "Live model", title: "City Intelligence" },
  "/scenarios": { kicker: "Experiments", title: "Scenario Studio" },
  "/incidents": { kicker: "Operations", title: "Incident Centre" },
  "/analyst": { kicker: "Briefing", title: "AI City Analyst" },
  "/reports": { kicker: "Export", title: "Simulation Reports" },
  "/settings": { kicker: "Workspace", title: "Settings" },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const page = TITLES[pathname] ?? { kicker: "Mirrorverse", title: "Neo Meridian" };
  const health = useSim((state) => state.snapshot.cityHealth);
  const openIncidents = useSim(selectOpenIncidentCount);
  const ready = useSim((state) => state.ready);

  return (
    <div className="min-h-screen bg-[#070B14] text-[#E7EEF8]">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-white/8 bg-[#0B1220] lg:flex">
        <div className="border-b border-white/8 px-5 py-5">
          <p className="text-[11px] tracking-[0.22em] text-[#28D7F2]">MIRRORVERSE</p>
          <p className="mt-1 text-sm text-[#93A4BD]">Digital twin · Neo Meridian</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
          {NAV.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} icon={item.icon} active={pathname === item.href} />
          ))}
        </nav>
        <div className="border-t border-white/8 px-5 py-4">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#93A4BD]">City health</p>
          <p className={`mt-1 font-mono text-2xl ${toneClass(toneForScore(health))}`}>{health.toFixed(1)}</p>
          <p className="mt-1 text-xs text-[#93A4BD]">{openIncidents} active incident{openIncidents === 1 ? "" : "s"}</p>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="no-print sticky top-0 z-20 border-b border-white/8 bg-[#070B14]/90 backdrop-blur-md">
          <div className="flex flex-col gap-3 px-4 py-3 md:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B72FF]">{page.kicker}</p>
              <h1 className="text-lg font-medium tracking-tight text-white">{page.title}</h1>
            </div>
            <SimulationControls />
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:hidden">
            {NAV.map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} icon={item.icon} active={pathname === item.href} compact />
            ))}
          </nav>
          {!ready ? <p className="px-4 pb-2 text-xs text-[#93A4BD] md:px-6">Restoring saved session…</p> : null}
        </header>
        <main className="px-4 py-5 md:px-6 md:py-6">{children}</main>
      </div>
    </div>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  compact = false,
}: {
  href: string;
  label: string;
  icon: typeof Box;
  active: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2 rounded-lg text-sm transition ${
        compact ? "shrink-0 px-3 py-2" : "px-3 py-2"
      } ${active ? "bg-white/8 text-white" : "text-[#B7C3D6] hover:bg-white/5 hover:text-white"}`}
    >
      <Icon size={16} strokeWidth={1.75} />
      {label}
    </Link>
  );
}

function SimulationControls() {
  const status = useSim((state) => state.status);
  const speed = useSim((state) => state.speed);
  const clock = useSim((state) => state.snapshot.clock);
  const reviewIndex = useSim((state) => state.reviewIndex);
  const start = useSim((state) => state.start);
  const pause = useSim((state) => state.pause);
  const reset = useSim((state) => state.reset);
  const setSpeed = useSim((state) => state.setSpeed);

  const running = status === "running";
  const label = running ? "Pause" : status === "paused" || reviewIndex != null ? "Resume" : "Start";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="rounded-lg border border-white/10 bg-[#101827] px-3 py-1.5 font-mono text-xs text-[#D7E7F5]">
        {clock}
        <span className="ml-2 text-[#93A4BD]">{running ? "Running" : status === "paused" ? "Paused" : "Idle"}</span>
      </div>
      <button
        type="button"
        onClick={() => (running ? pause() : start())}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#28D7F2] px-3 text-sm font-medium text-[#062028] transition hover:bg-[#6BE6F7]"
      >
        {running ? <Pause size={15} /> : <Play size={15} />}
        {label}
      </button>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-[#E7EEF8] transition hover:bg-white/10"
      >
        <RotateCcw size={15} />
        Reset
      </button>
      <div className="flex rounded-lg border border-white/10 bg-[#101827] p-0.5" role="group" aria-label="Simulation speed">
        {([1, 2, 5] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={speed === value}
            onClick={() => setSpeed(value)}
            className={`h-8 rounded-md px-2.5 font-mono text-xs ${speed === value ? "bg-white/10 text-white" : "text-[#93A4BD] hover:text-white"}`}
          >
            {value}x
          </button>
        ))}
      </div>
    </div>
  );
}

function toneClass(tone: "good" | "watch" | "bad"): string {
  if (tone === "good") return "text-[#7EE0C6]";
  if (tone === "watch") return "text-[#FFB547]";
  return "text-[#FF5263]";
}
