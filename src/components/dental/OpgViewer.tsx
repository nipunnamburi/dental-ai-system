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
    if (!focusRequest || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const targetZoom = Math.max(zoom, 1.55);
    const [nx, ny] = focusRequest.target.point;
    // Offset pan relative to center (500, 250) in normalized space
    const dxNorm = (500 - nx) / 1000;
    const dyNorm = (250 - ny) / 500;
    const approxImgWidth = rect.width * 0.92;
    const approxImgHeight = approxImgWidth * (scan.imageHeight / scan.imageWidth);

    const frameId = requestAnimationFrame(() => {
      setZoom(targetZoom);
      setPan({
        x: dxNorm * approxImgWidth * targetZoom,
        y: dyNorm * approxImgHeight * targetZoom,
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

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setZoom((prev) => Number(Math.min(4, Math.max(0.75, prev + delta)).toFixed(2)));
  };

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
    <section className="enterprise-viewer flex-1 min-w-0 flex flex-col relative overflow-hidden">
      {/* Top Viewer Controls Bar */}
      <div className="enterprise-viewer-toolbar h-12 shrink-0 border-b px-3 sm:px-4 flex items-center justify-between gap-3 print:hidden">
        {/* Left: Brightness & Contrast quick slider */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-teal-300 shrink-0" />
            <span className="hidden xl:inline text-[11px] font-medium text-[#8aa4b3]">
              Brightness
            </span>
            <div className="w-24 sm:w-28">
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
            <span className="text-[11px] font-mono text-[#7a97a7] w-9">
              {brightness}%
            </span>
          </div>

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-[#213846]">
            <Contrast className="h-4 w-4 text-teal-300 shrink-0" />
            <span className="hidden xl:inline text-[11px] font-medium text-[#8aa4b3]">
              Contrast
            </span>
            <div className="w-24">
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
            <span className="text-[11px] font-mono text-[#7a97a7] w-9">
              {contrast}%
            </span>
          </div>

          {(brightness !== 105 || contrast !== 108 || inverted) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] text-teal-300 hover:text-teal-200 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#162934] border border-[#244152] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>

        {/* Right: Quick overlay toggles & upload */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMasks}
            aria-label={showMasks ? 'Hide segmentation masks' : 'Show segmentation masks'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer',
              showMasks
                ? 'bg-teal-500/15 border-teal-400/50 text-teal-200'
                : 'bg-[#13222b] border-[#243d4c] text-[#8aa4b3] hover:text-[#d5e6ef]'
            )}
          >
            {showMasks ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden xl:inline">Masks</span>
          </button>

          <button
            type="button"
            onClick={onToggleFdi}
            aria-label={showFdi ? 'Hide FDI labels' : 'Show FDI labels'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer',
              showFdi
                ? 'bg-teal-500/15 border-teal-400/50 text-teal-200'
                : 'bg-[#13222b] border-[#243d4c] text-[#8aa4b3] hover:text-[#d5e6ef]'
            )}
          >
            <Hash className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">FDI</span>
          </button>

          <button
            type="button"
            onClick={onQuickUploadClick}
            className="hidden 2xl:inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium bg-[#18313d] hover:bg-[#1e3d4c] border border-teal-500/40 text-teal-200 transition-colors cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload New Scan</span>
          </button>
        </div>
      </div>

      {/* Main Panoramic Radiograph Viewport */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={cn(
          'relative flex-1 flex items-center justify-center overflow-hidden select-none bg-[radial-gradient(circle_at_center,#101d25_0%,#070d11_100%)]',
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
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #1b313e 1px, transparent 1px), linear-gradient(to bottom, #1b313e 1px, transparent 1px)',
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
            className="relative rounded-md overflow-hidden border border-[#243c4a] shadow-[0_12px_48px_rgba(0,0,0,0.75)] bg-black"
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
                      className="cursor-pointer transition-opacity duration-150"
                      style={{
                        opacity: dimmed ? 0.16 : isHighlighted ? 1 : overlayOpacity,
                      }}
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === tooth.id ? null : targetObj
                        );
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
                      className="cursor-pointer transition-opacity duration-150"
                      style={{
                        opacity: dimmed ? 0.16 : isHighlighted ? 1 : 0.92,
                      }}
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === imp.id ? null : targetObj
                        );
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
                      className="cursor-pointer"
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === sup.id ? null : targetObj
                        );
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
                      className="cursor-pointer"
                      onMouseEnter={() => onHoverTarget(targetObj)}
                      onMouseLeave={() => onHoverTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTarget(
                          activeTarget?.id === anom.id ? null : targetObj
                        );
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
              {annotations.map((pin, idx) => (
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
                    x={pin.position[0] + 10}
                    y={pin.position[1] - 9}
                    width={Math.min(180, pin.note.length * 6 + 16)}
                    height={18}
                    rx={4}
                    fill="rgba(11, 23, 30, 0.9)"
                    stroke="#2dd4bf"
                    strokeWidth={0.8}
                  />
                  <text
                    x={pin.position[0] + 17}
                    y={pin.position[1] + 3}
                    fill="#e2f4f8"
                    fontSize="9.5"
                  >
                    {pin.note.slice(0, 26)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Floating Diagnostic Inspection HUD (Top-Left) */}
        {displayedTooltip && (
          <div className="pointer-events-none absolute top-3 left-3 max-w-xs rounded-xl border border-[#2a4a5c] bg-[#0e1c24]/92 backdrop-blur-md px-3.5 py-2.5 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#e6f1f5]">
                {displayedTooltip.label}
              </span>
              {displayedTooltip.confidence !== undefined && (
                <span className="font-mono text-[10px] text-teal-300 bg-teal-500/15 px-1.5 py-0.5 rounded">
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
                <span className="text-[11px] text-[#9ab3c2]">
                  {displayedTooltip.detail}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Tool Mode Hint (Top-Center when Measure or Annotate active) */}
        {(activeTool === 'measure' || activeTool === 'annotate') && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#11232d]/95 border border-teal-500/40 px-3.5 py-1 text-[11px] text-teal-200 shadow-lg">
            {activeTool === 'measure'
              ? pendingMeasureStart
                ? 'Click end point on OPG to complete distance measurement'
                : 'Ruler active: click start point on OPG'
              : 'Annotate active: click anywhere on OPG to place a clinical note'}
          </div>
        )}

        {/* Inline Note Input Dialog when dropping an annotation pin */}
        {pendingPinPoint && (
          <div
            className="absolute top-14 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-xl border border-teal-400/60 bg-[#102029] p-2.5 shadow-2xl"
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
              className="w-56 rounded-md bg-[#0a141a] border border-[#244050] px-2.5 py-1.5 text-xs text-[#e6f1f5] placeholder:text-[#668292] focus:outline-none focus:border-teal-400"
            />
            <button
              type="button"
              onClick={savePendingPin}
              className="rounded-md bg-teal-500 hover:bg-teal-400 text-[#051a18] font-semibold text-xs px-2.5 py-1.5 cursor-pointer"
            >
              Add Pin
            </button>
          </div>
        )}

        {/* Right Vertical Annotation & Measurement Toolbar */}
        <div
          className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-1 rounded-xl border border-[#243d4c] bg-[#101e26]/92 backdrop-blur p-1.5 shadow-xl print:hidden"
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

          <div className="my-0.5 h-px bg-[#213846]" />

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
              <Trash2 className="h-4 w-4 text-rose-400" />
            </ToolIconButton>
          )}
        </div>

        {/* Bottom Floating Pan/Zoom Control Pill */}
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-xl border border-[#243d4c] bg-[#101e26]/92 backdrop-blur px-2.5 py-1.5 shadow-xl print:hidden"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowAdjustments((s) => !s)}
            className="p-1.5 rounded-md text-[#8aa4b3] hover:text-teal-300 hover:bg-[#192e3a] transition-colors cursor-pointer"
            title="Radiograph Windowing"
          >
            <Sun className="h-4 w-4" />
          </button>
          <div className="h-4 w-px bg-[#243d4c] mx-0.5" />
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Number(Math.max(0.75, z - 0.25).toFixed(2)))
            }
            className="p-1.5 rounded-md text-[#b8cdd9] hover:text-teal-300 hover:bg-[#192e3a] transition-colors cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="px-2 font-mono text-xs text-[#d5e6ef] min-w-[50px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Number(Math.min(4, z + 0.25).toFixed(2)))
            }
            className="p-1.5 rounded-md text-[#b8cdd9] hover:text-teal-300 hover:bg-[#192e3a] transition-colors cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="p-1.5 rounded-md text-[#8aa4b3] hover:text-teal-300 hover:bg-[#192e3a] transition-colors cursor-pointer"
            title="Reset zoom and pan"
            aria-label="Reset zoom"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        {/* Optional quick windowing preset popover */}
        {showAdjustments && (
          <div
            className="absolute bottom-14 left-1/2 -translate-x-1/2 rounded-xl border border-[#284556] bg-[#102029]/95 p-3 shadow-2xl flex items-center gap-2 text-xs print:hidden"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="text-[#8aa4b3] font-medium">Presets:</span>
            <button
              type="button"
              onClick={() => {
                setBrightness(105);
                setContrast(108);
                setInverted(false);
              }}
              className="px-2 py-1 rounded bg-[#18303c] hover:bg-[#1e3d4c] text-[#d5e6ef] cursor-pointer"
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => {
                setBrightness(96);
                setContrast(145);
                setInverted(false);
              }}
              className="px-2 py-1 rounded bg-[#18303c] hover:bg-[#1e3d4c] text-[#d5e6ef] cursor-pointer"
            >
              Bone Detail
            </button>
            <button
              type="button"
              onClick={() => {
                setBrightness(115);
                setContrast(128);
                setInverted(true);
              }}
              className="px-2 py-1 rounded bg-[#18303c] hover:bg-[#1e3d4c] text-[#d5e6ef] cursor-pointer"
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
        className={cn(
          'h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer',
          active
            ? 'bg-teal-500/20 text-teal-300 border border-teal-400/50'
            : 'text-[#8aa4b3] hover:text-[#e6f1f5] hover:bg-[#192d38]'
        )}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="left" className="text-xs bg-[#0d181e] border-[#264252] text-[#e6f1f5]">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
