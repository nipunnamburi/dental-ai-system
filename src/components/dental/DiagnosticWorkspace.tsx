'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileCheck2, ShieldAlert } from 'lucide-react';
import {
  ClinicalReportModal,
} from '@/components/dental/ClinicalReportModal';
import { FindingsSidebar } from '@/components/dental/FindingsSidebar';
import {
  OpgViewer,
  type DiagnosticTarget,
} from '@/components/dental/OpgViewer';
import { PatientSidebar } from '@/components/dental/PatientSidebar';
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
    useOfflineMockFallback: false,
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
  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);

  const activeRecord = useMemo(
    () => records.find((r) => r.scan.id === activeScanId) ?? records[0],
    [records, activeScanId]
  );

  // Filter teeth/implants by confidence threshold from settings
  const filteredAnalysis = useMemo(() => {
    const { analysis } = activeRecord;
    return {
      ...analysis,
      teeth: analysis.teeth.filter(
        (t) => t.confidence >= settings.confidenceThreshold
      ),
      implants: analysis.implants.filter(
        (i) => i.confidence >= settings.confidenceThreshold
      ),
    };
  }, [activeRecord, settings.confidenceThreshold]);

  const handleSelectScan = (scanId: string) => {
    setActiveScanId(scanId);
    setActiveTarget(null);
    setHoveredTarget(null);
    setConditionFilter(null);
    setFocusRequest(null);
  };

  const handleUploadFile = async (file: File) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(file);
      const dims = await readImageDimensions(objectUrl);
      const newRecord = await analyzeRadiograph({
        file,
        imageUrl: objectUrl,
        fileName: file.name,
        imageWidth: dims.width,
        imageHeight: dims.height,
        clinician: settings.clinicianName,
        allowMockFallback: settings.useOfflineMockFallback,
      });
      setRecords((prev) => [newRecord, ...prev]);
      setActiveScanId(newRecord.scan.id);
      setActiveTarget(null);
      setConditionFilter(null);
      setActiveTab('dashboard');
      void refreshBackendHealth();
    } catch (err) {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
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
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#0d181e] text-[#e6f1f5] lg:overflow-hidden">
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
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadFile(file);
          e.target.value = '';
        }}
      />

      {activeTab === 'dashboard' && (
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          <PatientSidebar
            records={records}
            activeScanId={activeRecord.scan.id}
            onSelectScan={handleSelectScan}
            onUploadFile={handleUploadFile}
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
            />

            {/* Bottom Action Bar */}
            <footer className="h-14 shrink-0 border-t border-[#1d3340] bg-[#0f1c24] px-4 flex items-center justify-between gap-3 print:hidden">
              <div className="hidden sm:flex items-center gap-3 text-xs text-[#8aa4b3] min-w-0">
                <span className="inline-flex items-center gap-1.5 font-mono text-teal-300">
                  <FileCheck2 className="h-4 w-4 shrink-0" />
                  {activeRecord.scan.scanCode}
                </span>
                <span className="text-[#355363]">•</span>
                <span className="truncate">
                  {filteredAnalysis.teeth.length} teeth segmented •{' '}
                  {filteredAnalysis.implants.length} implants
                </span>
                {filteredAnalysis.structuralAnomalies.length > 0 && (
                  <>
                    <span className="text-[#355363]">•</span>
                    <span className="inline-flex items-center gap-1 text-rose-300 font-medium">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {filteredAnalysis.structuralAnomalies.length} structural
                      alerts
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 mx-auto sm:mx-0">
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#051a18] font-semibold text-xs px-4 py-2 shadow-[0_2px_14px_rgba(20,184,166,0.3)] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Clinical Report</span>
                  <span className="rounded bg-[#062925]/25 px-1.5 py-0.5 text-[10px] font-mono">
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
