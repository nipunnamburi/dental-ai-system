'use client';

import React, { useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  FileImage,
  Loader2,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import type { AnalyzedScanRecord } from '@/types/radiograph';
import { cn } from '@/lib/utils';

export interface PatientUploadMetadata {
  patientName?: string;
  patientId?: string;
  patientDob?: string;
  clinicalIndication?: string;
}

interface PatientSidebarProps {
  records: AnalyzedScanRecord[];
  activeScanId: string;
  onSelectScan: (scanId: string) => void;
  onUploadFile: (file: File, metadata?: PatientUploadMetadata) => Promise<void>;
  uploadMetadata?: PatientUploadMetadata;
  onUploadMetadataChange?: (patch: Partial<PatientUploadMetadata>) => void;
  isAnalyzing: boolean;
  analysisError?: string | null;
}

export function PatientSidebar({
  records,
  activeScanId,
  onSelectScan,
  onUploadFile,
  uploadMetadata = {},
  onUploadMetadataChange,
  isAnalyzing,
  analysisError,
}: PatientSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showMetadata, setShowMetadata] = useState(false);

  const hasMetadata = Boolean(
    uploadMetadata.patientName?.trim() ||
      uploadMetadata.patientId?.trim() ||
      uploadMetadata.patientDob?.trim() ||
      uploadMetadata.clinicalIndication?.trim()
  );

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
    await onUploadFile(file, uploadMetadata);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    await validateAndUpload(file);
  };

  return (
    <aside className="enterprise-patient-panel w-full lg:w-[270px] xl:w-[290px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#1c2834] bg-[#0e151c] flex flex-col overflow-hidden print:hidden">
      <div className="p-3 flex flex-col gap-3 flex-1 overflow-y-auto">
        {/* Patient Case Details */}
        <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
          <div className="flex items-center justify-between mb-1.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#5ecad0]">
              Patient Case
            </h2>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border',
                analysis.overallRisk === 'High'
                  ? 'bg-[#2c1218] text-[#f58a99] border-[#5c212e]'
                  : analysis.overallRisk === 'Moderate'
                  ? 'bg-[#29210d] text-[#f0c35e] border-[#594418]'
                  : 'bg-[#0e2620] text-[#5fd4a7] border-[#1f5745]'
              )}
            >
              {analysis.overallRisk} Risk
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-[#e8eef4] font-semibold text-sm">
              <UserCheck className="h-4 w-4 text-[#5ecad0] shrink-0" />
              <span className="truncate">{scan.patient.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 text-[11px] text-[#94a6b8]">
              <div>
                <span className="text-[#7f92a6]">DOB:</span>{' '}
                <span className="text-[#c5d1dc] font-mono tabular-nums">{scan.patient.dob}</span>
              </div>
              <div>
                <span className="text-[#7f92a6]">ID:</span>{' '}
                <span className="text-[#c5d1dc] font-mono tabular-nums">{scan.patient.id}</span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                <Calendar className="h-3 w-3 text-[#7f92a6]" />
                <span className="text-[#7f92a6]">Scan Date:</span>
                <span className="text-[#c5d1dc] font-mono tabular-nums">{scan.scanDate}</span>
              </div>
            </div>
            <div className="pt-2 mt-1 border-t border-[#1c2834] text-[11px] text-[#94a6b8] leading-relaxed">
              <span className="text-[#c5d1dc] font-medium">Indication: </span>
              {scan.patient.clinicalIndication}
            </div>
          </div>
        </section>

        {/* Recent Scans Switcher */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#e8eef4] tracking-[0.04em]">
              Recent Scans
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-[#7f92a6]">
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
                    'w-full text-left rounded-md px-2.5 py-2 border transition-all cursor-pointer group',
                    isSelected
                      ? 'bg-[#112a31] border-[#1f5c63]'
                      : 'bg-[#101820] border-[#1c2834] hover:bg-[#1a2734] hover:border-[#2d3f50]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'font-mono tabular-nums text-xs font-semibold tracking-tight',
                        isSelected ? 'text-[#5ecad0]' : 'text-[#e8eef4]'
                      )}
                    >
                      {record.scan.scanCode}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {record.scan.isUploaded && (
                        <span className="rounded border border-[#1f5c63] bg-[#112a31] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#5ecad0]">
                          New
                        </span>
                      )}
                      {criticalCount > 0 && (
                        <>
                          <span
                            className="inline-flex h-2 w-2 rounded-full bg-[#f43f5e]"
                            aria-hidden="true"
                          />
                          <span className="sr-only">
                            {criticalCount} critical{' '}
                            {criticalCount === 1 ? 'anomaly' : 'anomalies'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#94a6b8]">
                    <span className="truncate">{record.scan.patient.name}</span>
                    <span className="font-mono tabular-nums text-[10px] text-[#7f92a6] shrink-0">
                      {record.scan.scanDate}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Upload New Scan Dropzone */}
        <section className="mt-auto pt-1 space-y-1.5">
          {onUploadMetadataChange && (
            <div className="rounded-lg border border-[#1c2834] bg-[#101820]">
              <button
                type="button"
                aria-expanded={showMetadata}
                onClick={() => setShowMetadata((open) => !open)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-medium text-[#c5d1dc] hover:text-[#5ecad0] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  Patient metadata
                  <span className="text-[#7f92a6] font-normal">(optional)</span>
                  {hasMetadata && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#5ecad0]"
                      aria-hidden="true"
                    />
                  )}
                </span>
                {showMetadata ? (
                  <ChevronUp className="h-3.5 w-3.5 text-[#7f92a6]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-[#7f92a6]" />
                )}
              </button>

              {showMetadata && (
                <div className="px-3 pb-3 pt-1 space-y-2 border-t border-[#1c2834]">
                  <div>
                    <label
                      htmlFor="upload-patient-name"
                      className="block text-[10px] font-medium text-[#94a6b8] mb-0.5"
                    >
                      Patient name
                    </label>
                    <input
                      id="upload-patient-name"
                      type="text"
                      value={uploadMetadata.patientName ?? ''}
                      onChange={(e) =>
                        onUploadMetadataChange({ patientName: e.target.value })
                      }
                      placeholder="e.g., Jane Doe"
                      className="w-full rounded-md bg-[#141e28] border border-[#233240] px-2 py-1.5 text-[11px] text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label
                        htmlFor="upload-patient-id"
                        className="block text-[10px] font-medium text-[#94a6b8] mb-0.5"
                      >
                        Patient ID
                      </label>
                      <input
                        id="upload-patient-id"
                        type="text"
                        value={uploadMetadata.patientId ?? ''}
                        onChange={(e) =>
                          onUploadMetadataChange({ patientId: e.target.value })
                        }
                        placeholder="PM10420"
                        className="w-full rounded-md bg-[#141e28] border border-[#233240] px-2 py-1.5 text-[11px] font-mono tabular-nums text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="upload-patient-dob"
                        className="block text-[10px] font-medium text-[#94a6b8] mb-0.5"
                      >
                        DOB
                      </label>
                      <input
                        id="upload-patient-dob"
                        type="text"
                        value={uploadMetadata.patientDob ?? ''}
                        onChange={(e) =>
                          onUploadMetadataChange({ patientDob: e.target.value })
                        }
                        placeholder="DD/MM/YYYY"
                        className="w-full rounded-md bg-[#141e28] border border-[#233240] px-2 py-1.5 text-[11px] font-mono tabular-nums text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0]"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="upload-clinical-indication"
                      className="block text-[10px] font-medium text-[#94a6b8] mb-0.5"
                    >
                      Clinical indication
                    </label>
                    <input
                      id="upload-clinical-indication"
                      type="text"
                      value={uploadMetadata.clinicalIndication ?? ''}
                      onChange={(e) =>
                        onUploadMetadataChange({
                          clinicalIndication: e.target.value,
                        })
                      }
                      placeholder="e.g., Implant follow-up"
                      className="w-full rounded-md bg-[#141e28] border border-[#233240] px-2 py-1.5 text-[11px] text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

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
            aria-label="Drop or select an OPG radiograph file"
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isAnalyzing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              'rounded-lg border border-dashed p-2.5 text-center transition-all cursor-pointer select-none',
              isDragging
                ? 'border-[#22a8b0] bg-[#112a31]'
                : 'border-[#233240] bg-[#101820] hover:border-[#1f5c63] hover:bg-[#112a31]/50',
              isAnalyzing && 'opacity-75 pointer-events-none'
            )}
          >
            <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-md border border-[#1f5c63] bg-[#112a31] text-[#5ecad0]">
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileImage className="h-4 w-4" />
              )}
            </div>
            <p className="text-xs font-medium text-[#e8eef4]">
              {isAnalyzing
                ? 'Running AI Segmentation...'
                : 'Drop OPG Radiograph'}
            </p>
            <p className="mt-0.5 text-[10px] text-[#7f92a6]">
              Supports .JPG / .PNG panoramic X-rays
            </p>
          </div>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0d7a7f] hover:bg-[#119197] disabled:opacity-60 disabled:cursor-not-allowed text-[#f0fafa] font-semibold text-xs py-2 px-3 shadow-sm transition-colors cursor-pointer"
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
            <p className="rounded-md border border-[#5c212e] bg-[#2c1218] px-2.5 py-1.5 text-[11px] text-[#f58a99] text-center">
              {uploadError || analysisError}
            </p>
          )}

          <div className="pt-0.5 flex items-center justify-center gap-1.5 text-[10px] text-[#7f92a6]">
            <Sparkles className="h-3 w-3 text-[#5ecad0] shrink-0" />
            <span className="truncate">{analysis.modelVersion}</span>
          </div>
        </section>
      </div>
    </aside>
  );
}

