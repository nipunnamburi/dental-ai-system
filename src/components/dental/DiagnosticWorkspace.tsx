'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileCheck2, ShieldAlert } from 'lucide-react';
import { AboutView } from '@/components/dental/AboutView';
import {
  ClinicalReportModal,
} from '@/components/dental/ClinicalReportModal';
import { FindingsSidebar } from '@/components/dental/FindingsSidebar';
import {
  OpgViewer,
  type DiagnosticTarget,
} from '@/components/dental/OpgViewer';
import {
  PatientSidebar,
  type PatientUploadMetadata,
} from '@/components/dental/PatientSidebar';
import { PatientsView } from '@/components/dental/PatientsView';
import { ReportsView } from '@/components/dental/ReportsView';
import { SettingsView } from '@/components/dental/SettingsView';
import { TopNavBar } from '@/components/dental/TopNavBar';
import {
  fetchBackendHealth,
  type BackendHealthResponse,
} from '@/lib/api-client';
import {
  analyzeRadiograph,
  getInitialScanCases,
} from '@/lib/mock-analysis';
import { cn } from '@/lib/utils';
import type {
  AnalyzedScanRecord,
  AppNavTab,
  DiagnosticSettings,
  ToothConditionClass,
} from '@/types/radiograph';

export function DiagnosticWorkspace() {
  const initialRecords = useMemo(() => getInitialScanCases(), []);
  const [records, setRecords] = useState<AnalyzedScanRecord[]>(initialRecords);
  const [activeScanId, setActiveScanId] = useState<string>(
    initialRecords[0].scan.id
  );
  const [activeTab, setActiveTab] = useState<AppNavTab>('dashboard');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] =
    useState<BackendHealthResponse | null>(null);
  const [backendState, setBackendState] = useState<
    'checking' | 'online' | 'offline'
  >('checking');

  const [settings, setSettings] = useState<DiagnosticSettings>({
    overlayOpacity: 0.85,
    confidenceThreshold: 0.75,
    showFdiByDefault: true,
    showMasksByDefault: true,
    highlightCriticalAnomalies: true,
    clinicName: 'Dental AI Diagnostic Center',
    clinicianName: 'Dr. A. Patel',
  });

  const refreshBackendHealth = useCallback(async () => {
    setBackendState('checking');
    try {
      const health = await fetchBackendHealth();
      setBackendHealth(health);
      setBackendState('online');
    } catch {
      setBackendHealth(null);
      setBackendState('offline');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchBackendHealth(controller.signal)
      .then((health) => {
        setBackendHealth(health);
        setBackendState('online');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setBackendHealth(null);
          setBackendState('offline');
        }
      });
    return () => controller.abort();
  }, []);

  const [showMasks, setShowMasks] = useState(true);
  const [showFdi, setShowFdi] = useState(true);
  const [conditionFilter, setConditionFilter] =
    useState<ToothConditionClass | null>(null);

  const [activeTarget, setActiveTarget] = useState<DiagnosticTarget | null>(
    null
  );
  const [hoveredTarget, setHoveredTarget] = useState<DiagnosticTarget | null>(
    null
  );
  const [focusRequest, setFocusRequest] = useState<{
    target: DiagnosticTarget;
    nonce: number;
  } | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [uploadMetadata, setUploadMetadata] = useState<PatientUploadMetadata>(
    {}
  );
  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);
  const createdObjectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = createdObjectUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const activeRecord = useMemo(
    () => records.find((r) => r.scan.id === activeScanId) ?? records[0],
    [records, activeScanId]
  );

  // Filter teeth/implants by confidence threshold and recompute conditionCounts
  const filteredAnalysis = useMemo(() => {
    const { analysis } = activeRecord;
    const allFdiSet = new Set<string>([
      ...analysis.teeth.map((t) => t.fdi),
      ...analysis.implants.map((i) => i.fdi),
    ]);
    const teeth = analysis.teeth.filter(
      (t) => t.confidence >= settings.confidenceThreshold
    );
    const implants = analysis.implants.filter(
      (i) => i.confidence >= settings.confidenceThreshold
    );
    const filteredToothFdiSet = new Set<string>(teeth.map((t) => t.fdi));
    const filteredEntityFdiSet = new Set<string>([
      ...teeth.map((t) => t.fdi),
      ...implants.map((i) => i.fdi),
    ]);
    const impactedTeeth = analysis.impactedTeeth.filter((imp) =>
      filteredToothFdiSet.has(imp.fdi)
    );
    const supernumerary = analysis.supernumerary.filter(
      (s) => s.confidence >= settings.confidenceThreshold
    );
    const structuralAnomalies = analysis.structuralAnomalies.filter((a) => {
      if ((a.confidence ?? 1) < settings.confidenceThreshold) return false;
      if (allFdiSet.has(a.affectedFdi)) {
        return filteredEntityFdiSet.has(a.affectedFdi);
      }
      return true;
    });
    const conditionCounts: Record<ToothConditionClass, number> = {
      normal: 0,
      cavity_involved: 0,
      impacted: 0,
      filling: 0,
    };
    for (const t of teeth) {
      conditionCounts[t.condition] += 1;
    }
    for (const imp of implants) {
      conditionCounts[imp.condition] += 1;
    }
    return {
      ...analysis,
      teeth,
      implants,
      impactedTeeth,
      supernumerary,
      structuralAnomalies,
      conditionCounts,
    };
  }, [activeRecord, settings.confidenceThreshold]);

  const handleSelectScan = (scanId: string) => {
    setActiveScanId(scanId);
    setActiveTarget(null);
    setHoveredTarget(null);
    setConditionFilter(null);
    setFocusRequest(null);
  };

  const handleUploadFile = async (
    file: File,
    metadata?: PatientUploadMetadata
  ) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    let objectUrl: string | null = null;
    const effectiveMeta = metadata ?? uploadMetadata;
    try {
      objectUrl = URL.createObjectURL(file);
      createdObjectUrlsRef.current.add(objectUrl);
      const dims = await readImageDimensions(objectUrl);
      const newRecord = await analyzeRadiograph({
        file,
        imageUrl: objectUrl,
        fileName: file.name,
        imageWidth: dims.width,
        imageHeight: dims.height,
        clinician: settings.clinicianName,
        patientId: effectiveMeta.patientId?.trim() || undefined,
        patientName: effectiveMeta.patientName?.trim() || undefined,
        patientDob: effectiveMeta.patientDob?.trim() || undefined,
        clinicalIndication:
          effectiveMeta.clinicalIndication?.trim() || undefined,
      });
      setRecords((prev) => [newRecord, ...prev]);
      setActiveScanId(newRecord.scan.id);
      setActiveTarget(null);
      setConditionFilter(null);
      setUploadMetadata({});
      setActiveTab('dashboard');
      void refreshBackendHealth();
    } catch (err) {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        createdObjectUrlsRef.current.delete(objectUrl);
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to analyze radiograph via FastAPI backend.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFocusFinding = (target: DiagnosticTarget) => {
    setActiveTarget(target);
    setFocusRequest((prev) => ({
      target,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  const handleToggleConditionFilter = (cond: ToothConditionClass) => {
    setConditionFilter((prev) => (prev === cond ? null : cond));
  };

  return (
    <div className="enterprise-shell min-h-screen lg:h-screen flex flex-col lg:overflow-hidden print:hidden">
      <TopNavBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        clinicianName={settings.clinicianName}
        scanCount={records.length}
        backendState={backendState}
        backendHealth={backendHealth}
      />

      {/* Hidden quick upload input triggered from center viewer bar */}
      <input
        ref={quickUploadInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        disabled={isAnalyzing}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadFile(file);
          e.target.value = '';
        }}
      />

      {activeTab === 'dashboard' && (
        <div className="enterprise-dashboard">
          <section className="enterprise-context print:hidden">
            <p className="enterprise-context-kicker">
              Clinical workspace <span className="mx-1.5 text-[#34475a]">/</span>
              Imaging review
            </p>
            <div className="enterprise-context-row">
              <div>
                <h1 className="enterprise-context-title">Diagnostic workspace</h1>
                <p className="enterprise-context-subtitle">
                  Review panoramic imaging and AI-assisted clinical findings
                </p>
              </div>
              <div className="enterprise-case-identity">
                <span className="enterprise-case-avatar" aria-hidden="true">
                  {activeRecord.scan.patient.name
                    .split(/\s+/)
                    .map((part) => part[0] ?? '')
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
                <div>
                  <p className="enterprise-case-name">
                    {activeRecord.scan.patient.name}
                  </p>
                  <p className="enterprise-case-id">
                    Patient ID {activeRecord.scan.patient.id}
                  </p>
                </div>
                <span
                  className={cn(
                    'ml-2 inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase whitespace-nowrap',
                    filteredAnalysis.overallRisk === 'High'
                      ? 'border-[#5c212e] bg-[#2c1218] text-[#f58a99]'
                      : filteredAnalysis.overallRisk === 'Moderate'
                      ? 'border-[#594418] bg-[#29210d] text-[#f0c35e]'
                      : 'border-[#1f5745] bg-[#0e2620] text-[#5fd4a7]'
                  )}
                >
                  {filteredAnalysis.overallRisk} risk
                </span>
              </div>
            </div>
            <div className="enterprise-metrics" aria-label="Case overview">
              <div className="enterprise-metric">
                <div>
                  <p className="enterprise-metric-label">Scan reference</p>
                  <p className="enterprise-metric-value font-mono tabular-nums">
                    {activeRecord.scan.scanCode}
                  </p>
                </div>
              </div>
              <div className="enterprise-metric">
                <div>
                  <p className="enterprise-metric-label">Teeth segmented</p>
                  <p className="enterprise-metric-value tabular-nums">
                    {filteredAnalysis.teeth.length}
                  </p>
                </div>
              </div>
              <div className="enterprise-metric">
                <div>
                  <p className="enterprise-metric-label">Implants</p>
                  <p className="enterprise-metric-value tabular-nums">
                    {filteredAnalysis.implants.length}
                  </p>
                </div>
              </div>
              <div className="enterprise-metric enterprise-metric-alert">
                <div>
                  <p className="enterprise-metric-label">Structural alerts</p>
                  <p className="enterprise-metric-value tabular-nums">
                    {filteredAnalysis.structuralAnomalies.length}
                  </p>
                </div>
              </div>
            </div>
          </section>

        <main className="enterprise-dashboard-grid flex flex-1 min-h-0 flex-col overflow-hidden lg:flex-row print:hidden">
          <PatientSidebar
            records={records}
            activeScanId={activeRecord.scan.id}
            onSelectScan={handleSelectScan}
            onUploadFile={handleUploadFile}
            uploadMetadata={uploadMetadata}
            onUploadMetadataChange={(patch) =>
              setUploadMetadata((prev) => ({ ...prev, ...patch }))
            }
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
          />

          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            <OpgViewer
              key={activeRecord.scan.id}
              scan={activeRecord.scan}
              analysis={filteredAnalysis}
              activeTarget={activeTarget}
              hoveredTarget={hoveredTarget}
              onSelectTarget={setActiveTarget}
              onHoverTarget={setHoveredTarget}
              conditionFilter={conditionFilter}
              overlayOpacity={settings.overlayOpacity}
              showMasks={showMasks}
              showFdi={showFdi}
              onToggleMasks={() => setShowMasks((v) => !v)}
              onToggleFdi={() => setShowFdi((v) => !v)}
              onQuickUploadClick={() => quickUploadInputRef.current?.click()}
              focusRequest={focusRequest}
              isAnalyzing={isAnalyzing}
            />

            {/* Bottom Action Bar */}
            <footer className="enterprise-dashboard-footer min-h-14 shrink-0 border-t px-3 lg:px-4 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-x-3 gap-y-2 print:hidden">
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#94a6b8] min-w-0 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums text-[#5ecad0] shrink-0 whitespace-nowrap">
                  <FileCheck2 className="h-4 w-4 shrink-0" />
                  {activeRecord.scan.scanCode}
                </span>
                <span className="hidden xl:inline text-[#2d3f50] shrink-0">•</span>
                <span className="hidden xl:inline tabular-nums shrink-0 whitespace-nowrap">
                  {filteredAnalysis.teeth.length} teeth
                  <span className="hidden 2xl:inline"> segmented</span>
                  {' • '}
                  {filteredAnalysis.implants.length}{' '}
                  {filteredAnalysis.implants.length === 1 ? 'implant' : 'implants'}
                </span>
                {filteredAnalysis.structuralAnomalies.length > 0 && (
                  <>
                    <span className="text-[#2d3f50] shrink-0">•</span>
                    <span className="inline-flex items-center gap-1 text-[#f58a99] font-medium tabular-nums shrink-0 whitespace-nowrap">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      {filteredAnalysis.structuralAnomalies.length}
                      <span className="hidden 2xl:inline"> structural</span>{' '}
                      {filteredAnalysis.structuralAnomalies.length === 1
                        ? 'alert'
                        : 'alerts'}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 mx-auto sm:mx-0 shrink-0">
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0d7a7f] hover:bg-[#119197] text-[#f0fafa] font-semibold text-xs px-3 lg:px-4 py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Download Clinical Report</span>
                  <span className="rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-mono text-[#f0fafa] whitespace-nowrap shrink-0">
                    PDF / MD
                  </span>
                </button>
              </div>
            </footer>
          </div>

          <FindingsSidebar
            analysis={filteredAnalysis}
            activeTarget={activeTarget}
            hoveredTarget={hoveredTarget}
            onFocusFinding={handleFocusFinding}
            onHoverFinding={setHoveredTarget}
            conditionFilter={conditionFilter}
            onToggleConditionFilter={handleToggleConditionFilter}
          />
        </main>
        </div>
      )}

      {activeTab === 'patients' && (
        <PatientsView
          records={records}
          activeScanId={activeRecord.scan.id}
          onOpenScanInDashboard={(scanId) => {
            handleSelectScan(scanId);
            setActiveTab('dashboard');
          }}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsView
          records={records}
          clinicName={settings.clinicName}
          onPreviewReport={(scanId) => {
            handleSelectScan(scanId);
            setReportOpen(true);
          }}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          settings={settings}
          backendState={backendState}
          backendHealth={backendHealth}
          onRefreshHealth={() => void refreshBackendHealth()}
          onUpdateSettings={(patch) => {
            if (
              patch.confidenceThreshold !== undefined &&
              patch.confidenceThreshold !== settings.confidenceThreshold
            ) {
              setActiveTarget(null);
              setHoveredTarget(null);
              setFocusRequest(null);
              setConditionFilter(null);
            }
            setSettings((prev) => {
              const next = { ...prev, ...patch };
              if (patch.showFdiByDefault !== undefined) {
                setShowFdi(patch.showFdiByDefault);
              }
              if (patch.showMasksByDefault !== undefined) {
                setShowMasks(patch.showMasksByDefault);
              }
              return next;
            });
          }}
        />
      )}

      {activeTab === 'about' && (
        <AboutView
          backendState={backendState}
          backendHealth={backendHealth}
        />
      )}

      <ClinicalReportModal
        open={reportOpen}
        onOpenChange={setReportOpen}
        record={activeRecord}
        clinicName={settings.clinicName}
      />
    </div>
  );
}

function readImageDimensions(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 2041,
        height: img.naturalHeight || 1024,
      });
    };
    img.onerror = () => resolve({ width: 2041, height: 1024 });
    img.src = src;
  });
}
