'use client';

import React, { useState } from 'react';
import { Download, Eye, FileDown, FileText, Loader2 } from 'lucide-react';
import { triggerFileDownload } from '@/components/dental/ClinicalReportModal';
import { downloadClinicalReportPdf } from '@/lib/api-client';
import { buildClinicalReportMarkdown } from '@/lib/clinical-report';
import type { AnalyzedScanRecord } from '@/types/radiograph';

interface ReportsViewProps {
  records: AnalyzedScanRecord[];
  clinicName: string;
  onPreviewReport: (scanId: string) => void;
}

export function ReportsView({
  records,
  clinicName,
  onPreviewReport,
}: ReportsViewProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleDownloadPdf = async (record: AnalyzedScanRecord) => {
    setDownloadingId(record.scan.id);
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
      setDownloadingId(null);
    }
  };

  return (
    <div className="enterprise-data-view flex-1 overflow-y-auto p-5 sm:p-6 max-w-5xl w-full mx-auto space-y-5 print:hidden">
      <div>
        <h1 className="text-lg font-semibold text-[#e8eef4] tracking-[-0.015em]">
          Clinical Diagnostic Reports
        </h1>
        <p className="text-xs text-[#94a6b8] mt-0.5">
          Download ReportLab PDF reports, Markdown summaries, or preview structured findings for each OPG scan.
        </p>
      </div>

      {pdfError && (
        <p className="rounded-md border border-[#5c212e] bg-[#2c1218] px-3 py-2 text-xs text-[#f58a99]">
          {pdfError}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {records.map((record) => {
          const { scan, analysis } = record;
          return (
            <div
              key={scan.id}
              className="rounded-lg border border-[#1c2834] bg-[#101820] p-4 flex flex-col justify-between gap-4 hover:border-[#2d3f50] transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[#5ecad0]">
                    <FileText className="h-4 w-4 shrink-0" />
                    {scan.scanCode}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#7f92a6]">
                    {scan.scanDate}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-[#e8eef4]">
                  {scan.patient.name}{' '}
                  <span className="font-mono text-xs tabular-nums text-[#7f92a6]">
                    ({scan.patient.id})
                  </span>
                </h2>
                <p className="text-xs text-[#94a6b8] line-clamp-3 leading-relaxed">
                  {analysis.summaryNotes}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#1c2834]">
                <button
                  type="button"
                  onClick={() => {
                    const md = buildClinicalReportMarkdown(record, clinicName);
                    triggerFileDownload(
                      md,
                      `${scan.scanCode}-${scan.patient.id}-clinical-report.md`,
                      'text/markdown;charset=utf-8'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] hover:border-[#2d3f50] px-3 py-1.5 text-xs font-medium text-[#c5d1dc] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-[#5ecad0]" />
                  Download .md
                </button>
                <button
                  type="button"
                  disabled={downloadingId === scan.id}
                  onClick={() => void handleDownloadPdf(record)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] hover:border-[#2d3f50] disabled:opacity-60 px-3 py-1.5 text-xs font-medium text-[#c5d1dc] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {downloadingId === scan.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5ecad0]" />
                  ) : (
                    <FileDown className="h-3.5 w-3.5 text-[#5ecad0]" />
                  )}
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewReport(scan.id)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0d7a7f] hover:bg-[#119197] px-3 py-1.5 text-xs font-semibold text-[#f0fafa] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Open Report
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

