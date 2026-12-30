'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Contrast,
  Eye,
  EyeOff,
  Hand,
  Hash,
  Layers,
  Maximize2,
  MousePointer2,
  Pencil,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { CONDITION_STYLES } from '@/lib/clinical-theme';
import type {
  AnalysisResult,
  AnnotationPin,
  MeasurementLine,
  NormalizedPoint,
  ScanCase,
  ToothConditionClass,
  ViewerTool,
} from '@/types/radiograph';
import { cn } from '@/lib/utils';

export interface DiagnosticTarget {
  kind: 'tooth' | 'implant' | 'missing' | 'supernumerary' | 'anomaly';
  id: string;
  fdi?: string;
  label: string;
  point: NormalizedPoint;
  condition?: ToothConditionClass;
  confidence?: number;
  detail?: string;
  severity?: 'normal' | 'warning' | 'critical';
}

interface OpgViewerProps {
  scan: ScanCase;
  analysis: AnalysisResult;
  activeTarget: DiagnosticTarget | null;
  hoveredTarget: DiagnosticTarget | null;
  onSelectTarget: (target: DiagnosticTarget | null) => void;
  onHoverTarget: (target: DiagnosticTarget | null) => void;
  conditionFilter: ToothConditionClass | null;
  overlayOpacity: number;
  showMasks: boolean;
  showFdi: boolean;
  onToggleMasks: () => void;
  onToggleFdi: () => void;
  onQuickUploadClick: () => void;
  focusRequest: { target: DiagnosticTarget; nonce: number } | null;
  isAnalyzing?: boolean;
}

const ARCH_CALIBRATION_MM = 148; // Approx panoramic arch horizontal span in mm across 1000 units

