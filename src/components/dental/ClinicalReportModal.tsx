'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode2,
  FileDown,
  Loader2,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { downloadClinicalReportPdf } from '@/lib/api-client';
import { CONDITION_STYLES } from '@/lib/clinical-theme';
import type { AnalyzedScanRecord } from '@/types/radiograph';

interface ClinicalReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: AnalyzedScanRecord;
  clinicName: string;
}

export function buildClinicalReportMarkdown(
  record: AnalyzedScanRecord,
  clinicName: string
): string {
  const { scan, analysis } = record;
  const lines = [
    `# ${clinicName} — AI Panoramic Radiograph Report`,
    ``,
    `**Scan Code:** ${scan.scanCode}  `,
    `**Scan Date:** ${scan.scanDate}  `,
    `**Patient Name:** ${scan.patient.name} (${scan.patient.id})  `,
    `**DOB / Age / Sex:** ${scan.patient.dob} (${scan.patient.age}y / ${scan.patient.sex})  `,
    `**Attending Clinician:** ${scan.clinician}  `,
    `**Clinical Indication:** ${scan.patient.clinicalIndication}  `,
    `**AI Model:** ${analysis.modelVersion} (${analysis.inferenceTimeMs} ms)  `,
    `**Overall Risk Level:** ${analysis.overallRisk}`,
    ``,
    `## Diagnostic Summary`,
    `${analysis.summaryNotes}`,
    ``,
    `## Key Findings`,
    `- **Missing Teeth (FDI):** ${
      analysis.missingTeeth.length
        ? analysis.missingTeeth.map((m) => `#${m.fdi}`).join(', ')
        : 'None'
    }`,
    `- **Impacted Teeth (FDI):** ${
      analysis.impactedTeeth.length
        ? analysis.impactedTeeth
            .map((t) => `#${t.fdi} (${t.classification})`)
            .join(', ')
        : 'None'
    }`,
    `- **Supernumerary Findings:** ${
      analysis.supernumerary.length
        ? analysis.supernumerary
            .map((s) => `${s.name} (${s.regionLabel})`)
            .join(', ')
        : 'None'
    }`,
    ``,
    `## Dental Implants`,
    ...(analysis.implants.length
      ? analysis.implants.map(
          (imp) =>
            `- **${imp.label}** — Status: ${imp.statusLabel} | 4-Class: ${
              CONDITION_STYLES[imp.condition].label
            } (Confidence: ${Math.round(imp.confidence * 100)}%)`
        )
      : ['- No dental implants identified.']),
    ``,
    `## Structural Anomaly Alerts`,
    ...(analysis.structuralAnomalies.length
      ? analysis.structuralAnomalies.map(
          (a) =>
            `- **[${a.severity.toUpperCase()}] ${a.label} (Site #${
              a.affectedFdi
            }):** ${a.description}`
        )
      : ['- No structural bone loss anomalies detected.']),
    ``,
    `## 4-Class Segmentation Breakdown`,
    `- Normal: ${analysis.conditionCounts.normal}`,
    `- Cavity-Involved: ${analysis.conditionCounts.cavity_involved}`,
    `- Impacted: ${analysis.conditionCounts.impacted}`,
    `- Filling: ${analysis.conditionCounts.filling}`,
    ``,
    `---`,
    `*Generated client-side by Dental AI Diagnostic Suite. Verify all AI-assisted annotations clinically prior to treatment.*`,
  ];

  return lines.join('\n');
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ClinicalReportModal({
  open,
  onOpenChange,
  record,
  clinicName,
}: ClinicalReportModalProps) {
  const { scan, analysis } = record;
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleDownloadMarkdown = () => {
    const md = buildClinicalReportMarkdown(record, clinicName);
    triggerFileDownload(
      md,
      `${scan.scanCode}-${scan.patient.id}-clinical-report.md`,
      'text/markdown;charset=utf-8'
    );
  };

  const handleDownloadJson = () => {
    triggerFileDownload(
      JSON.stringify(record, null, 2),
      `${scan.scanCode}-${scan.patient.id}-analysis.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleDownloadBackendPdf = async () => {
    setIsDownloadingPdf(true);
    setPdfError(null);
    try {
      await downloadClinicalReportPdf(record, clinicName);
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Failed to generate PDF via backend /api/report.'
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-3xl sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg bg-[#0d141b] border border-[#233240] text-[#c5d1dc] shadow-2xl ring-0 print:static print:inset-auto print:translate-x-0 print:translate-y-0 print:overflow-visible print:max-h-none print:max-w-none print:w-full print:p-0 print:border-0 print:bg-white print:text-slate-900 print:shadow-none print:ring-0">
        <DialogHeader className="print:hidden">
          <DialogTitle className="text-lg font-semibold text-[#e8eef4] flex items-center gap-2">
            <span>Clinical Radiograph Report</span>
            <span className="font-mono text-xs bg-[#112a31] text-[#5ecad0] border border-[#1f5c63] rounded px-2 py-0.5">
              {scan.scanCode}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-[#8a9db1]">
            Print to PDF or download a structured clinical summary for{' '}
            {scan.patient.name}.
          </DialogDescription>
        </DialogHeader>

        {/* Printable Report Sheet */}
        <div className="rounded-xl bg-white text-slate-900 p-6 space-y-5 border border-slate-200 shadow-inner print:border-0 print:p-0 print:shadow-none">
          {/* Clinic Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                {clinicName}
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                Panoramic Dental Radiograph (OPG) Report
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                AI Model: {analysis.modelVersion} • Inference:{' '}
                {analysis.inferenceTimeMs} ms
              </p>
            </div>
            <div className="text-right text-xs text-slate-600 space-y-0.5">
              <p className="font-mono font-semibold text-slate-900">
                Scan ID: {scan.scanCode}
              </p>
              <p>Date: {scan.scanDate}</p>
              <p>Clinician: {scan.clinician}</p>
            </div>
          </div>

          {/* Patient Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block">Patient Name</span>
              <span className="font-semibold text-slate-900">
                {scan.patient.name}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Patient ID</span>
              <span className="font-mono font-semibold text-slate-900">
                {scan.patient.id}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">DOB / Sex</span>
              <span className="font-mono text-slate-900">
                {scan.patient.dob} ({scan.patient.sex})
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Risk Stratification</span>
              <span
                className={`inline-block font-semibold ${
                  analysis.overallRisk === 'High'
                    ? 'text-rose-700'
                    : analysis.overallRisk === 'Moderate'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {analysis.overallRisk} Risk
              </span>
            </div>
            <div className="col-span-2 sm:col-span-4 pt-1 border-t border-slate-200">
              <span className="text-slate-500">Clinical Indication: </span>
              <span className="text-slate-800">
                {scan.patient.clinicalIndication}
              </span>
            </div>
          </div>

          {/* Executive Summary */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              AI Diagnostic Summary
            </h3>
            <p className="text-xs leading-relaxed text-slate-700">
              {analysis.summaryNotes}
            </p>
          </div>

          {/* Structured Findings Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 p-3">
              <span className="font-semibold text-slate-700 block mb-1">
                Missing Teeth (FDI)
              </span>
              <span className="font-mono text-slate-900">
                {analysis.missingTeeth.length
                  ? analysis.missingTeeth.map((m) => `#${m.fdi}`).join(', ')
                  : 'None'}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <span className="font-semibold text-slate-700 block mb-1">
                Impacted Teeth
              </span>
              <span className="font-mono text-slate-900">
                {analysis.impactedTeeth.length
                  ? analysis.impactedTeeth
                      .map((t) => `#${t.fdi} (${t.classification})`)
                      .join(', ')
                  : 'None'}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <span className="font-semibold text-slate-700 block mb-1">
                Supernumerary
              </span>
              <span className="text-slate-900">
                {analysis.supernumerary.length
                  ? analysis.supernumerary.map((s) => s.name).join(', ')
                  : 'None'}
              </span>
            </div>
          </div>

          {/* Dental Implants & Structural Anomalies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Dental Implants ({analysis.implants.length})
              </h3>
              {analysis.implants.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No dental implants detected.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {analysis.implants.map((imp) => (
                    <li
                      key={imp.id}
                      className="flex items-center justify-between rounded border border-slate-200 px-2.5 py-1.5"
                    >
                      <span className="font-medium text-slate-900">
                        {imp.label} ({CONDITION_STYLES[imp.condition].label})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          imp.severity === 'critical'
                            ? 'text-rose-700'
                            : imp.severity === 'warning'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {imp.severity === 'normal' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        )}
                        {imp.statusLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                4-Class Segmentation Counts
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-slate-200 px-2.5 py-1.5 flex justify-between">
                  <span>Normal</span>
                  <span className="font-mono font-bold">
                    {analysis.conditionCounts.normal}
                  </span>
                </div>
                <div className="rounded border border-slate-200 px-2.5 py-1.5 flex justify-between">
                  <span>Cavity-Involved</span>
                  <span className="font-mono font-bold">
                    {analysis.conditionCounts.cavity_involved}
                  </span>
                </div>
                <div className="rounded border border-slate-200 px-2.5 py-1.5 flex justify-between">
                  <span>Impacted</span>
                  <span className="font-mono font-bold">
                    {analysis.conditionCounts.impacted}
                  </span>
                </div>
                <div className="rounded border border-slate-200 px-2.5 py-1.5 flex justify-between">
                  <span>Filling</span>
                  <span className="font-mono font-bold">
                    {analysis.conditionCounts.filling}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {analysis.structuralAnomalies.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Structural Bone & Periodontal Alerts
              </h3>
              <ul className="space-y-1.5 text-xs">
                {analysis.structuralAnomalies.map((anom) => (
                  <li
                    key={anom.id}
                    className="rounded border border-rose-200 bg-rose-50/70 px-3 py-2 text-slate-800"
                  >
                    <span className="font-semibold text-rose-800">
                      {anom.label} (Site #{anom.affectedFdi}):{' '}
                    </span>
                    {anom.description}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              AI-assisted screening report. Final diagnosis remains clinician
              responsibility.
            </span>
            <span className="font-medium text-slate-700">
              Signed: {scan.clinician}
            </span>
          </div>
        </div>

        {pdfError && (
          <p className="rounded-lg border border-[#5c212e] bg-[#2c1218] px-3 py-2 text-xs text-[#f58a99] print:hidden">
            {pdfError}
          </p>
        )}

        {/* Modal Action Buttons (hidden in print) */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 print:hidden">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] hover:border-[#2d3f50] px-3 py-2 text-xs font-medium text-[#c5d1dc] cursor-pointer"
          >
            <FileCode2 className="h-4 w-4 text-[#5ecad0]" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] hover:border-[#2d3f50] px-3 py-2 text-xs font-medium text-[#c5d1dc] cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#5ecad0]" />
            Download Summary (.md)
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] hover:border-[#2d3f50] px-3 py-2 text-xs font-medium text-[#c5d1dc] cursor-pointer"
          >
            <Printer className="h-4 w-4 text-[#5ecad0]" />
            Print View
          </button>
          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={() => void handleDownloadBackendPdf()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0d7a7f] hover:bg-[#119197] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-[#f0fafa] cursor-pointer"
          >
            {isDownloadingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4" />
            )}
            {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF Report'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

