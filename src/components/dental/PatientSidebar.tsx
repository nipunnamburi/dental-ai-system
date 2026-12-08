'use client';

import React, { useRef, useState } from 'react';
import {
  Calendar,
  FileImage,
  Loader2,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import type { AnalyzedScanRecord } from '@/types/radiograph';
import { cn } from '@/lib/utils';

interface PatientSidebarProps {
  records: AnalyzedScanRecord[];
  activeScanId: string;
  onSelectScan: (scanId: string) => void;
  onUploadFile: (file: File) => Promise<void>;
  isAnalyzing: boolean;
  analysisError?: string | null;
}

export function PatientSidebar({
  records,
  activeScanId,
  onSelectScan,
  onUploadFile,
  isAnalyzing,
  analysisError,
}: PatientSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const activeRecord =
    records.find((r) => r.scan.id === activeScanId) ?? records[0];
  const { scan, analysis } = activeRecord;

  const validateAndUpload = async (file: File | undefined) => {
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const lowerName = file.name.toLowerCase();
    const hasValidExt =
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png');
    if (!validTypes.includes(file.type) && !hasValidExt) {
      setUploadError('Please upload a .jpg, .jpeg, or .png panoramic radiograph.');
      return;
    }
    setUploadError(null);
    await onUploadFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    await validateAndUpload(file);
  };

  return (
    <aside className="w-full lg:w-[270px] xl:w-[290px] shrink-0 bg-[#111e26] border-b lg:border-b-0 lg:border-r border-[#213846] flex flex-col overflow-hidden print:hidden">
      <div className="p-4 flex flex-col gap-4 flex-1 overflow-y-auto">
        {/* Patient Case Details */}
        <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3.5 shadow-sm">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-teal-300/90">
              Patient Case
            </h2>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border',
                analysis.overallRisk === 'High'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  : analysis.overallRisk === 'Moderate'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              )}
            >
              {analysis.overallRisk} Risk
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-[#e6f1f5] font-semibold text-sm">
              <UserCheck className="h-4 w-4 text-teal-400 shrink-0" />
              <span className="truncate">{scan.patient.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 text-[11px] text-[#9ab3c2]">
              <div>
                <span className="text-[#6d8a9a]">DOB:</span>{' '}
                <span className="text-[#d3e4ed] font-mono">{scan.patient.dob}</span>
              </div>
              <div>
                <span className="text-[#6d8a9a]">ID:</span>{' '}
                <span className="text-[#d3e4ed] font-mono">{scan.patient.id}</span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                <Calendar className="h-3 w-3 text-[#6d8a9a]" />
                <span className="text-[#6d8a9a]">Scan Date:</span>
                <span className="text-[#d3e4ed] font-mono">{scan.scanDate}</span>
              </div>
            </div>
            <div className="pt-2 mt-1 border-t border-[#1e3340] text-[11px] text-[#8aa4b3] leading-relaxed">
              <span className="text-[#6d8a9a] font-medium">Indication: </span>
              {scan.patient.clinicalIndication}
            </div>
          </div>
        </section>

        {/* Recent Scans Switcher */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#c5dbe6] tracking-wide">
              Recent Scans
            </h3>
            <span className="text-[11px] font-mono text-[#7391a1]">
              {records.length} cases
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            {records.map((record) => {
              const isSelected = record.scan.id === activeScanId;
              const criticalCount = record.analysis.structuralAnomalies.filter(
                (a) => a.severity === 'critical'
              ).length;

              return (
                <button
                  key={record.scan.id}
                  type="button"
                  onClick={() => onSelectScan(record.scan.id)}
                  className={cn(
                    'w-full text-left rounded-lg px-3 py-2.5 border transition-all cursor-pointer group',
                    isSelected
                      ? 'bg-[#17303c] border-teal-400/60 shadow-[0_0_0_1px_rgba(45,212,191,0.2)]'
                      : 'bg-[#13222b]/70 border-[#213846] hover:bg-[#162934] hover:border-[#2d4c5e]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'font-mono text-xs font-semibold tracking-tight',
                        isSelected ? 'text-teal-300' : 'text-[#d8e8f0]'
                      )}
                    >
                      {record.scan.scanCode}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {record.scan.isUploaded && (
                        <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-teal-300">
                          New
                        </span>
                      )}
                      {criticalCount > 0 && (
                        <span className="inline-flex h-2 w-2 rounded-full bg-rose-400" />
                      )}
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#8aa4b3]">
                    <span className="truncate">{record.scan.patient.name}</span>
                    <span className="font-mono text-[10px] text-[#6d8a9a] shrink-0">
                      {record.scan.scanDate}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Upload New Scan Dropzone */}
        <section className="mt-auto pt-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              void validateAndUpload(file);
              e.target.value = '';
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !isAnalyzing && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isAnalyzing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              'rounded-xl border-2 border-dashed p-3.5 text-center transition-all cursor-pointer select-none',
              isDragging
                ? 'border-teal-400 bg-teal-500/10'
                : 'border-[#274353] bg-[#0e1920]/70 hover:border-teal-500/60 hover:bg-[#13232d]',
              isAnalyzing && 'opacity-75 pointer-events-none'
            )}
          >
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileImage className="h-4 w-4" />
              )}
            </div>
            <p className="text-xs font-medium text-[#d5e6ef]">
              {isAnalyzing
                ? 'Running AI Segmentation...'
                : 'Drop OPG Radiograph'}
            </p>
            <p className="mt-0.5 text-[10px] text-[#7a97a7]">
              Supports .JPG / .PNG panoramic X-rays
            </p>
          </div>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-[#051a18] font-semibold text-xs py-2.5 px-3 shadow-[0_2px_12px_rgba(20,184,166,0.28)] transition-colors cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Scan...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Upload New Scan
              </>
            )}
          </button>

          {(uploadError || analysisError) && (
            <p className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300 text-center">
              {uploadError || analysisError}
            </p>
          )}

          <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#6d8a9a]">
            <Sparkles className="h-3 w-3 text-teal-400/80" />
            <span>{analysis.modelVersion}</span>
          </div>
        </section>
      </div>
    </aside>
  );
}