export function OpgViewer({
  scan,
  analysis,
  activeTarget,
  hoveredTarget,
  onSelectTarget,
  onHoverTarget,
  conditionFilter,
  overlayOpacity,
  showMasks,
  showFdi,
  onToggleMasks,
  onToggleFdi,
  onQuickUploadClick,
  focusRequest,
  isAnalyzing = false,
}: OpgViewerProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingPan, setIsDraggingPan] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );

  const [brightness, setBrightness] = useState(105);
  const [contrast, setContrast] = useState(108);
  const [inverted, setInverted] = useState(false);
  const [showAdjustments, setShowAdjustments] = useState(false);

  const [activeTool, setActiveTool] = useState<ViewerTool>('inspect');
  const [measurements, setMeasurements] = useState<MeasurementLine[]>([]);
  const [pendingMeasureStart, setPendingMeasureStart] =
    useState<NormalizedPoint | null>(null);
  const [cursorPoint, setCursorPoint] = useState<NormalizedPoint | null>(null);
  const [annotations, setAnnotations] = useState<AnnotationPin[]>([]);
  const [pendingPinPoint, setPendingPinPoint] = useState<NormalizedPoint | null>(null);
  const [pinDraft, setPinDraft] = useState('');

  // Smoothly focus/center when a finding is clicked in the right panel
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!focusRequest || !svgEl) return;
    const svgRect = svgEl.getBoundingClientRect();
    if (svgRect.width === 0 || svgRect.height === 0) return;
    const baseImgWidth = svgRect.width / zoom;
    const baseImgHeight = svgRect.height / zoom;
    const targetZoom = Math.max(zoom, 1.55);
    const [nx, ny] = focusRequest.target.point;
    // Offset pan relative to center (500, 250) in normalized space
    const dxNorm = (500 - nx) / 1000;
    const dyNorm = (250 - ny) / 500;

    const frameId = requestAnimationFrame(() => {
      setZoom(targetZoom);
      setPan({
        x: dxNorm * baseImgWidth * targetZoom,
        y: dyNorm * baseImgHeight * targetZoom,
      });
    });
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  const toNormalizedPoint = useCallback(
    (clientX: number, clientY: number): NormalizedPoint | null => {
      if (!svgRef.current) return null;
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const x = Math.max(0, Math.min(1000, ((clientX - rect.left) / rect.width) * 1000));
      const y = Math.max(0, Math.min(500, ((clientY - rect.top) / rect.height) * 500));
      return [Math.round(x), Math.round(y)];
    },
    []
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((prev) => Number(Math.min(4, Math.max(0.75, prev + delta)).toFixed(2)));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    if (activeTool === 'measure') {
      const pt = toNormalizedPoint(e.clientX, e.clientY);
      if (!pt) return;
      if (!pendingMeasureStart) {
        setPendingMeasureStart(pt);
      } else {
        const dx = ((pt[0] - pendingMeasureStart[0]) / 1000) * ARCH_CALIBRATION_MM;
        const dy = ((pt[1] - pendingMeasureStart[1]) / 500) * (ARCH_CALIBRATION_MM * 0.5);
        const distMm = Number(Math.hypot(dx, dy).toFixed(1));
        setMeasurements((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            start: pendingMeasureStart,
            end: pt,
            distanceMm: distMm,
          },
        ]);
        setPendingMeasureStart(null);
      }
      return;
    }

    if (activeTool === 'annotate') {
      const pt = toNormalizedPoint(e.clientX, e.clientY);
      if (pt) {
        setPendingPinPoint(pt);
        setPinDraft('');
      }
      return;
    }

    if (activeTool === 'pan' || zoom > 1) {
      setIsDraggingPan(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool === 'measure' && pendingMeasureStart) {
      const pt = toNormalizedPoint(e.clientX, e.clientY);
      if (pt) setCursorPoint(pt);
    }

    if (!isDraggingPan || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDraggingPan(false);
    dragStartRef.current = null;
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleResetFilters = () => {
    setBrightness(105);
    setContrast(108);
    setInverted(false);
  };

  const savePendingPin = () => {
    if (!pendingPinPoint || !pinDraft.trim()) {
      setPendingPinPoint(null);
      return;
    }
    setAnnotations((prev) => [
      ...prev,
      {
        id: `pin-${Date.now()}`,
        position: pendingPinPoint,
        note: pinDraft.trim(),
        createdAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ]);
    setPendingPinPoint(null);
    setPinDraft('');
  };

  const displayedTooltip = hoveredTarget ?? activeTarget;

  const implantFdiSet = useMemo(
    () => new Set(analysis.implants.map((i) => i.fdi)),
    [analysis.implants]
  );

  const highlightId = hoveredTarget?.id ?? activeTarget?.id ?? null;
  const highlightFdi = hoveredTarget?.fdi ?? activeTarget?.fdi ?? null;

  return (
    <section className="enterprise-viewer flex-1 min-w-0 flex flex-col relative overflow-hidden print:hidden">
      {/* Top Viewer Controls Bar */}
      <div className="enterprise-viewer-toolbar min-h-12 h-12 shrink-0 border-b border-[#1c2834] bg-[#0d141b] px-3 sm:px-4 flex items-center justify-between gap-2 print:hidden">
        {/* Left: Brightness & Contrast quick slider */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <Sun className="h-4 w-4 text-[#5ecad0] shrink-0" />
            <span className="hidden 2xl:inline text-[11px] font-medium text-[#94a6b8]">
              Brightness
            </span>
            <div className="w-20 sm:w-24 xl:w-20 2xl:w-24">
              <Slider
                value={[brightness]}
                min={50}
                max={180}
                step={1}
                onValueChange={(v) => {
                  const next = Array.isArray(v) ? v[0] : v;
                  setBrightness(typeof next === 'number' ? next : 105);
                }}
                aria-label="Brightness"
              />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#8598ac] w-8 sm:w-9 shrink-0">
              {brightness}%
            </span>
          </div>

          <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-[#1c2834]">
            <Contrast className="h-4 w-4 text-[#5ecad0] shrink-0" />
            <span className="hidden 2xl:inline text-[11px] font-medium text-[#94a6b8]">
              Contrast
            </span>
            <div className="w-20 2xl:w-24">
              <Slider
                value={[contrast]}
                min={60}
                max={180}
                step={1}
                onValueChange={(v) => {
                  const next = Array.isArray(v) ? v[0] : v;
                  setContrast(typeof next === 'number' ? next : 108);
                }}
                aria-label="Contrast"
              />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#8598ac] w-8 sm:w-9 shrink-0">
              {contrast}%
            </span>
          </div>

          {(brightness !== 105 || contrast !== 108 || inverted) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] text-[#5ecad0] hover:text-[#e8eef4] inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#141e28] hover:bg-[#1a2734] border border-[#233240] hover:border-[#2d3f50] cursor-pointer shrink-0 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden 2xl:inline">Reset</span>
            </button>
          )}
        </div>

        {/* Right: Quick overlay toggles & upload */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMasks}
            aria-pressed={showMasks}
            aria-label={showMasks ? 'Hide segmentation masks' : 'Show segmentation masks'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap',
              showMasks
                ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0]'
                : 'bg-[#141e28] border-[#233240] text-[#94a6b8] hover:bg-[#1a2734] hover:border-[#2d3f50] hover:text-[#e8eef4]'
            )}
          >
            {showMasks ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden xl:inline">Masks</span>
          </button>

          <button
            type="button"
            onClick={onToggleFdi}
            aria-pressed={showFdi}
            aria-label={showFdi ? 'Hide FDI labels' : 'Show FDI labels'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap',
              showFdi
                ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0]'
                : 'bg-[#141e28] border-[#233240] text-[#94a6b8] hover:bg-[#1a2734] hover:border-[#2d3f50] hover:text-[#e8eef4]'
            )}
          >
            <Hash className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">FDI</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onQuickUploadClick}
            className="hidden 2xl:inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium bg-[#112a31] hover:bg-[#173a43] disabled:opacity-60 disabled:cursor-not-allowed border border-[#1f5c63] text-[#5ecad0] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload New Scan</span>
          </button>
        </div>
      </div>

      {/* Main Panoramic Radiograph Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={cn(
          'relative flex-1 min-h-[340px] sm:min-h-[400px] lg:min-h-0 flex items-center justify-center overflow-hidden select-none pb-20 sm:pb-0 bg-[radial-gradient(circle_at_center,#0d161d_0%,#070b0f_100%)]',
          activeTool === 'pan' || (zoom > 1 && activeTool === 'inspect')
            ? isDraggingPan
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : activeTool === 'measure' || activeTool === 'annotate'
            ? 'cursor-crosshair'
            : 'cursor-default'
        )}
      >
        {/* Subtle clinical grid backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, #16212c 1px, transparent 1px), linear-gradient(to bottom, #16212c 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        {/* Transformed OPG + SVG Overlay Container */}
        <div
          className="relative max-w-[94%] max-h-[88%] flex items-center justify-center transition-transform duration-100 ease-out"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <div
            className="relative rounded-md overflow-hidden border border-[#1c2834] shadow-[0_12px_48px_rgba(0,0,0,0.75)] bg-black"
            style={{
              aspectRatio: `${scan.imageWidth} / ${scan.imageHeight}`,
              width: 'min(860px, 86vw)',
              maxHeight: '68vh',
            }}
          >
            {/* Base Panoramic X-Ray */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={scan.imageUrl}
              alt={`${scan.patient.name} panoramic dental radiograph`}
              draggable={false}
              className="w-full h-full object-fill pointer-events-none select-none"
              style={{
                filter: `brightness(${brightness}%) contrast(${contrast}%) ${
                  inverted ? 'invert(1)' : ''
                }`,
              }}
            />

            {/* Synchronized SVG Mask & FDI Annotation Layer */}
            <svg
              ref={svgRef}
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
            >
              <defs>
                <filter id="glowTeal" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* 1. Tooth Segmentation Polygons */}
              {showMasks &&
                analysis.teeth.map((tooth) => {
                  const style = CONDITION_STYLES[tooth.condition];
                  const isHighlighted =
                    highlightId === tooth.id || highlightFdi === tooth.fdi;
                  const dimmed =
                    conditionFilter !== null && conditionFilter !== tooth.condition;
                  const points = tooth.polygon.map((p) => p.join(',')).join(' ');

                  const targetObj: DiagnosticTarget = {
                    kind: 'tooth',
                    id: tooth.id,
                    fdi: tooth.fdi,
                    label: `Tooth #${tooth.fdi} — ${tooth.label}`,
                    point: tooth.centroid,
                    condition: tooth.condition,
                    confidence: tooth.confidence,
                    detail: tooth.notes,
                  };

                  return (
                    <g
                      key={tooth.id}
                      role="button"
                      tabIndex={0}
                      aria-label={targetObj.label}
                      className="cursor-pointer transition-opacity duration-150 focus:outline-none"
                      style={{
                        opacity: dimmed ? 0.16 : isHighlighted ? 1 : overlayOpacity,
                      }}
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onFocus={() => onHoverTarget(targetObj)}
                      onBlur={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === tooth.id ? null : targetObj
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectTarget(
                            activeTarget?.id === tooth.id ? null : targetObj
                          );
                        }
                      }}
                    >
                      <polygon
                        points={points}
                        fill={style.fill}
                        stroke={isHighlighted ? '#ffffff' : style.stroke}
                        strokeWidth={isHighlighted ? 2.4 : 1.1}
                        filter={isHighlighted ? 'url(#glowTeal)' : undefined}
                      />
                    </g>
                  );
                })}

              {/* 2. Implant Segmentations */}
              {showMasks &&
                analysis.implants.map((imp) => {
                  const style = CONDITION_STYLES[imp.condition];
                  const isHighlighted =
                    highlightId === imp.id || highlightFdi === imp.fdi;
                  const dimmed =
                    conditionFilter !== null && conditionFilter !== imp.condition;
                  const points = imp.polygon.map((p) => p.join(',')).join(' ');
                  const strokeColor =
                    imp.severity === 'critical'
                      ? '#ef4444'
                      : imp.severity === 'warning'
                      ? '#f97316'
                      : style.stroke;

                  const targetObj: DiagnosticTarget = {
                    kind: 'implant',
                    id: imp.id,
                    fdi: imp.fdi,
                    label: imp.label,
                    point: imp.centroid,
                    condition: imp.condition,
                    confidence: imp.confidence,
                    detail: imp.statusLabel,
                    severity: imp.severity,
                  };

                  return (
                    <g
                      key={imp.id}
                      role="button"
                      tabIndex={0}
                      aria-label={targetObj.label}
                      className="cursor-pointer transition-opacity duration-150 focus:outline-none"
                      style={{
                        opacity: dimmed ? 0.16 : isHighlighted ? 1 : 0.92,
                      }}
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onFocus={() => onHoverTarget(targetObj)}
                      onBlur={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === imp.id ? null : targetObj
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectTarget(
                            activeTarget?.id === imp.id ? null : targetObj
                          );
                        }
                      }}
                    >
                      <polygon
                        points={points}
                        fill={
                          imp.severity === 'critical'
                            ? 'rgba(239, 68, 68, 0.34)'
                            : style.fill
                        }
                        stroke={isHighlighted ? '#ffffff' : strokeColor}
                        strokeWidth={isHighlighted ? 2.6 : 1.6}
                        strokeDasharray={imp.severity === 'normal' ? undefined : '4 2'}
                      />
                    </g>
                  );
                })}

              {/* 3. Supernumerary Findings */}
              {showMasks &&
                analysis.supernumerary.map((sup) => {
                  const isHighlighted = highlightId === sup.id;
                  const points = sup.polygon.map((p) => p.join(',')).join(' ');
                  const targetObj: DiagnosticTarget = {
                    kind: 'supernumerary',
                    id: sup.id,
                    label: `Supernumerary: ${sup.name}`,
                    point: sup.centroid,
                    confidence: sup.confidence,
                    detail: sup.notes,
                    severity: 'warning',
                  };
                  return (
                    <g
                      key={sup.id}
                      role="button"
                      tabIndex={0}
                      aria-label={targetObj.label}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onFocus={() => onHoverTarget(targetObj)}
                      onBlur={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === sup.id ? null : targetObj
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectTarget(
                            activeTarget?.id === sup.id ? null : targetObj
                          );
                        }
                      }}
                    >
                      <polygon
                        points={points}
                        fill="rgba(250, 204, 21, 0.35)"
                        stroke={isHighlighted ? '#ffffff' : '#fde047'}
                        strokeWidth={isHighlighted ? 2.5 : 1.5}
                      />
                    </g>
                  );
                })}

              {/* 4. Structural Anomaly Alert Boxes */}
              {showMasks &&
                analysis.structuralAnomalies.map((anom) => {
                  const [rx, ry, rw, rh] = anom.region;
                  const isHighlighted =
                    highlightId === anom.id || highlightFdi === anom.affectedFdi;
                  const color =
                    anom.severity === 'critical' ? '#ef4444' : '#f59e0b';
                  const targetObj: DiagnosticTarget = {
                    kind: 'anomaly',
                    id: anom.id,
                    fdi: String(anom.affectedFdi),
                    label: anom.label,
                    point: [rx + rw / 2, ry + rh / 2],
                    detail: anom.description,
                    severity: anom.severity === 'critical' ? 'critical' : 'warning',
                  };

                  return (
                    <g
                      key={anom.id}
                      role="button"
                      tabIndex={0}
                      aria-label={targetObj.label}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onFocus={() => onHoverTarget(targetObj)}
                      onBlur={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === anom.id ? null : targetObj
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectTarget(
                            activeTarget?.id === anom.id ? null : targetObj
                          );
                        }
                      }}
                    >
                      <rect
                        x={rx}
                        y={ry}
                        width={rw}
                        height={rh}
                        rx={5}
                        fill="transparent"
                        stroke={color}
                        strokeWidth={isHighlighted ? 2.4 : 1.3}
                        strokeDasharray="5 3"
                      />
                    </g>
                  );
                })}

              {/* 5. Missing Tooth Edentulous Reticle when focused/selected */}
              {analysis.missingTeeth.map((m) => {
                const isHighlighted =
                  highlightId === `missing-${m.fdi}` || highlightFdi === m.fdi;
                if (!isHighlighted) return null;
                return (
                  <g key={`missing-marker-${m.fdi}`}>
                    <circle
                      cx={m.regionCenter[0]}
                      cy={m.regionCenter[1]}
                      r={20}
                      fill="rgba(244, 63, 94, 0.16)"
                      stroke="#fb7185"
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                    />
                    <text
                      x={m.regionCenter[0]}
                      y={m.regionCenter[1] + 4}
                      textAnchor="middle"
                      fill="#fda4af"
                      fontSize="11"
                      fontWeight="700"
                    >
                      #{m.fdi}
                    </text>
                  </g>
                );
              })}

              {/* 6. FDI Tooth Numbering Badges */}
              {showFdi && (
                <g className="pointer-events-none select-none">
                  {analysis.teeth.map((tooth) => {
                    if (implantFdiSet.has(tooth.fdi)) return null;
                    const style = CONDITION_STYLES[tooth.condition];
                    const isHighlighted =
                      highlightId === tooth.id || highlightFdi === tooth.fdi;
                    const [bx, by] = tooth.badgePosition;
                    return (
                      <g key={`fdi-${tooth.id}`}>
                        <rect
                          x={bx - 11}
                          y={by - 7}
                          width={22}
                          height={14}
                          rx={3}
                          fill={isHighlighted ? '#0f172a' : 'rgba(9, 18, 24, 0.78)'}
                          stroke={isHighlighted ? '#ffffff' : style.stroke}
                          strokeWidth={isHighlighted ? 1.2 : 0.7}
                        />
                        <text
                          x={bx}
                          y={by + 3}
                          textAnchor="middle"
                          fill={isHighlighted ? '#ffffff' : style.stroke}
                          fontSize="9.5"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          {tooth.fdi}
                        </text>
                      </g>
                    );
                  })}

                  {analysis.implants.map((imp) => {
                    const isHighlighted =
                      highlightId === imp.id || highlightFdi === imp.fdi;
                    const [bx, by] = imp.badgePosition;
                    const strokeColor =
                      imp.severity === 'critical'
                        ? '#ef4444'
                        : imp.severity === 'warning'
                        ? '#f97316'
                        : '#22c55e';
                    return (
                      <g key={`fdi-imp-${imp.id}`}>
                        <rect
                          x={bx - 16}
                          y={by - 8}
                          width={32}
                          height={15}
                          rx={3}
                          fill="rgba(9, 18, 24, 0.9)"
                          stroke={isHighlighted ? '#ffffff' : strokeColor}
                          strokeWidth={isHighlighted ? 1.4 : 0.9}
                        />
                        <text
                          x={bx}
                          y={by + 3}
                          textAnchor="middle"
                          fill={strokeColor}
                          fontSize="9"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          I-{imp.fdi}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* 7. Active Focus Pulse Ring */}
              {activeTarget && (
                <circle
                  cx={activeTarget.point[0]}
                  cy={activeTarget.point[1]}
                  r={26}
                  fill="none"
                  stroke="#2dd4bf"
                  strokeWidth={2}
                  strokeDasharray="6 3"
                  className="pointer-events-none"
                />
              )}

              {/* 8. Measurement Lines */}
              {measurements.map((m) => {
                const mx = (m.start[0] + m.end[0]) / 2;
                const my = (m.start[1] + m.end[1]) / 2;
                return (
                  <g key={m.id} className="pointer-events-none">
                    <line
                      x1={m.start[0]}
                      y1={m.start[1]}
                      x2={m.end[0]}
                      y2={m.end[1]}
                      stroke="#2dd4bf"
                      strokeWidth={1.8}
                    />
                    <circle cx={m.start[0]} cy={m.start[1]} r={3.5} fill="#2dd4bf" />
                    <circle cx={m.end[0]} cy={m.end[1]} r={3.5} fill="#2dd4bf" />
                    <rect
                      x={mx - 22}
                      y={my - 10}
                      width={44}
                      height={16}
                      rx={4}
                      fill="#0b171e"
                      stroke="#2dd4bf"
                      strokeWidth={0.9}
                    />
                    <text
                      x={mx}
                      y={my + 2}
                      textAnchor="middle"
                      fill="#5eead4"
                      fontSize="9.5"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      {m.distanceMm}mm
                    </text>
                  </g>
                );
              })}

              {/* Pending active measurement preview */}
              {pendingMeasureStart && cursorPoint && (
                <g className="pointer-events-none">
                  <line
                    x1={pendingMeasureStart[0]}
                    y1={pendingMeasureStart[1]}
                    x2={cursorPoint[0]}
                    y2={cursorPoint[1]}
                    stroke="#5eead4"
                    strokeWidth={1.4}
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={pendingMeasureStart[0]}
                    cy={pendingMeasureStart[1]}
                    r={3.5}
                    fill="#5eead4"
                  />
                </g>
              )}

              {/* 9. Clinical Annotation Pins */}
              {annotations.map((pin, idx) => {
                const labelText = pin.note.slice(0, 26);
                const boxWidth = Math.min(180, pin.note.length * 6 + 16);
                const boxHeight = 18;
                const rawX = pin.position[0] + 10;
                const boxX =
                  rawX + boxWidth > 996
                    ? Math.max(4, pin.position[0] - 10 - boxWidth)
                    : rawX;
                const boxY = Math.max(
                  4,
                  Math.min(500 - boxHeight - 4, pin.position[1] - 9)
                );
                return (
                  <g key={pin.id} className="pointer-events-none">
                    <circle
                      cx={pin.position[0]}
                      cy={pin.position[1]}
                      r={6.5}
                      fill="#14b8a6"
                      stroke="#042f2e"
                      strokeWidth={1.5}
                    />
                    <text
                      x={pin.position[0]}
                      y={pin.position[1] + 3}
                      textAnchor="middle"
                      fill="#042f2e"
                      fontSize="8.5"
                      fontWeight="800"
                    >
                      {idx + 1}
                    </text>
                    <rect
                      x={boxX}
                      y={boxY}
                      width={boxWidth}
                      height={boxHeight}
                      rx={4}
                      fill="rgba(11, 23, 30, 0.9)"
                      stroke="#2dd4bf"
                      strokeWidth={0.8}
                    />
                    <text
                      x={boxX + 7}
                      y={boxY + 12}
                      fill="#e2f4f8"
                      fontSize="9.5"
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Floating Diagnostic Inspection HUD (Top-Left) */}
        {displayedTooltip && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-xs rounded-lg border border-[#233240] bg-[#0d141b]/92 backdrop-blur-md px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#e8eef4]">
                {displayedTooltip.label}
              </span>
              {displayedTooltip.confidence !== undefined && (
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#5ecad0] bg-[#112a31] border border-[#1f5c63] px-1.5 py-0.5 rounded">
                  {Math.round(displayedTooltip.confidence * 100)}% AI
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {displayedTooltip.condition && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium border',
                    CONDITION_STYLES[displayedTooltip.condition].badgeBg,
                    CONDITION_STYLES[displayedTooltip.condition].badgeText,
                    CONDITION_STYLES[displayedTooltip.condition].badgeBorder
                  )}
                >
                  {CONDITION_STYLES[displayedTooltip.condition].label}
                </span>
              )}
              {displayedTooltip.detail && (
                <span className="text-[11px] text-[#94a6b8]">
                  {displayedTooltip.detail}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Stacked Tool Mode Hint & Annotation Pin Popover (never overlap) */}
        {(activeTool === 'measure' || activeTool === 'annotate' || pendingPinPoint) && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 w-[calc(100%-1.5rem)] max-w-md px-1">
            {(activeTool === 'measure' || activeTool === 'annotate') && (
              <div className="rounded-full bg-[#0d141b]/92 backdrop-blur-md border border-[#1f5c63] px-3.5 py-1 text-[11px] font-medium text-[#5ecad0] shadow-[0_8px_24px_rgba(0,0,0,0.45)] text-center">
                {activeTool === 'measure'
                  ? pendingMeasureStart
                    ? 'Click end point on OPG to complete distance measurement'
                    : 'Ruler active: click start point on OPG'
                  : 'Annotate active: click anywhere on OPG to place a clinical note'}
              </div>
            )}

            {pendingPinPoint && (
              <div
                className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 w-full rounded-lg border border-[#233240] bg-[#0d141b]/95 backdrop-blur-md p-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  autoFocus
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') savePendingPin();
                    if (e.key === 'Escape') setPendingPinPoint(null);
                  }}
                  placeholder="Enter clinical callout note..."
                  aria-label="Clinical annotation note"
                  className="min-w-0 flex-1 w-full sm:w-56 rounded-md bg-[#141e28] border border-[#233240] px-2.5 py-1.5 text-xs text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0]"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={savePendingPin}
                    className="rounded-md bg-[#0d7a7f] hover:bg-[#119197] text-[#f0fafa] font-semibold text-xs px-2.5 py-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    Add Pin
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingPinPoint(null)}
                    className="rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] text-[#94a6b8] font-medium text-xs px-2 py-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Annotation & Measurement Toolbar (horizontal bottom dock below sm, right vertical on sm+) */}
        <div
          className="absolute bottom-14 left-1/2 -translate-x-1/2 flex flex-row items-center gap-0.5 rounded-lg border border-[#233240] bg-[#0d141b]/92 backdrop-blur-md p-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] print:hidden sm:bottom-auto sm:left-auto sm:translate-x-0 sm:right-3 sm:top-1/2 sm:-translate-y-1/2 sm:flex-col sm:gap-1 sm:p-1.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <ToolIconButton
            label="Inspect Teeth (Click/Hover)"
            active={activeTool === 'inspect'}
            onClick={() => setActiveTool('inspect')}
          >
            <MousePointer2 className="h-4 w-4" />
          </ToolIconButton>

          <ToolIconButton
            label="Pan Radiograph"
            active={activeTool === 'pan'}
            onClick={() => setActiveTool('pan')}
          >
            <Hand className="h-4 w-4" />
          </ToolIconButton>

          <ToolIconButton
            label="Ruler Measurement (mm)"
            active={activeTool === 'measure'}
            onClick={() => {
              setPendingMeasureStart(null);
              setActiveTool((t) => (t === 'measure' ? 'inspect' : 'measure'));
            }}
          >
            <Ruler className="h-4 w-4" />
          </ToolIconButton>

          <ToolIconButton
            label="Clinical Pin Annotation"
            active={activeTool === 'annotate'}
            onClick={() =>
              setActiveTool((t) => (t === 'annotate' ? 'inspect' : 'annotate'))
            }
          >
            <Pencil className="h-4 w-4" />
          </ToolIconButton>

          <div className="mx-0.5 w-px h-5 sm:mx-0 sm:my-0.5 sm:w-full sm:h-px bg-[#1c2834]" />

          <ToolIconButton
            label={showMasks ? 'Hide Segmentation Masks' : 'Show Segmentation Masks'}
            active={showMasks}
            onClick={onToggleMasks}
          >
            <Layers className="h-4 w-4" />
          </ToolIconButton>

          <ToolIconButton
            label={showFdi ? 'Hide FDI Numbers' : 'Show FDI Numbers'}
            active={showFdi}
            onClick={onToggleFdi}
          >
            <Hash className="h-4 w-4" />
          </ToolIconButton>

          <ToolIconButton
            label="Invert X-Ray Polarity"
            active={inverted}
            onClick={() => setInverted((v) => !v)}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </ToolIconButton>

          {(measurements.length > 0 || annotations.length > 0) && (
            <ToolIconButton
              label="Clear Measurements & Pins"
              onClick={() => {
                setMeasurements([]);
                setAnnotations([]);
                setPendingMeasureStart(null);
              }}
            >
              <Trash2 className="h-4 w-4 text-[#f58a99]" />
            </ToolIconButton>
          )}
        </div>

        {/* Bottom Floating Pan/Zoom Control Pill */}
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-lg border border-[#233240] bg-[#0d141b]/92 backdrop-blur-md px-2.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)] print:hidden"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowAdjustments((s) => !s)}
            className="p-1.5 rounded-md text-[#94a6b8] hover:text-[#5ecad0] hover:bg-[#1a2734] transition-colors cursor-pointer"
            title="Radiograph Windowing"
            aria-label="Radiograph windowing presets"
          >
            <Sun className="h-4 w-4" />
          </button>
          <div className="h-4 w-px bg-[#233240] mx-0.5" />
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Number(Math.max(0.75, z - 0.25).toFixed(2)))
            }
            className="p-1.5 rounded-md text-[#94a6b8] hover:text-[#5ecad0] hover:bg-[#1a2734] transition-colors cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="px-2 font-mono tabular-nums text-xs font-medium text-[#e8eef4] min-w-[50px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Number(Math.min(4, z + 0.25).toFixed(2)))
            }
            className="p-1.5 rounded-md text-[#94a6b8] hover:text-[#5ecad0] hover:bg-[#1a2734] transition-colors cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="p-1.5 rounded-md text-[#94a6b8] hover:text-[#5ecad0] hover:bg-[#1a2734] transition-colors cursor-pointer"
            title="Reset zoom and pan"
            aria-label="Reset zoom"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        {/* Optional quick windowing preset popover */}
        {showAdjustments && (
          <div
            className="absolute bottom-[6.25rem] sm:bottom-14 left-1/2 -translate-x-1/2 rounded-lg border border-[#233240] bg-[#0d141b]/95 backdrop-blur-md p-3 shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center gap-2 text-xs print:hidden z-20"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="text-[#7f92a6] font-medium">Presets:</span>
            <button
              type="button"
              aria-pressed={brightness === 105 && contrast === 108 && !inverted}
              onClick={() => {
                setBrightness(105);
                setContrast(108);
                setInverted(false);
              }}
              className={cn(
                'px-2 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap',
                brightness === 105 && contrast === 108 && !inverted
                  ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0] font-medium'
                  : 'bg-[#141e28] border-[#233240] hover:bg-[#1a2734] hover:text-[#e8eef4] text-[#94a6b8]'
              )}
            >
              Standard
            </button>
            <button
              type="button"
              aria-pressed={brightness === 96 && contrast === 145 && !inverted}
              onClick={() => {
                setBrightness(96);
                setContrast(145);
                setInverted(false);
              }}
              className={cn(
                'px-2 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap',
                brightness === 96 && contrast === 145 && !inverted
                  ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0] font-medium'
                  : 'bg-[#141e28] border-[#233240] hover:bg-[#1a2734] hover:text-[#e8eef4] text-[#94a6b8]'
              )}
            >
              Bone Detail
            </button>
            <button
              type="button"
              aria-pressed={brightness === 115 && contrast === 128 && inverted}
              onClick={() => {
                setBrightness(115);
                setContrast(128);
                setInverted(true);
              }}
              className={cn(
                'px-2 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap',
                brightness === 115 && contrast === 128 && inverted
                  ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0] font-medium'
                  : 'bg-[#141e28] border-[#233240] hover:bg-[#1a2734] hover:text-[#e8eef4] text-[#94a6b8]'
              )}
            >
              Endo Invert
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function ToolIconButton({
  children,
  label,
  active,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={active}
        className={cn(
          'h-7 w-7 sm:h-8 sm:w-8 rounded-md flex items-center justify-center transition-colors cursor-pointer shrink-0 border',
          active
            ? 'bg-[#112a31] text-[#5ecad0] border-[#1f5c63]'
            : 'border-transparent text-[#94a6b8] hover:text-[#e8eef4] hover:bg-[#1a2734]'
        )}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="left" className="text-xs">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
