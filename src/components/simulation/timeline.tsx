"use client";

import { useSim } from "@/lib/store";

export function Timeline() {
  const history = useSim((state) => state.history);
  const reviewIndex = useSim((state) => state.reviewIndex);
  const setReviewIndex = useSim((state) => state.setReviewIndex);
  const tick = useSim((state) => state.tick);
  const value = reviewIndex ?? Math.max(0, history.length - 1);
  const point = history[value];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs text-[#93A4BD]">
        <span>Timeline</span>
        <span className="font-mono text-[#E7EEF8]">{point?.clock ?? "—"} · tick {tick}</span>
      </div>
      <input
        type="range"
        min={0}
        max={Math.max(0, history.length - 1)}
        step={1}
        value={value}
        aria-label="Simulation timeline"
        disabled={history.length < 2}
        onChange={(event) => setReviewIndex(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#1C2838] accent-[#8B72FF] disabled:cursor-default"
      />
      <div className="mt-2 flex items-center justify-between text-[11px] text-[#7E90A8]">
        <span>{history[0]?.timeLabel}</span>
        {reviewIndex != null ? (
          <button type="button" className="text-[#28D7F2] hover:underline" onClick={() => setReviewIndex(null)}>
            Return to live
          </button>
        ) : (
          <span>Live</span>
        )}
        <span>{history[history.length - 1]?.timeLabel}</span>
      </div>
    </div>
  );
}
