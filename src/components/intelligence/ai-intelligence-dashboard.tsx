"use client";

import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Gauge,
  Lightbulb,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

import { useCityStore } from "@/store/use-city-store";

import {
  analyzeCityIntelligence,
  type IntelligencePriority,
} from "@/lib/intelligence-engine";

import { analyzeDecisionIntelligence } from "@/lib/decision-intelligence-engine";

const priorityColors: Record<IntelligencePriority, string> = {
  Critical: "#ff647c",
  High: "#ff9d5c",
  Medium: "#ffbe5c",
  Low: "#35d6a0",
};

const priorityBackgrounds: Record<IntelligencePriority, string> = {
  Critical: "rgba(255, 100, 124, 0.10)",
  High: "rgba(255, 157, 92, 0.10)",
  Medium: "rgba(255, 190, 92, 0.10)",
  Low: "rgba(53, 214, 160, 0.10)",
};

const incidentSeverityRank: Record<
  "Critical" | "High" | "Medium" | "Low",
  number
> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function getPriorityIcon(priority: IntelligencePriority) {
  if (priority === "Critical") return ShieldAlert;
  if (priority === "High") return AlertTriangle;
  if (priority === "Medium") return Activity;
  return CheckCircle2;
}

function getScoreLabel(score: number) {
  if (score >= 80) return "Excellent";
  if (score >= 65) return "Stable";
  if (score >= 45) return "Needs attention";
  return "Critical condition";
}

function getScoreColor(score: number) {
  if (score >= 80) return "#35d6a0";
  if (score >= 65) return "#55dfff";
  if (score >= 45) return "#ffbe5c";
  return "#ff647c";
}

function getDecisionScoreColor(score: number) {
  if (score >= 80) return "#35d6a0";
  if (score >= 65) return "#55dfff";
  if (score >= 45) return "#ffbe5c";
  return "#ff647c";
}

function formatTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatImpactNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export default function AIIntelligenceDashboard() {
  const districts = useCityStore((state) => state.districts);
  const metrics = useCityStore((state) => state.metrics);
  const latestScenario = useCityStore((state) => state.latestScenario);

  const historicalSnapshots = useCityStore(
    (state) => state.historicalSnapshots
  );

  const incidents = useCityStore((state) => state.incidents);

  const setSelectedDistrict = useCityStore(
    (state) => state.setSelectedDistrict
  );

  const activeIncidents = useMemo(
    () =>
      incidents
        .filter((incident) => incident.status !== "Resolved")
        .slice()
        .sort((a, b) => {
          const severityDifference =
            incidentSeverityRank[b.severity] -
            incidentSeverityRank[a.severity];

          if (severityDifference !== 0) {
            return severityDifference;
          }

          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          );
        }),
    [incidents]
  );

  const resolvedIncidentCount = useMemo(
    () =>
      incidents.filter((incident) => incident.status === "Resolved")
        .length,
    [incidents]
  );

  const intelligence = useMemo(
    () =>
      analyzeCityIntelligence(
        districts,
        metrics,
        latestScenario,
        historicalSnapshots
      ),
    [districts, metrics, latestScenario, historicalSnapshots]
  );

  const decisionIntelligence = useMemo(
    () => analyzeDecisionIntelligence(metrics, districts),
    [metrics, districts]
  );

  const recommendedAlternative =
    decisionIntelligence.alternatives.find(
      (alternative) =>
        alternative.id === decisionIntelligence.recommendedAlternativeId
    ) ?? null;

  const criticalCount = intelligence.alerts.filter(
    (alert) => alert.priority === "Critical"
  ).length;

  const highCount = intelligence.alerts.filter(
    (alert) => alert.priority === "High"
  ).length;

  const mediumCount = intelligence.alerts.filter(
    (alert) => alert.priority === "Medium"
  ).length;

  const criticalRiskCount = intelligence.risks.filter(
    (risk) => risk.priority === "Critical"
  ).length;

  const highRiskCount = intelligence.risks.filter(
    (risk) => risk.priority === "High"
  ).length;

  const criticalPredictionCount = intelligence.predictions.filter(
    (prediction) => prediction.priority === "Critical"
  ).length;

  const highPredictionCount = intelligence.predictions.filter(
    (prediction) => prediction.priority === "High"
  ).length;

  const scoreColor = getScoreColor(intelligence.score);

  return (
    <div className="content intelligence-page">
      <style>{`
        .intelligence-page {
          --intel-bg: #080d18;
          --intel-panel: #111d32;
          --intel-border: #24344b;
          --intel-text: #f3f7ff;
          --intel-muted: #91a5c5;
          --intel-cyan: #55dfff;
          color: var(--intel-text);
        }

        .intel-hero {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.65fr);
          gap: 18px;
          margin-bottom: 20px;
        }

        .intel-overview-card,
        .intel-score-card,
        .intel-panel {
          background: linear-gradient(145deg, #111d32, #0e192b);
          border: 1px solid var(--intel-border);
          border-radius: 15px;
        }

        .intel-overview-card {
          padding: 23px;
          position: relative;
          overflow: hidden;
        }

        .intel-overview-card:after {
          content: "";
          position: absolute;
          width: 240px;
          height: 240px;
          right: -110px;
          top: -130px;
          border-radius: 50%;
          background: rgba(85, 223, 255, 0.07);
          filter: blur(12px);
          pointer-events: none;
        }

        .intel-overview-top {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 22px;
        }

        .intel-brain-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          color: #55dfff;
          background: rgba(85, 223, 255, 0.1);
          border: 1px solid rgba(85, 223, 255, 0.18);
        }

        .intel-overview-top strong {
          display: block;
          font-size: 13px;
          letter-spacing: 0.04em;
        }

        .intel-overview-top span {
          display: block;
          color: var(--intel-muted);
          font-size: 10px;
          margin-top: 4px;
          letter-spacing: 0.08em;
        }

        .intel-main-summary {
          font-size: 21px;
          line-height: 1.4;
          font-weight: 650;
          max-width: 650px;
          margin: 0 0 11px;
          letter-spacing: -0.025em;
        }

        .intel-summary-copy {
          color: var(--intel-muted);
          font-size: 12px;
          line-height: 1.7;
          max-width: 620px;
          margin: 0;
        }

        .intel-overview-footer {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 22px;
          padding-top: 15px;
          border-top: 1px solid rgba(145, 165, 197, 0.13);
        }

        .intel-engine-status {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #35d6a0;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.07em;
        }

        .intel-engine-status i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #35d6a0;
          box-shadow: 0 0 10px rgba(53, 214, 160, 0.55);
        }

        .intel-overview-footer small {
          color: var(--intel-muted);
          font-size: 10px;
        }

        .intel-score-card {
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 220px;
        }

        .intel-score-heading {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: var(--intel-muted);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.09em;
        }

        .intel-score-ring {
          width: 130px;
          height: 130px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          margin: 15px 0 10px;
          position: relative;
          background: conic-gradient(
            ${scoreColor} 0deg,
            ${scoreColor} ${intelligence.score * 3.6}deg,
            rgba(145, 165, 197, 0.12) ${intelligence.score * 3.6}deg,
            rgba(145, 165, 197, 0.12) 360deg
          );
        }

        .intel-score-ring:before {
          content: "";
          position: absolute;
          inset: 8px;
          border-radius: 50%;
          background: #101b2e;
          border: 1px solid rgba(145, 165, 197, 0.1);
        }

        .intel-score-number {
          position: relative;
          z-index: 1;
          text-align: center;
        }

        .intel-score-number strong {
          display: block;
          font-size: 34px;
          line-height: 1;
          letter-spacing: -0.05em;
          color: ${scoreColor};
        }

        .intel-score-number span {
          display: block;
          color: var(--intel-muted);
          font-size: 9px;
          margin-top: 6px;
          letter-spacing: 0.12em;
        }

        .intel-score-status {
          font-size: 12px;
          font-weight: 700;
          color: ${scoreColor};
        }

        .intel-score-caption {
          color: var(--intel-muted);
          font-size: 10px;
          margin-top: 5px;
        }

        .intel-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 24px 0 13px;
        }

        .intel-section-heading h2 {
          font-size: 12px;
          font-weight: 750;
          letter-spacing: 0.075em;
          margin: 0;
        }

        .intel-section-heading p {
          color: var(--intel-muted);
          font-size: 10px;
          margin: 5px 0 0;
        }

        .intel-section-meta {
          color: var(--intel-muted);
          font-size: 10px;
          white-space: nowrap;
        }

        .intel-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 13px;
        }

        .intel-kpi {
          border: 1px solid var(--intel-border);
          background: #101b2e;
          border-radius: 12px;
          padding: 15px;
          min-width: 0;
        }

        .intel-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .intel-kpi-top span {
          color: var(--intel-muted);
          font-size: 10px;
          font-weight: 650;
          letter-spacing: 0.045em;
        }

        .intel-kpi-icon {
          width: 29px;
          height: 29px;
          display: grid;
          place-items: center;
          border-radius: 9px;
          color: var(--intel-cyan);
          background: rgba(85, 223, 255, 0.08);
        }

        .intel-kpi strong {
          display: block;
          font-size: 25px;
          letter-spacing: -0.04em;
          margin-top: 13px;
        }

        .intel-kpi small {
          display: block;
          color: var(--intel-muted);
          font-size: 10px;
          margin-top: 5px;
        }

        .intel-two-column {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(300px, 0.8fr);
          gap: 15px;
          align-items: start;
        }

        .intel-panel {
          padding: 18px;
          min-width: 0;
        }

        .intel-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 16px;
        }

        .intel-panel-heading h3 {
          font-size: 11px;
          letter-spacing: 0.075em;
          margin: 0;
        }

        .intel-panel-heading p {
          color: var(--intel-muted);
          font-size: 10px;
          margin: 5px 0 0;
        }

        .intel-count {
          min-width: 26px;
          height: 25px;
          padding: 0 8px;
          border-radius: 7px;
          display: grid;
          place-items: center;
          color: #55dfff;
          background: rgba(85, 223, 255, 0.09);
          font-size: 10px;
          font-weight: 750;
        }

        .intel-alert-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .intel-alert {
          display: flex;
          gap: 11px;
          align-items: flex-start;
          padding: 12px;
          border: 1px solid rgba(145, 165, 197, 0.12);
          border-radius: 10px;
          background: rgba(8, 13, 24, 0.28);
        }

        .intel-alert-icon {
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          border-radius: 9px;
          display: grid;
          place-items: center;
        }

        .intel-alert-content {
          min-width: 0;
          flex: 1;
        }

        .intel-alert-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .intel-alert-title-row strong {
          font-size: 11px;
          line-height: 1.5;
        }

        .intel-priority {
          display: inline-flex;
          align-items: center;
          border-radius: 5px;
          padding: 4px 6px;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.06em;
          white-space: nowrap;
        }

        .intel-alert-content p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.6;
          margin: 5px 0 0;
        }

        .intel-alert-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 7px;
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 30px 15px;
          color: var(--intel-muted);
        }

        .intel-empty svg {
          color: #35d6a0;
          margin-bottom: 10px;
        }

        .intel-empty strong {
          color: var(--intel-text);
          font-size: 12px;
        }

        .intel-empty span {
          font-size: 10px;
          margin-top: 6px;
          line-height: 1.6;
        }

        .intel-risk-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .intel-risk-item {
          padding-bottom: 13px;
          border-bottom: 1px solid rgba(145, 165, 197, 0.1);
        }

        .intel-risk-item:last-child {
          border-bottom: 0;
          padding-bottom: 0;
        }

        .intel-risk-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .intel-risk-name {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .intel-risk-name strong {
          font-size: 11px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .intel-risk-name i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          flex: 0 0 7px;
        }

        .intel-risk-value {
          font-size: 11px;
          font-weight: 750;
          white-space: nowrap;
        }

        .intel-risk-track {
          height: 5px;
          border-radius: 10px;
          overflow: hidden;
          background: rgba(145, 165, 197, 0.13);
          margin: 9px 0 7px;
        }

        .intel-risk-fill {
          height: 100%;
          border-radius: inherit;
          transition: width 0.3s ease;
        }

        .intel-risk-bottom {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-district-button {
          border: 0;
          padding: 0;
          background: transparent;
          color: inherit;
          cursor: pointer;
          text-align: left;
          font: inherit;
          min-width: 0;
        }

        .intel-district-button:hover strong {
          color: #55dfff;
        }

        .intel-recommendation-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 11px;
        }

        .intel-recommendation {
          display: flex;
          gap: 11px;
          padding: 14px;
          border: 1px solid var(--intel-border);
          border-radius: 11px;
          background: rgba(8, 13, 24, 0.25);
          min-width: 0;
        }

        .intel-recommendation-icon {
          width: 31px;
          height: 31px;
          flex: 0 0 31px;
          display: grid;
          place-items: center;
          color: #55dfff;
          background: rgba(85, 223, 255, 0.09);
          border-radius: 9px;
        }

        .intel-recommendation-content {
          min-width: 0;
          flex: 1;
        }

        .intel-recommendation-content > strong {
          font-size: 11px;
          display: block;
          line-height: 1.5;
        }

        .intel-recommendation-content > p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 5px 0 9px;
        }

        .intel-recommendation-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 7px;
        }

        .intel-category {
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-action-label {
          font-size: 9px;
          font-weight: 700;
        }

        .intel-impact-section {
          margin-top: 13px;
          padding-top: 12px;
          border-top: 1px solid rgba(145, 165, 197, 0.12);
        }

        .intel-impact-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 10px;
        }

        .intel-impact-heading strong {
          color: #b9cbe4;
          font-size: 9px;
          letter-spacing: 0.075em;
        }

        .intel-impact-heading span {
          color: var(--intel-muted);
          font-size: 8px;
        }

        .intel-impact-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .intel-impact-item {
          padding: 10px;
          border: 1px solid rgba(145, 165, 197, 0.1);
          border-radius: 8px;
          background: rgba(145, 165, 197, 0.035);
        }

        .intel-impact-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .intel-impact-top strong {
          color: #dce8f8;
          font-size: 10px;
          font-weight: 650;
        }

        .intel-impact-change {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 9px;
          font-weight: 750;
          white-space: nowrap;
        }

        .intel-impact-values {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 8px;
          margin-top: 9px;
        }

        .intel-impact-value {
          min-width: 0;
        }

        .intel-impact-value:last-child {
          text-align: right;
        }

        .intel-impact-value span {
          display: block;
          color: var(--intel-muted);
          font-size: 8px;
          margin-bottom: 4px;
        }

        .intel-impact-value strong {
          display: block;
          color: #dce8f8;
          font-size: 12px;
          font-weight: 750;
        }

        .intel-impact-arrow {
          color: #647b9c;
          display: grid;
          place-items: center;
        }

        .intel-impact-explanation {
          color: var(--intel-muted);
          font-size: 9px;
          line-height: 1.55;
          margin: 8px 0 0;
        }

        .intel-impact-empty {
          color: var(--intel-muted);
          font-size: 9px;
          line-height: 1.6;
          padding: 9px;
          border-radius: 7px;
          background: rgba(145, 165, 197, 0.045);
        }

        .intel-impact-summary {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          margin-top: 10px;
          color: #a9dff0;
          font-size: 9px;
          line-height: 1.55;
        }

        .intel-impact-summary svg {
          flex: 0 0 auto;
          margin-top: 1px;
          color: #55dfff;
        }

        .intel-impact-disclaimer {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 12px;
          padding: 10px;
          border: 1px solid rgba(255, 190, 92, 0.15);
          border-radius: 8px;
          background: rgba(255, 190, 92, 0.045);
        }

        .intel-impact-disclaimer svg {
          flex: 0 0 auto;
          color: #ffbe5c;
          margin-top: 1px;
        }

        .intel-impact-disclaimer span {
          color: #b5c1d5;
          font-size: 9px;
          line-height: 1.6;
        }

        .intel-insight-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 11px;
        }

        .intel-insight-card {
          padding: 14px;
          border-radius: 11px;
          border: 1px solid var(--intel-border);
          background: #101b2e;
        }

        .intel-insight-card > span {
          color: #55dfff;
          font-size: 9px;
          font-weight: 750;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .intel-insight-card strong {
          display: block;
          font-size: 11px;
          margin-top: 9px;
        }

        .intel-insight-card p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 6px 0 0;
        }

        .intel-scenario-explanation {
          display: flex;
          gap: 13px;
          padding: 16px;
          border: 1px solid rgba(167, 139, 250, 0.2);
          border-radius: 11px;
          background: rgba(167, 139, 250, 0.06);
        }

        .intel-scenario-icon {
          width: 35px;
          height: 35px;
          flex: 0 0 35px;
          display: grid;
          place-items: center;
          color: #b9a3ff;
          background: rgba(167, 139, 250, 0.12);
          border-radius: 10px;
        }

        .intel-scenario-explanation strong {
          display: block;
          font-size: 11px;
        }

        .intel-scenario-explanation p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.7;
          margin: 6px 0 0;
        }

        .intel-methodology {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 13px 15px;
          border-radius: 10px;
          border: 1px solid rgba(85, 223, 255, 0.13);
          background: rgba(85, 223, 255, 0.045);
          margin-top: 18px;
        }

        .intel-methodology svg {
          flex: 0 0 auto;
          color: #55dfff;
        }

        .intel-methodology p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 0;
        }

        .intel-methodology strong {
          color: var(--intel-text);
        }

        .intel-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 20px;
          padding-top: 14px;
          border-top: 1px solid rgba(145, 165, 197, 0.12);
          color: var(--intel-muted);
          font-size: 9px;
          letter-spacing: 0.07em;
        }

        /* Advanced intelligent risk assessments */

        .intel-assessment-summary {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 15px;
        }

        .intel-assessment-stat {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 10px;
          border: 1px solid rgba(145, 165, 197, 0.13);
          border-radius: 7px;
          background: rgba(8, 13, 24, 0.28);
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-assessment-stat strong {
          font-size: 11px;
        }

        .intel-assessment-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .intel-assessment-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid var(--intel-border);
          border-radius: 11px;
          background: rgba(8, 13, 24, 0.28);
        }

        .intel-assessment-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .intel-assessment-heading {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          min-width: 0;
        }

        .intel-assessment-icon {
          width: 31px;
          height: 31px;
          flex: 0 0 31px;
          display: grid;
          place-items: center;
          border-radius: 9px;
        }

        .intel-assessment-heading strong {
          display: block;
          font-size: 11px;
          line-height: 1.5;
        }

        .intel-assessment-category {
          display: block;
          color: var(--intel-muted);
          font-size: 9px;
          margin-top: 4px;
        }

        .intel-assessment-score {
          flex: 0 0 auto;
          text-align: right;
        }

        .intel-assessment-score strong {
          display: block;
          font-size: 20px;
          line-height: 1;
          letter-spacing: -0.04em;
        }

        .intel-assessment-score span {
          display: block;
          color: var(--intel-muted);
          font-size: 8px;
          margin-top: 5px;
        }

        .intel-assessment-description {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 12px 0;
        }

        .intel-assessment-track {
          height: 5px;
          overflow: hidden;
          border-radius: 10px;
          background: rgba(145, 165, 197, 0.13);
          margin-bottom: 12px;
        }

        .intel-assessment-track-fill {
          height: 100%;
          border-radius: inherit;
        }

        .intel-assessment-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-bottom: 12px;
        }

        .intel-assessment-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 7px;
          border-radius: 5px;
          color: var(--intel-muted);
          background: rgba(145, 165, 197, 0.08);
          font-size: 9px;
        }

        .intel-assessment-signals {
          padding-top: 10px;
          border-top: 1px solid rgba(145, 165, 197, 0.12);
        }

        .intel-assessment-signals-title {
          display: block;
          color: var(--intel-muted);
          font-size: 8px;
          font-weight: 750;
          letter-spacing: 0.08em;
          margin-bottom: 8px;
        }

        .intel-assessment-signals ul {
          display: flex;
          flex-direction: column;
          gap: 6px;
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .intel-assessment-signals li {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          color: #b6c5dc;
          font-size: 9px;
          line-height: 1.5;
        }

        .intel-assessment-signals li svg {
          flex: 0 0 auto;
          margin-top: 1px;
          color: #55dfff;
        }

        .intel-assessment-district {
          margin-top: 11px;
          padding-top: 9px;
          border-top: 1px solid rgba(145, 165, 197, 0.1);
        }

        .intel-assessment-district button {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 0;
          padding: 0;
          color: #55dfff;
          background: transparent;
          cursor: pointer;
          font: inherit;
          font-size: 9px;
        }

        .intel-assessment-district button:hover {
          color: #a3efff;
        }

        .intel-assessment-empty {
          grid-column: 1 / -1;
          padding: 25px 15px;
          text-align: center;
          border: 1px solid rgba(53, 214, 160, 0.15);
          border-radius: 10px;
          background: rgba(53, 214, 160, 0.04);
        }

        .intel-assessment-empty svg {
          color: #35d6a0;
          margin-bottom: 8px;
        }

        .intel-assessment-empty strong {
          display: block;
          font-size: 11px;
        }

        .intel-assessment-empty p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.6;
          margin: 6px 0 0;
        }

        /* Recorded incidents */

        .intel-recorded-incident-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .intel-recorded-incident {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          padding: 13px;
          border: 1px solid rgba(145, 165, 197, 0.13);
          border-radius: 10px;
          background: rgba(8, 13, 24, 0.28);
        }

        .intel-recorded-incident-icon {
          width: 33px;
          height: 33px;
          flex: 0 0 33px;
          display: grid;
          place-items: center;
          border-radius: 9px;
        }

        .intel-recorded-incident-content {
          flex: 1;
          min-width: 0;
        }

        .intel-recorded-incident-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }

        .intel-recorded-incident-top strong {
          color: var(--intel-text);
          font-size: 11px;
          line-height: 1.5;
        }

        .intel-recorded-incident-description {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 6px 0 9px;
        }

        .intel-recorded-incident-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-recorded-incident-meta span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .intel-recorded-incident-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
          padding-top: 9px;
          border-top: 1px solid rgba(145, 165, 197, 0.1);
        }

        .intel-incident-status {
          display: inline-flex;
          align-items: center;
          padding: 4px 7px;
          border-radius: 5px;
          font-size: 8px;
          font-weight: 750;
          letter-spacing: 0.045em;
        }

        .intel-recorded-incident-footer button {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 0;
          padding: 0;
          color: #55dfff;
          background: transparent;
          cursor: pointer;
          font: inherit;
          font-size: 9px;
          font-weight: 650;
        }

        .intel-recorded-incident-footer button:hover {
          color: #a3efff;
        }

        .intel-incident-summary {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 14px;
        }

        .intel-incident-stat {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 10px;
          border: 1px solid rgba(145, 165, 197, 0.13);
          border-radius: 7px;
          background: rgba(8, 13, 24, 0.28);
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-incident-stat strong {
          font-size: 11px;
        }

        .intel-incident-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 27px 15px;
          border: 1px solid rgba(53, 214, 160, 0.15);
          border-radius: 10px;
          background: rgba(53, 214, 160, 0.04);
        }

        .intel-incident-empty svg {
          color: #35d6a0;
          margin-bottom: 9px;
        }

        .intel-incident-empty strong {
          color: var(--intel-text);
          font-size: 11px;
        }

        .intel-incident-empty p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.6;
          margin: 6px 0 0;
        }

        /* Predictive analytics and forecasts */

        .intel-prediction-summary {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 15px;
        }

        .intel-prediction-stat {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 10px;
          border: 1px solid rgba(145, 165, 197, 0.13);
          border-radius: 7px;
          background: rgba(8, 13, 24, 0.28);
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-prediction-stat strong {
          font-size: 11px;
        }

        .intel-prediction-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .intel-prediction-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid var(--intel-border);
          border-radius: 11px;
          background: rgba(8, 13, 24, 0.28);
        }

        .intel-prediction-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .intel-prediction-heading {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          min-width: 0;
        }

        .intel-prediction-icon {
          width: 32px;
          height: 32px;
          flex: 0 0 32px;
          display: grid;
          place-items: center;
          border-radius: 9px;
          color: #55dfff;
          background: rgba(85, 223, 255, 0.09);
        }

        .intel-prediction-heading strong {
          display: block;
          font-size: 11px;
          line-height: 1.5;
        }

        .intel-prediction-category {
          display: block;
          color: var(--intel-muted);
          font-size: 9px;
          margin-top: 4px;
        }

        .intel-prediction-description {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 12px 0;
        }

        .intel-prediction-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-bottom: 12px;
        }

        .intel-prediction-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 7px;
          border-radius: 5px;
          color: var(--intel-muted);
          background: rgba(145, 165, 197, 0.08);
          font-size: 9px;
        }

        .intel-prediction-trigger {
          padding: 10px;
          border: 1px solid rgba(85, 223, 255, 0.12);
          border-radius: 8px;
          background: rgba(85, 223, 255, 0.045);
        }

        .intel-prediction-trigger > span {
          display: block;
          color: #8fb5d3;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.075em;
          margin-bottom: 6px;
        }

        .intel-prediction-trigger p {
          color: #c1d1e5;
          font-size: 9px;
          line-height: 1.6;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .intel-prediction-district {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 11px;
          padding-top: 10px;
          border-top: 1px solid rgba(145, 165, 197, 0.1);
        }

        .intel-prediction-district span {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: var(--intel-muted);
          font-size: 9px;
        }

        .intel-prediction-district button {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 0;
          padding: 0;
          color: #55dfff;
          background: transparent;
          cursor: pointer;
          font: inherit;
          font-size: 9px;
        }

        .intel-prediction-district button:hover {
          color: #a3efff;
        }

        .intel-prediction-empty {
          padding: 25px 15px;
          text-align: center;
          border: 1px solid rgba(85, 223, 255, 0.14);
          border-radius: 10px;
          background: rgba(85, 223, 255, 0.035);
        }

        .intel-prediction-empty svg {
          color: #55dfff;
          margin-bottom: 8px;
        }

        .intel-prediction-empty strong {
          display: block;
          font-size: 11px;
        }

        .intel-prediction-empty p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.6;
          margin: 6px 0 0;
        }

        .intel-prediction-disclaimer {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 13px;
          padding: 10px;
          border: 1px solid rgba(255, 190, 92, 0.15);
          border-radius: 8px;
          background: rgba(255, 190, 92, 0.045);
        }

        .intel-prediction-disclaimer svg {
          flex: 0 0 auto;
          color: #ffbe5c;
          margin-top: 1px;
        }

        .intel-prediction-disclaimer span {
          color: #b5c1d5;
          font-size: 9px;
          line-height: 1.6;
        }

        /* Decision intelligence */

        .intel-decision-summary {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          padding: 16px;
          margin-bottom: 14px;
          border: 1px solid rgba(85, 223, 255, 0.2);
          border-radius: 11px;
          background: rgba(85, 223, 255, 0.055);
        }

        .intel-decision-summary-icon {
          width: 36px;
          height: 36px;
          flex: 0 0 36px;
          display: grid;
          place-items: center;
          color: #55dfff;
          border-radius: 10px;
          background: rgba(85, 223, 255, 0.12);
        }

        .intel-decision-summary-content {
          min-width: 0;
          flex: 1;
        }

        .intel-decision-summary-content > span {
          display: block;
          color: #55dfff;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.09em;
          margin-bottom: 6px;
        }

        .intel-decision-summary-content > strong {
          display: block;
          color: var(--intel-text);
          font-size: 13px;
          line-height: 1.5;
        }

        .intel-decision-summary-content p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 6px 0 0;
        }

        .intel-decision-recommendation {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          margin-top: 10px;
          padding: 6px 8px;
          border-radius: 6px;
          color: #35d6a0;
          background: rgba(53, 214, 160, 0.09);
          font-size: 9px;
          font-weight: 750;
        }

        .intel-decision-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .intel-decision-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid var(--intel-border);
          border-radius: 11px;
          background: rgba(8, 13, 24, 0.28);
        }

        .intel-decision-card.is-recommended {
          border-color: rgba(53, 214, 160, 0.38);
          background: linear-gradient(
            145deg,
            rgba(53, 214, 160, 0.075),
            rgba(8, 13, 24, 0.3)
          );
        }

        .intel-decision-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .intel-decision-card-title {
          min-width: 0;
        }

        .intel-decision-card-title > span {
          display: block;
          color: var(--intel-muted);
          font-size: 8px;
          font-weight: 750;
          letter-spacing: 0.075em;
          text-transform: uppercase;
          margin-bottom: 6px;
        }

        .intel-decision-card-title h3 {
          color: var(--intel-text);
          font-size: 12px;
          line-height: 1.5;
          margin: 0;
        }

        .intel-decision-score {
          flex: 0 0 auto;
          text-align: right;
        }

        .intel-decision-score strong {
          display: block;
          font-size: 22px;
          line-height: 1;
          letter-spacing: -0.04em;
        }

        .intel-decision-score span {
          display: block;
          color: var(--intel-muted);
          font-size: 8px;
          margin-top: 5px;
        }

        .intel-decision-description {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.65;
          margin: 11px 0;
        }

        .intel-decision-recommended-label {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 7px;
          border-radius: 5px;
          color: #35d6a0;
          background: rgba(53, 214, 160, 0.1);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.05em;
          margin-bottom: 10px;
        }

        .intel-decision-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 12px;
        }

        .intel-decision-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 7px;
          border-radius: 5px;
          color: var(--intel-muted);
          background: rgba(145, 165, 197, 0.08);
          font-size: 8px;
        }

        .intel-decision-subheading {
          display: block;
          color: #b9cbe4;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.075em;
          margin-bottom: 8px;
        }

        .intel-decision-projections {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .intel-decision-projection {
          padding: 9px;
          border: 1px solid rgba(145, 165, 197, 0.1);
          border-radius: 8px;
          background: rgba(145, 165, 197, 0.035);
        }

        .intel-decision-projection-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .intel-decision-projection-top strong {
          color: #dce8f8;
          font-size: 9px;
          font-weight: 650;
        }

        .intel-decision-projection-change {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 9px;
          font-weight: 750;
          white-space: nowrap;
        }

        .intel-decision-projection-values {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 7px;
          margin-top: 8px;
        }

        .intel-decision-projection-values > div {
          min-width: 0;
        }

        .intel-decision-projection-values > div:last-child {
          text-align: right;
        }

        .intel-decision-projection-values span {
          display: block;
          color: var(--intel-muted);
          font-size: 8px;
          margin-bottom: 3px;
        }

        .intel-decision-projection-values strong {
          display: block;
          color: #dce8f8;
          font-size: 11px;
        }

        .intel-decision-projection-arrow {
          display: grid;
          place-items: center;
          color: #647b9c;
        }

        .intel-decision-projection p {
          color: var(--intel-muted);
          font-size: 9px;
          line-height: 1.55;
          margin: 7px 0 0;
        }

        .intel-decision-rationale {
          padding-top: 11px;
          margin-top: 11px;
          border-top: 1px solid rgba(145, 165, 197, 0.11);
        }

        .intel-decision-rationale p {
          color: var(--intel-muted);
          font-size: 9px;
          line-height: 1.6;
          margin: 0;
        }

        .intel-decision-detail-group {
          padding-top: 10px;
          margin-top: 10px;
          border-top: 1px solid rgba(145, 165, 197, 0.1);
        }

        .intel-decision-detail-group ul {
          display: flex;
          flex-direction: column;
          gap: 6px;
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .intel-decision-detail-group li {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          color: #b6c5dc;
          font-size: 9px;
          line-height: 1.5;
        }

        .intel-decision-detail-group li svg {
          flex: 0 0 auto;
          margin-top: 1px;
        }

        .intel-decision-empty {
          padding: 24px 15px;
          text-align: center;
          border: 1px solid rgba(255, 190, 92, 0.16);
          border-radius: 10px;
          background: rgba(255, 190, 92, 0.04);
        }

        .intel-decision-empty svg {
          color: #ffbe5c;
          margin-bottom: 8px;
        }

        .intel-decision-empty strong {
          display: block;
          font-size: 11px;
        }

        .intel-decision-empty p {
          color: var(--intel-muted);
          font-size: 10px;
          line-height: 1.6;
          margin: 6px 0 0;
        }

        .intel-decision-disclaimer {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 11px;
          margin-top: 13px;
          border: 1px solid rgba(255, 190, 92, 0.15);
          border-radius: 8px;
          background: rgba(255, 190, 92, 0.045);
        }

        .intel-decision-disclaimer svg {
          flex: 0 0 auto;
          color: #ffbe5c;
          margin-top: 1px;
        }

        .intel-decision-disclaimer span {
          color: #b5c1d5;
          font-size: 9px;
          line-height: 1.6;
        }

        @media (max-width: 1100px) {
          .intel-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .intel-two-column {
            grid-template-columns: 1fr;
          }

          .intel-assessment-list,
          .intel-prediction-list {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 760px) {
          .intel-hero {
            grid-template-columns: 1fr;
          }

          .intel-recommendation-list {
            grid-template-columns: 1fr;
          }

          .intel-insight-grid {
            grid-template-columns: 1fr;
          }

          .intel-decision-grid {
            grid-template-columns: 1fr;
          }

          .intel-main-summary {
            font-size: 18px;
          }
        }

        @media (max-width: 480px) {
          .intel-kpi-grid {
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }

          .intel-kpi {
            padding: 11px;
          }

          .intel-kpi strong {
            font-size: 21px;
          }

          .intel-panel {
            padding: 13px;
          }

          .intel-overview-card {
            padding: 17px;
          }

          .intel-alert-title-row {
            align-items: flex-start;
            flex-direction: column;
          }

          .intel-section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .intel-assessment-card,
          .intel-prediction-card {
            padding: 12px;
          }

          .intel-assessment-top,
          .intel-prediction-top {
            gap: 7px;
          }

          .intel-impact-values {
            gap: 5px;
          }

          .intel-decision-card {
            padding: 12px;
          }

          .intel-decision-card-top {
            gap: 7px;
          }

          .intel-decision-projection-values {
            gap: 5px;
          }
        }
      `}</style>

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <BrainCircuit size={13} />
            CITY-WIDE ANALYSIS ENGINE
          </div>

          <h1>AI Intelligence</h1>

          <p>
            Identify operational risks, evaluate district conditions
            and generate actionable city recommendations.
          </p>
        </div>
      </div>

      <div className="intel-hero">
        <section className="intel-overview-card">
          <div className="intel-overview-top">
            <div className="intel-brain-icon">
              <BrainCircuit size={21} />
            </div>

            <div>
              <strong>INTELLIGENCE CORE</strong>
              <span>LIVE CITY CONDITION ASSESSMENT</span>
            </div>
          </div>

          <h2 className="intel-main-summary">
            {intelligence.summary}
          </h2>

          <p className="intel-summary-copy">
            The intelligence engine evaluates city health, mobility,
            energy demand, incident volume and district-level
            conditions to identify potential operational risks.
          </p>

          <div className="intel-overview-footer">
            <span className="intel-engine-status">
              <i />
              ENGINE OPERATIONAL
            </span>

            <small>
              <Clock3
                size={11}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                  marginRight: 4,
                }}
              />
              Updated {formatTime(intelligence.analyzedAt)}
            </small>
          </div>
        </section>

        <section className="intel-score-card">
          <div className="intel-score-heading">
            <span>CITY INTELLIGENCE SCORE</span>
            <Gauge size={16} />
          </div>

          <div className="intel-score-ring">
            <div className="intel-score-number">
              <strong>{intelligence.score}</strong>
              <span>OUT OF 100</span>
            </div>
          </div>

          <div className="intel-score-status">
            {getScoreLabel(intelligence.score)}
          </div>

          <div className="intel-score-caption">
            Overall simulated city resilience
          </div>
        </section>
      </div>

      <div className="intel-section-heading">
        <div>
          <h2>RISK & OPERATIONS OVERVIEW</h2>
          <p>Current city-wide intelligence indicators</p>
        </div>

        <span className="intel-section-meta">
          {districts.length} DISTRICTS ANALYZED
        </span>
      </div>

      <div className="intel-kpi-grid">
        <KpiCard
          title="CRITICAL ALERTS"
          value={criticalCount}
          subtitle="Immediate attention"
          icon={ShieldAlert}
          color="#ff647c"
        />

        <KpiCard
          title="HIGH PRIORITY"
          value={highCount}
          subtitle="Requires review"
          icon={AlertTriangle}
          color="#ff9d5c"
        />

        <KpiCard
          title="MEDIUM PRIORITY"
          value={mediumCount}
          subtitle="Monitor conditions"
          icon={Activity}
          color="#ffbe5c"
        />

        <KpiCard
          title="RECOMMENDATIONS"
          value={intelligence.recommendations.length}
          subtitle="Operational actions"
          icon={Lightbulb}
          color="#55dfff"
        />
      </div>

      {/* Recorded incidents: actual Incident Center records */}

      <div className="intel-section-heading">
        <div>
          <h2>RECORDED INCIDENTS</h2>
          <p>
            Active incident records from the Incident Center, separate
            from automatically generated intelligence alerts
          </p>
        </div>

        <span className="intel-section-meta">
          {activeIncidents.length} ACTIVE
        </span>
      </div>

      <section className="intel-panel">
        <div className="intel-panel-heading">
          <div>
            <h3>INCIDENT RECORDS</h3>
            <p>
              Operational incidents requiring tracking and follow-up
            </p>
          </div>

          <span className="intel-count">
            {activeIncidents.length}
          </span>
        </div>

        <div className="intel-incident-summary">
          <div className="intel-incident-stat">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#ff647c",
              }}
            />
            Active incidents
            <strong style={{ color: "#ff647c" }}>
              {activeIncidents.length}
            </strong>
          </div>

          <div className="intel-incident-stat">
            <CheckCircle2 size={12} color="#35d6a0" />
            Resolved incidents
            <strong style={{ color: "#35d6a0" }}>
              {resolvedIncidentCount}
            </strong>
          </div>
        </div>

        {activeIncidents.length > 0 ? (
          <div className="intel-recorded-incident-list">
            {activeIncidents.map((incident) => {
              const color = priorityColors[incident.severity];

              const statusColor =
                incident.status === "Investigating"
                  ? "#55dfff"
                  : "#ffbe5c";

              const statusBackground =
                incident.status === "Investigating"
                  ? "rgba(85, 223, 255, 0.10)"
                  : "rgba(255, 190, 92, 0.10)";

              return (
                <article
                  className="intel-recorded-incident"
                  key={incident.id}
                >
                  <div
                    className="intel-recorded-incident-icon"
                    style={{
                      color,
                      background: priorityBackgrounds[incident.severity],
                    }}
                  >
                    <AlertTriangle size={16} />
                  </div>

                  <div className="intel-recorded-incident-content">
                    <div className="intel-recorded-incident-top">
                      <strong>{incident.title}</strong>

                      <span
                        className="intel-priority"
                        style={{
                          color,
                          background:
                            priorityBackgrounds[incident.severity],
                        }}
                      >
                        {incident.severity.toUpperCase()}
                      </span>
                    </div>

                    <p className="intel-recorded-incident-description">
                      {incident.description}
                    </p>

                    <div className="intel-recorded-incident-meta">
                      <span>{incident.category}</span>

                      <span>
                        <MapPin size={10} />
                        {incident.districtName}
                      </span>

                      <span>
                        <Clock3 size={10} />
                        {formatTime(incident.createdAt)}
                      </span>

                      {incident.source && (
                        <span>
                          Source: {incident.source}
                        </span>
                      )}
                    </div>

                    <div className="intel-recorded-incident-footer">
                      <span
                        className="intel-incident-status"
                        style={{
                          color: statusColor,
                          background: statusBackground,
                        }}
                      >
                        {incident.status.toUpperCase()}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedDistrict(incident.districtId)
                        }
                        title="Select this incident's district in the city dashboard"
                      >
                        <MapPin size={11} />
                        View district
                        <ArrowUpRight size={11} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="intel-incident-empty">
            <ShieldCheck size={27} />
            <strong>No active recorded incidents</strong>
            <p>
              There are currently no unresolved incident records in
              the Incident Center. New incidents will appear here when
              they are recorded.
            </p>
          </div>
        )}
      </section>

      <div className="intel-section-heading">
        <div>
          <h2>RISK DETECTION</h2>
          <p>Alerts generated from current simulated conditions</p>
        </div>

        <span className="intel-section-meta">
          {intelligence.alerts.length} DETECTED
        </span>
      </div>

      <div className="intel-two-column">
        <section className="intel-panel">
          <div className="intel-panel-heading">
            <div>
              <h3>INTELLIGENCE ALERTS</h3>
              <p>Automatically detected threshold conditions</p>
            </div>

            <span className="intel-count">
              {intelligence.alerts.length}
            </span>
          </div>

          {intelligence.alerts.length > 0 ? (
            <div className="intel-alert-list">
              {intelligence.alerts.map((alert) => {
                const Icon = getPriorityIcon(alert.priority);
                const color = priorityColors[alert.priority];

                return (
                  <div className="intel-alert" key={alert.id}>
                    <div
                      className="intel-alert-icon"
                      style={{
                        color,
                        background: priorityBackgrounds[alert.priority],
                      }}
                    >
                      <Icon size={16} />
                    </div>

                    <div className="intel-alert-content">
                      <div className="intel-alert-title-row">
                        <strong>{alert.title}</strong>

                        <span
                          className="intel-priority"
                          style={{
                            color,
                            background:
                              priorityBackgrounds[alert.priority],
                          }}
                        >
                          {alert.priority.toUpperCase()}
                        </span>
                      </div>

                      <p>{alert.description}</p>

                      <div className="intel-alert-meta">
                        <span>{alert.category}</span>

                        {alert.districtName && (
                          <span>
                            <MapPin
                              size={10}
                              style={{
                                display: "inline",
                                verticalAlign: "middle",
                                marginRight: 3,
                              }}
                            />
                            {alert.districtName}
                          </span>
                        )}

                        {alert.value && (
                          <span>
                            {alert.metric}: {alert.value}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="intel-empty">
              <ShieldCheck size={28} />
              <strong>No active risk alerts</strong>
              <span>
                No configured risk thresholds are currently breached.
                Continue monitoring city conditions.
              </span>
            </div>
          )}
        </section>

        <section className="intel-panel">
          <div className="intel-panel-heading">
            <div>
              <h3>DISTRICT RISK ANALYSIS</h3>
              <p>Calculated risk score by district</p>
            </div>

            <Target size={17} color="#55dfff" />
          </div>

          <div className="intel-risk-list">
            {intelligence.districtRisks.map((district) => {
              const color = priorityColors[district.level];

              return (
                <div className="intel-risk-item" key={district.id}>
                  <div className="intel-risk-top">
                    <div className="intel-risk-name">
                      <i style={{ background: color }} />

                      <button
                        className="intel-district-button"
                        onClick={() => setSelectedDistrict(district.id)}
                        title="Select district in the city dashboard"
                      >
                        <strong>{district.name}</strong>
                      </button>
                    </div>

                    <span
                      className="intel-risk-value"
                      style={{ color }}
                    >
                      {district.score}/100
                    </span>
                  </div>

                  <div className="intel-risk-track">
                    <div
                      className="intel-risk-fill"
                      style={{
                        width: `${district.score}%`,
                        background: color,
                      }}
                    />
                  </div>

                  <div className="intel-risk-bottom">
                    <span>{district.primaryRisk}</span>
                    <span>{district.level} risk</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Advanced risk assessment section */}

      <div className="intel-section-heading">
        <div>
          <h2>INTELLIGENT RISK ASSESSMENTS</h2>
          <p>
            Compound infrastructure, resource capacity and operational
            risks identified from combined city indicators
          </p>
        </div>

        <span className="intel-section-meta">
          {intelligence.risks.length} ASSESSMENTS
        </span>
      </div>

      <section className="intel-panel">
        <div className="intel-panel-heading">
          <div>
            <h3>ADVANCED RISK DETECTION ENGINE</h3>
            <p>
              Evidence-based assessment of overlapping operational
              conditions
            </p>
          </div>

          <ShieldAlert size={18} color="#55dfff" />
        </div>

        <div className="intel-assessment-summary">
          <div className="intel-assessment-stat">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: priorityColors.Critical,
              }}
            />
            Critical
            <strong style={{ color: priorityColors.Critical }}>
              {criticalRiskCount}
            </strong>
          </div>

          <div className="intel-assessment-stat">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: priorityColors.High,
              }}
            />
            High
            <strong style={{ color: priorityColors.High }}>
              {highRiskCount}
            </strong>
          </div>

          <div className="intel-assessment-stat">
            <Activity size={12} />
            Total assessments
            <strong>{intelligence.risks.length}</strong>
          </div>
        </div>

        {intelligence.risks.length > 0 ? (
          <div className="intel-assessment-list">
            {intelligence.risks.map((risk) => {
              const color = priorityColors[risk.priority];
              const Icon = getPriorityIcon(risk.priority);

              return (
                <article
                  className="intel-assessment-card"
                  key={risk.id}
                >
                  <div className="intel-assessment-top">
                    <div className="intel-assessment-heading">
                      <div
                        className="intel-assessment-icon"
                        style={{
                          color,
                          background: priorityBackgrounds[risk.priority],
                        }}
                      >
                        <Icon size={16} />
                      </div>

                      <div>
                        <strong>{risk.title}</strong>
                        <span className="intel-assessment-category">
                          {risk.category}
                        </span>
                      </div>
                    </div>

                    <div className="intel-assessment-score">
                      <strong style={{ color }}>{risk.score}</strong>
                      <span>RISK SCORE / 100</span>
                    </div>
                  </div>

                  <p className="intel-assessment-description">
                    {risk.description}
                  </p>

                  <div className="intel-assessment-track">
                    <div
                      className="intel-assessment-track-fill"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, risk.score)
                        )}%`,
                        background: color,
                      }}
                    />
                  </div>

                  <div className="intel-assessment-meta">
                    <span
                      className="intel-priority"
                      style={{
                        color,
                        background: priorityBackgrounds[risk.priority],
                      }}
                    >
                      {risk.priority.toUpperCase()} PRIORITY
                    </span>

                    <span className="intel-assessment-tag">
                      <ShieldCheck size={11} />
                      {risk.confidence} confidence
                    </span>

                    <span className="intel-assessment-tag">
                      <Clock3 size={11} />
                      {risk.timeframe}
                    </span>
                  </div>

                  <div className="intel-assessment-signals">
                    <span className="intel-assessment-signals-title">
                      SUPPORTING RISK SIGNALS
                    </span>

                    <ul>
                      {risk.signals.map((signal, index) => (
                        <li key={`${risk.id}-signal-${index}`}>
                          <CheckCircle2 size={11} />
                          <span>{signal}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {risk.districtName && (
                    <div className="intel-assessment-district">
                      <button
                        type="button"
                        onClick={() => {
                          const district = districts.find(
                            (item) => item.name === risk.districtName
                          );

                          if (district) {
                            setSelectedDistrict(district.id);
                          }
                        }}
                        title="Select this district in the city dashboard"
                      >
                        <MapPin size={11} />
                        View {risk.districtName} in city dashboard
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="intel-assessment-empty">
            <ShieldCheck size={27} />
            <strong>No elevated compound risks detected</strong>
            <p>
              Current simulated city indicators do not meet the
              configured thresholds for advanced risk assessments.
              Continue monitoring city and district conditions.
            </p>
          </div>
        )}
      </section>

      {/* Predictive analytics and historical trend forecasts */}

      <div className="intel-section-heading">
        <div>
          <h2>PREDICTIVE ANALYTICS & FORECASTS</h2>
          <p>
            Potential future conditions identified from current
            indicators and available simulation history
          </p>
        </div>

        <span className="intel-section-meta">
          {intelligence.predictions.length} PREDICTIONS
        </span>
      </div>

      <section className="intel-panel">
        <div className="intel-panel-heading">
          <div>
            <h3>FUTURE CONDITION ANALYSIS</h3>
            <p>
              Forecast signals and emerging operational conditions
            </p>
          </div>

          <TrendingUp size={18} color="#55dfff" />
        </div>

        <div className="intel-prediction-summary">
          <div className="intel-prediction-stat">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: priorityColors.Critical,
              }}
            />
            Critical
            <strong style={{ color: priorityColors.Critical }}>
              {criticalPredictionCount}
            </strong>
          </div>

          <div className="intel-prediction-stat">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: priorityColors.High,
              }}
            />
            High
            <strong style={{ color: priorityColors.High }}>
              {highPredictionCount}
            </strong>
          </div>

          <div className="intel-prediction-stat">
            <Activity size={12} />
            Total predictions
            <strong>{intelligence.predictions.length}</strong>
          </div>
        </div>

        {intelligence.predictions.length > 0 ? (
          <div className="intel-prediction-list">
            {intelligence.predictions.map((prediction) => {
              const color = priorityColors[prediction.priority];
              const Icon = getPriorityIcon(prediction.priority);

              return (
                <article
                  className="intel-prediction-card"
                  key={prediction.id}
                >
                  <div className="intel-prediction-top">
                    <div className="intel-prediction-heading">
                      <div className="intel-prediction-icon">
                        <Icon size={16} />
                      </div>

                      <div>
                        <strong>{prediction.title}</strong>
                        <span className="intel-prediction-category">
                          {prediction.category}
                        </span>
                      </div>
                    </div>

                    <span
                      className="intel-priority"
                      style={{
                        color,
                        background: priorityBackgrounds[prediction.priority],
                      }}
                    >
                      {prediction.priority.toUpperCase()}
                    </span>
                  </div>

                  <p className="intel-prediction-description">
                    {prediction.description}
                  </p>

                  <div className="intel-prediction-meta">
                    <span className="intel-prediction-tag">
                      <Activity size={11} />
                      {prediction.metric}
                    </span>

                    <span className="intel-prediction-tag">
                      <ShieldCheck size={11} />
                      {prediction.confidence} confidence
                    </span>

                    <span className="intel-prediction-tag">
                      <Clock3 size={11} />
                      {prediction.timeframe}
                    </span>
                  </div>

                  <div className="intel-prediction-trigger">
                    <span>PREDICTION BASIS</span>
                    <p>{prediction.trigger}</p>
                  </div>

                  {prediction.districtName && (
                    <div className="intel-prediction-district">
                      <span>
                        <MapPin size={11} />
                        {prediction.districtName}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          const district = districts.find(
                            (item) =>
                              item.name === prediction.districtName
                          );

                          if (district) {
                            setSelectedDistrict(district.id);
                          }
                        }}
                        title="Select this district in the city dashboard"
                      >
                        View district
                        <ArrowUpRight size={11} />
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="intel-prediction-empty">
            <TrendingUp size={27} />
            <strong>No predictive signals available</strong>
            <p>
              The engine has not identified any current forecast
              signals. Historical trend forecasts require sufficient
              distinct simulation snapshots. Continue running
              simulations and monitoring city conditions to build
              additional historical data.
            </p>
          </div>
        )}

        <div className="intel-prediction-disclaimer">
          <AlertTriangle size={12} />
          <span>
            Forecasts are analytical estimates based on simulated
            conditions and available historical observations.
            Historical trends use linear extrapolation and may not
            reflect sudden changes or future events. Confidence
            describes the strength of the available data and trend
            fit, not a guaranteed probability of an event.
          </span>
        </div>
      </section>

      {/* Operational recommendations with projected impacts */}

      <div className="intel-section-heading">
        <div>
          <h2>OPERATIONAL RECOMMENDATIONS</h2>
          <p>
            Suggested interventions with estimated metric-level
            outcomes
          </p>
        </div>

        <span className="intel-section-meta">
          DECISION INTELLIGENCE
        </span>
      </div>

      <div className="intel-recommendation-list">
        {intelligence.recommendations.map((recommendation) => {
          const color = priorityColors[recommendation.priority];

          return (
            <article
              className="intel-recommendation"
              key={recommendation.id}
            >
              <div className="intel-recommendation-icon">
                <Lightbulb size={16} />
              </div>

              <div className="intel-recommendation-content">
                <strong>{recommendation.title}</strong>

                <p>{recommendation.description}</p>

                <div className="intel-recommendation-footer">
                  <span className="intel-category">
                    {recommendation.category}
                  </span>

                  <span
                    className="intel-action-label"
                    style={{ color }}
                  >
                    {recommendation.priority.toUpperCase()}
                  </span>
                </div>

                <div className="intel-impact-section">
                  <div className="intel-impact-heading">
                    <strong>EXPECTED OPERATIONAL IMPACT</strong>
                    <span>PROJECTED ESTIMATES</span>
                  </div>

                  {recommendation.expectedImpacts.length > 0 ? (
                    <div className="intel-impact-list">
                      {recommendation.expectedImpacts.map(
                        (impact, index) => {
                          const isIncrease =
                            impact.direction === "increase";

                          const Icon = isIncrease
                            ? ArrowUpRight
                            : ArrowDownRight;

                          const changeColor = "#35d6a0";

                          return (
                            <div
                              className="intel-impact-item"
                              key={`${recommendation.id}-impact-${index}`}
                            >
                              <div className="intel-impact-top">
                                <strong>{impact.metric}</strong>

                                <span
                                  className="intel-impact-change"
                                  style={{ color: changeColor }}
                                >
                                  <Icon size={13} />

                                  {isIncrease ? "+" : "−"}
                                  {formatImpactNumber(
                                    Math.abs(impact.estimatedChange)
                                  )}{" "}
                                  {impact.unit}
                                </span>
                              </div>

                              <div className="intel-impact-values">
                                <div className="intel-impact-value">
                                  <span>Current</span>
                                  <strong>
                                    {formatImpactNumber(
                                      impact.currentValue
                                    )}{" "}
                                    {impact.unit}
                                  </strong>
                                </div>

                                <div className="intel-impact-arrow">
                                  <TrendingUp size={15} />
                                </div>

                                <div className="intel-impact-value">
                                  <span>Projected</span>
                                  <strong>
                                    {formatImpactNumber(
                                      impact.projectedValue
                                    )}{" "}
                                    {impact.unit}
                                  </strong>
                                </div>
                              </div>

                              <p className="intel-impact-explanation">
                                {impact.explanation}
                              </p>
                            </div>
                          );
                        }
                      )}
                    </div>
                  ) : (
                    <div className="intel-impact-empty">
                      No numerical intervention estimate is
                      available for this recommendation. Continue
                      monitoring current operating conditions.
                    </div>
                  )}

                  <div className="intel-impact-summary">
                    <Sparkles size={12} />
                    <span>{recommendation.impactSummary}</span>
                  </div>

                  <div className="intel-impact-disclaimer">
                    <AlertTriangle size={12} />
                    <span>
                      Illustrative estimate only. These projected
                      values represent a possible outcome if the
                      recommended action is successfully implemented.
                      They do not change actual city metrics or
                      automatically execute an intervention.
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Decision Intelligence section */}

      <div className="intel-section-heading">
        <div>
          <h2>DECISION INTELLIGENCE</h2>
          <p>
            Compare intervention strategies and evaluate their
            projected effects on city performance
          </p>
        </div>

        <span className="intel-section-meta">
          {decisionIntelligence.alternatives.length} STRATEGIES
        </span>
      </div>

      <section className="intel-panel">
        <div className="intel-panel-heading">
          <div>
            <h3>STRATEGIC INTERVENTION COMPARISON</h3>
            <p>
              Decision support based on current city metrics and
              district conditions
            </p>
          </div>

          <Target size={18} color="#55dfff" />
        </div>

        {recommendedAlternative ? (
          <>
            <div className="intel-decision-summary">
              <div className="intel-decision-summary-icon">
                <BrainCircuit size={19} />
              </div>

              <div className="intel-decision-summary-content">
                <span>RECOMMENDED STRATEGY</span>

                <strong>{recommendedAlternative.title}</strong>

                <p>{decisionIntelligence.summary}</p>

                <div className="intel-decision-recommendation">
                  <CheckCircle2 size={12} />
                  {decisionIntelligence.recommendationReason}
                </div>
              </div>
            </div>

            <div className="intel-decision-grid">
              {decisionIntelligence.alternatives.map((alternative) => {
                const isRecommended =
                  alternative.id ===
                  decisionIntelligence.recommendedAlternativeId;

                const scoreColor = getDecisionScoreColor(
                  alternative.decisionScore
                );

                return (
                  <article
                    className={`intel-decision-card ${
                      isRecommended ? "is-recommended" : ""
                    }`}
                    key={alternative.id}
                  >
                    <div className="intel-decision-card-top">
                      <div className="intel-decision-card-title">
                        <span>{alternative.category}</span>
                        <h3>{alternative.title}</h3>
                      </div>

                      <div className="intel-decision-score">
                        <strong style={{ color: scoreColor }}>
                          {alternative.decisionScore}
                        </strong>
                        <span>DECISION SCORE</span>
                      </div>
                    </div>

                    <p className="intel-decision-description">
                      {alternative.description}
                    </p>

                    {isRecommended && (
                      <div className="intel-decision-recommended-label">
                        <CheckCircle2 size={11} />
                        RECOMMENDED OPTION
                      </div>
                    )}

                    <div className="intel-decision-meta">
                      <span className="intel-decision-tag">
                        <Gauge size={11} />
                        {alternative.implementationEffort} effort
                      </span>

                      <span className="intel-decision-tag">
                        <ShieldAlert size={11} />
                        {alternative.operationalRisk} risk
                      </span>

                      <span className="intel-decision-tag">
                        <Clock3 size={11} />
                        {alternative.estimatedTimeframe}
                      </span>
                    </div>

                    <div>
                      <span className="intel-decision-subheading">
                        PROJECTED METRIC OUTCOMES
                      </span>

                      {alternative.metricProjections.length > 0 ? (
                        <div className="intel-decision-projections">
                          {alternative.metricProjections.map(
                            (projection) => {
                              const Icon =
                                projection.direction === "increase"
                                  ? ArrowUpRight
                                  : projection.direction === "decrease"
                                    ? ArrowDownRight
                                    : Activity;

                              const changeColor = projection.isFavorable
                                ? "#35d6a0"
                                : projection.direction === "unchanged"
                                  ? "#91a5c5"
                                  : "#ff9d5c";

                              return (
                                <div
                                  className="intel-decision-projection"
                                  key={projection.metric}
                                >
                                  <div className="intel-decision-projection-top">
                                    <strong>{projection.label}</strong>

                                    <span
                                      className="intel-decision-projection-change"
                                      style={{ color: changeColor }}
                                    >
                                      <Icon size={12} />

                                      {projection.estimatedChange > 0
                                        ? "+"
                                        : ""}
                                      {formatImpactNumber(
                                        projection.estimatedChange
                                      )}{" "}
                                      {projection.unit}
                                    </span>
                                  </div>

                                  <div className="intel-decision-projection-values">
                                    <div>
                                      <span>Current</span>
                                      <strong>
                                        {formatImpactNumber(
                                          projection.currentValue
                                        )}{" "}
                                        {projection.unit}
                                      </strong>
                                    </div>

                                    <div className="intel-decision-projection-arrow">
                                      <TrendingUp size={14} />
                                    </div>

                                    <div>
                                      <span>Projected</span>
                                      <strong>
                                        {formatImpactNumber(
                                          projection.projectedValue
                                        )}{" "}
                                        {projection.unit}
                                      </strong>
                                    </div>
                                  </div>

                                  <p>{projection.explanation}</p>
                                </div>
                              );
                            }
                          )}
                        </div>
                      ) : (
                        <div className="intel-impact-empty">
                          No metric projections are available for
                          this intervention.
                        </div>
                      )}
                    </div>

                    <div className="intel-decision-rationale">
                      <span className="intel-decision-subheading">
                        DECISION RATIONALE
                      </span>

                      <p>{alternative.rationale}</p>
                    </div>

                    {alternative.advantages.length > 0 && (
                      <div className="intel-decision-detail-group">
                        <span className="intel-decision-subheading">
                          ADVANTAGES
                        </span>

                        <ul>
                          {alternative.advantages.map(
                            (advantage, index) => (
                              <li
                                key={`${alternative.id}-advantage-${index}`}
                              >
                                <CheckCircle2
                                  size={11}
                                  color="#35d6a0"
                                />
                                <span>{advantage}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    {alternative.tradeoffs.length > 0 && (
                      <div className="intel-decision-detail-group">
                        <span className="intel-decision-subheading">
                          TRADE-OFFS
                        </span>

                        <ul>
                          {alternative.tradeoffs.map(
                            (tradeoff, index) => (
                              <li
                                key={`${alternative.id}-tradeoff-${index}`}
                              >
                                <AlertTriangle
                                  size={11}
                                  color="#ffbe5c"
                                />
                                <span>{tradeoff}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    {alternative.assumptions.length > 0 && (
                      <div className="intel-decision-detail-group">
                        <span className="intel-decision-subheading">
                          PLANNING ASSUMPTIONS
                        </span>

                        <ul>
                          {alternative.assumptions.map(
                            (assumption, index) => (
                              <li
                                key={`${alternative.id}-assumption-${index}`}
                              >
                                <Lightbulb
                                  size={11}
                                  color="#55dfff"
                                />
                                <span>{assumption}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <div className="intel-decision-empty">
            <AlertTriangle size={26} />
            <strong>No decision alternatives available</strong>
            <p>
              The decision engine could not identify a suitable
              intervention strategy from the current city data.
              Review city metrics and district conditions before
              running the analysis again.
            </p>
          </div>
        )}

        <div className="intel-decision-disclaimer">
          <AlertTriangle size={12} />
          <span>
            Decision scores and projected metric outcomes are
            analytical estimates based on the current simulated
            city state. They are intended to support comparison,
            not replace operational judgement. Selecting or
            recommending an alternative does not execute an
            intervention or modify city metrics. Actual outcomes
            may differ from these projections.
          </span>
        </div>
      </section>

      <div className="intel-section-heading">
        <div>
          <h2>CITY INTELLIGENCE INSIGHTS</h2>
          <p>Additional findings from the current analysis</p>
        </div>

        <Sparkles size={16} color="#55dfff" />
      </div>

      <div className="intel-insight-grid">
        {intelligence.insights.map((insight) => (
          <div className="intel-insight-card" key={insight.id}>
            <span>{insight.category}</span>
            <strong>{insight.title}</strong>
            <p>{insight.description}</p>
          </div>
        ))}
      </div>

      <div className="intel-section-heading">
        <div>
          <h2>SCENARIO OUTCOME EXPLANATION</h2>
          <p>Interpretation of the latest Scenario Lab result</p>
        </div>

        <TrendingUp size={16} color="#b9a3ff" />
      </div>

      <section className="intel-panel">
        {intelligence.scenarioExplanation ? (
          <div className="intel-scenario-explanation">
            <div className="intel-scenario-icon">
              <Sparkles size={18} />
            </div>

            <div>
              <strong>Latest scenario impact assessment</strong>

              <p>{intelligence.scenarioExplanation}</p>
            </div>
          </div>
        ) : (
          <div className="intel-empty">
            <TrendingUp size={27} />
            <strong>No scenario outcome available</strong>
            <span>
              Run a simulation in Scenario Lab. Its before-and-after
              metrics will be interpreted here automatically.
            </span>
          </div>
        )}
      </section>

      <div className="intel-methodology">
        <BrainCircuit size={17} />

        <p>
          <strong>About this intelligence engine:</strong> MIRRORVERSE
          currently uses an explainable, rule-based analysis engine
          operating on simulated city data. Risk scores, alerts and
          recommendations are calculated from configured thresholds
          and weighted indicators. Advanced risk assessments combine
          multiple simulated indicators to identify potential
          infrastructure stress, resource capacity pressure and
          operational vulnerabilities. Predictive analytics combines
          configured risk signals with available historical simulation
          snapshots. Historical trend forecasts use linear regression
          and should be interpreted as estimates rather than guaranteed
          outcomes. Recommendation impact values are illustrative
          estimates and are not measured outcomes. Decision Intelligence
          compares possible interventions using projected metric
          changes, implementation effort, operational risk and decision
          scores. Confidence describes the strength of available
          indicators, not a verified probability of failure. This
          prototype does not use a connected external AI model or live
          real-world city data.
        </p>
      </div>

      <footer className="intel-footer">
        <span>MIRRORVERSE · INTELLIGENCE CORE 1.0</span>
        <span>SIMULATED DATA · RULE-BASED ANALYSIS</span>
      </footer>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: typeof Activity;
  color: string;
}) {
  return (
    <div className="intel-kpi">
      <div className="intel-kpi-top">
        <span>{title}</span>

        <div
          className="intel-kpi-icon"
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