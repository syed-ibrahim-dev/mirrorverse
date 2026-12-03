"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { VARIABLE_META } from "@/lib/presets";
import type { SimulationVariables, VariableKey } from "@/lib/types";

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`print-surface rounded-2xl border border-white/8 bg-[#101827] ${className}`}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
          <h2 className="text-sm font-medium text-white">{title}</h2>
          {action}
        </div>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Button({
  tone = "ghost",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "ghost" | "danger" }) {
  const tones = {
    primary: "bg-[#28D7F2] text-[#062028] hover:bg-[#6BE6F7]",
    ghost: "border border-white/10 bg-white/5 text-[#E7EEF8] hover:bg-white/10",
    danger: "border border-[#FF5263]/40 bg-[#FF5263]/10 text-[#FFB4BB] hover:bg-[#FF5263]/18",
  };
  return (
    <button
      {...props}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${className}`}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between gap-3 text-xs text-[#B7C3D6]">
        <span>{label}</span>
        {hint ? <span className="font-mono text-[#E7EEF8]">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function VariableFields({
  values,
  onChange,
  onCommit,
}: {
  values: SimulationVariables;
  onChange: (key: VariableKey, value: number) => void;
  onCommit?: (key: VariableKey, value: number) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {VARIABLE_META.map((variable) => (
        <Field key={variable.key} label={variable.label} hint={values[variable.key].toFixed(0)}>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={values[variable.key]}
            aria-label={variable.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={values[variable.key]}
            title={variable.hint}
            onChange={(event) => onChange(variable.key, Number(event.target.value))}
            onPointerUp={(event) => onCommit?.(variable.key, Number(event.currentTarget.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#1C2838] accent-[#28D7F2]"
          />
          <span className="mt-1 block text-[11px] text-[#7E90A8]">{variable.hint}</span>
        </Field>
      ))}
    </div>
  );
}

export function ToneText({ tone, children }: { tone: "good" | "watch" | "bad"; children: ReactNode }) {
  const color = tone === "good" ? "text-[#7EE0C6]" : tone === "watch" ? "text-[#FFB547]" : "text-[#FF5263]";
  return <span className={color}>{children}</span>;
}

export function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    nominal: "bg-[#12352C] text-[#7EE0C6]",
    good: "bg-[#12352C] text-[#7EE0C6]",
    open: "bg-[#3A2A12] text-[#FFB547]",
    strained: "bg-[#3A2A12] text-[#FFB547]",
    watch: "bg-[#3A2A12] text-[#FFB547]",
    acknowledged: "bg-[#2A2450] text-[#C6BAFF]",
    running: "bg-[#12343C] text-[#8BE7F6]",
    paused: "bg-[#2A2450] text-[#C6BAFF]",
    idle: "bg-white/5 text-[#B7C3D6]",
    resolved: "bg-white/5 text-[#B7C3D6]",
    critical: "bg-[#3F1720] text-[#FF8B96]",
    bad: "bg-[#3F1720] text-[#FF8B96]",
    high: "bg-[#3A2A12] text-[#FFB547]",
    medium: "bg-[#2A2450] text-[#C6BAFF]",
    low: "bg-[#12343C] text-[#8BE7F6]",
  };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] uppercase tracking-wide ${styles[status] ?? styles.idle}`}>
      {status}
    </span>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
      <p className="text-sm text-white">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#93A4BD]">{body}</p>
    </div>
  );
}
