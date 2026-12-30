'use client';

import React, { useState } from 'react';
import { Download, Eye, FileDown, FileText, Loader2 } from 'lucide-react';
import {
  buildClinicalReportMarkdown,
  triggerFileDownload,
} from '@/components/dental/ClinicalReportModal';
import { downloadClinicalReportPdf } from '@/lib/api-client';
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
    <div className="enterprise-data-view flex-1 overflow-y-auto p-6 max-w-5xl w-full mx-auto space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-[#e6f1f5]">
          Clinical Diagnostic Reports
        </h1>
        <p className="text-xs text-[#8aa4b3]">
          Download ReportLab PDF reports, Markdown summaries, or preview structured findings for each OPG scan.
        </p>
      </div>

      {pdfError && (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {pdfError}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {records.map((record) => {
          const { scan, analysis } = record;
          return (
            <div
              key={scan.id}
              className="rounded-xl border border-[#213846] bg-[#13222b] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-300">
                    <FileText className="h-4 w-4" />
                    {scan.scanCode}
                  </span>
                  <span className="font-mono text-[11px] text-[#7a97a7]">
                    {scan.scanDate}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-[#e6f1f5]">
                  {scan.patient.name}{' '}
                  <span className="font-mono text-xs text-[#7a97a7]">
                    ({scan.patient.id})
                  </span>
                </h2>
                <p className="text-xs text-[#9ab3c2] line-clamp-3 leading-relaxed">
                  {analysis.summaryNotes}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#1e3340]">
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#284556] bg-[#0f1c24] hover:bg-[#172b37] px-3 py-1.5 text-xs font-medium text-[#cbe0eb] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-teal-300" />
                  Download .md
                </button>
                <button
                  type="button"
                  disabled={downloadingId === scan.id}
                  onClick={() => void handleDownloadPdf(record)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#284556] bg-[#0f1c24] hover:bg-[#172b37] disabled:opacity-60 px-3 py-1.5 text-xs font-medium text-[#cbe0eb] cursor-pointer"
                >
                  {downloadingId === scan.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-300" />
                  ) : (
                    <FileDown className="h-3.5 w-3.5 text-teal-300" />
                  )}
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewReport(scan.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 px-3 py-1.5 text-xs font-semibold text-[#051a18] cursor-pointer"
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

