"use client";

import { useEffect } from "react";
import { persistedSchema } from "@/lib/schemas";
import { pickPersisted, STORAGE_KEY } from "@/lib/session";
import { useSim } from "@/lib/store";
import { AppShell } from "@/components/shell/app-shell";

let persistTimer: number | undefined;

function schedulePersist() {
  window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    const state = useSim.getState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pickPersisted(state)));
  }, 350);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const reducedMotion = useSim((state) => state.settings.reducedMotion);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = persistedSchema.safeParse(JSON.parse(raw));
        if (parsed.success) useSim.getState().hydrate(parsed.data);
        else useSim.getState().note("Saved session could not be read. Default city state restored.", "warning");
      } catch {
        useSim.getState().note("Saved session could not be read. Default city state restored.", "warning");
      }
    } else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      useSim.getState().updateSettings({ reducedMotion: true });
    }
    useSim.getState().markReady();
    const unsubscribe = useSim.subscribe(() => schedulePersist());
    const flush = () => {
      window.clearTimeout(persistTimer);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pickPersisted(useSim.getState())));
    };
    window.addEventListener("pagehide", flush);
    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reducedMotion);
    document.documentElement.classList.toggle("motion-ok", !reducedMotion);
  }, [reducedMotion]);

  return (
    <>
      <SimulationClock />
      <AppShell>{children}</AppShell>
    </>
  );
}

function SimulationClock() {
  const status = useSim((state) => state.status);
  const speed = useSim((state) => state.speed);
  const reviewIndex = useSim((state) => state.reviewIndex);

  useEffect(() => {
    if (status !== "running" || reviewIndex != null) return;
    const id = window.setInterval(() => useSim.getState().advance(), 1000 / speed);
    return () => window.clearInterval(id);
  }, [reviewIndex, speed, status]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      if (event.code !== "Space") return;
      event.preventDefault();
      const state = useSim.getState();
      if (state.status === "running") state.pause();
      else state.start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}
