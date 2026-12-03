import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { compareSnapshots } from "./recommendations";
import type { ReportModel } from "./report";

export function exportReportPdf(model: ReportModel): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("MIRRORVERSE", margin, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Neo Meridian simulation report", margin, 64);
  doc.setFontSize(10);
  doc.setTextColor(70);
  doc.text(`${model.scenarioName} · ${model.clock}`, margin, 82);
  doc.text(`Generated ${model.generatedAt}`, margin, 96);
  doc.setTextColor(20);

  const theme = {
    styles: { fontSize: 9, textColor: 30 as const },
    headStyles: { fillColor: [16, 24, 39] as [number, number, number], textColor: 255 as const },
    margin: { left: margin, right: margin },
  };

  autoTable(doc, {
    ...theme,
    startY: 114,
    head: [["Variable", "Value"]],
    body: Object.entries(model.variables).map(([key, value]) => [labelize(key), String(value)]),
  });

  autoTable(doc, {
    ...theme,
    startY: tableEnd(doc) + 16,
    head: [["Metric", "Baseline", "Current", "Change"]],
    body: compareSnapshots(model.current, model.baseline).map((delta) => [
      delta.label,
      delta.baseline.toFixed(1),
      delta.current.toFixed(1),
      delta.delta.toFixed(1),
    ]),
  });

  autoTable(doc, {
    ...theme,
    startY: tableEnd(doc) + 16,
    head: [["Metric", "Session start", "Current", "Change"]],
    body: compareSnapshots(model.current, model.origin).map((delta) => [
      delta.label,
      delta.baseline.toFixed(1),
      delta.current.toFixed(1),
      delta.delta.toFixed(1),
    ]),
  });

  autoTable(doc, {
    ...theme,
    startY: tableEnd(doc) + 16,
    head: [["Incident", "District", "Severity", "Status", "Opened"]],
    body:
      model.incidents.length > 0
        ? model.incidents.map((incident) => [
            incident.title,
            incident.districtName,
            incident.severity,
            incident.status,
            incident.clock,
          ])
        : [["None recorded", "—", "—", "—", "—"]],
  });

  autoTable(doc, {
    ...theme,
    startY: tableEnd(doc) + 16,
    head: [["Recommendations"]],
    body: model.recommendations.map((item) => [item]),
    styles: { ...theme.styles, cellPadding: 6 },
  });

  doc.save(`mirrorverse-${slug(model.scenarioName)}.pdf`);
}

function tableEnd(doc: jsPDF): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
  return withTable.lastAutoTable?.finalY ?? 114;
}

function labelize(key: string): string {
  return key
    .replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)
    .replace(/^./, (char) => char.toUpperCase());
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";
}
