'use client';

import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Sparkles,
} from 'lucide-react';
import { CONDITION_LIST, CONDITION_STYLES } from '@/lib/clinical-theme';
import type { DiagnosticTarget } from '@/components/dental/OpgViewer';
import type {
  AnalysisResult,
  ToothConditionClass,
} from '@/types/radiograph';
import { cn } from '@/lib/utils';

interface FindingsSidebarProps {
  analysis: AnalysisResult;
  activeTarget: DiagnosticTarget | null;
  hoveredTarget: DiagnosticTarget | null;
  onFocusFinding: (target: DiagnosticTarget) => void;
  onHoverFinding: (target: DiagnosticTarget | null) => void;
  conditionFilter: ToothConditionClass | null;
  onToggleConditionFilter: (condition: ToothConditionClass) => void;
}

export function FindingsSidebar({
  analysis,
  activeTarget,
  hoveredTarget,
  onFocusFinding,
  onHoverFinding,
  conditionFilter,
  onToggleConditionFilter,
}: FindingsSidebarProps) {
  const highlightId = hoveredTarget?.id ?? activeTarget?.id ?? null;
  const highlightFdi = hoveredTarget?.fdi ?? activeTarget?.fdi ?? null;

  return (
    <aside className="enterprise-findings-panel w-full lg:w-[320px] xl:w-[345px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#1c2834] bg-[#0e151c] flex flex-col overflow-hidden print:hidden">
      <div className="min-h-12 px-4 py-2.5 border-b border-[#1c2834] bg-[#0d141b] flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.07em] text-[#e8eef4]">
          Diagnostic Findings
        </h2>
        <span className="font-mono tabular-nums text-[10px] text-[#5ecad0] bg-[#112a31] border border-[#1f5c63] rounded px-1.5 py-0.5">
          {analysis.inferenceTimeMs}ms
        </span>
      </div>

      <div className="p-3.5 flex-1 overflow-y-auto space-y-3">
        {/* Missing Teeth Card */}
        <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#e8eef4]">Missing Teeth</h3>
            <span className="text-[11px] font-mono tabular-nums text-[#7f92a6]">
              {analysis.missingTeeth.length} detected
            </span>
          </div>
          {analysis.missingTeeth.length === 0 ? (
            <p className="text-xs text-[#7f92a6]">No missing teeth detected</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {analysis.missingTeeth.map((item) => {
                const targetId = `missing-${item.fdi}`;
                const isActive =
                  highlightId === targetId || highlightFdi === item.fdi;
                const targetObj: DiagnosticTarget = {
                  kind: 'missing',
                  id: targetId,
                  fdi: item.fdi,
                  label: `Missing Tooth #${item.fdi} (${item.label})`,
                  point: item.regionCenter,
                  detail: item.notes,
                };
                return (
                  <button
                    key={item.fdi}
                    type="button"
                    onMouseEnter={() => onHoverFinding(targetObj)}
                    onMouseLeave={() => onHoverFinding(null)}
                    onClick={() => onFocusFinding(targetObj)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-mono tabular-nums font-semibold border transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#3d1720] border-[#f43f5e] text-[#ffd4da]'
                        : 'bg-[#2c1218] border-[#5c212e] text-[#f58a99] hover:bg-[#38161e]'
                    )}
                  >
                    <span className="h-2 w-2 rounded-full bg-[#f43f5e]" />
                    #{item.fdi}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Impacted Teeth Card */}
        <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#e8eef4]">Impacted Teeth</h3>
            <span className="text-[11px] font-mono tabular-nums text-[#7f92a6]">
              {analysis.impactedTeeth.length} detected
            </span>
          </div>
          {analysis.impactedTeeth.length === 0 ? (
            <p className="text-xs text-[#7f92a6]">No impacted teeth detected</p>
          ) : (
            <div className="space-y-1.5">
              {analysis.impactedTeeth.map((item) => {
                const toothId = `tooth-${item.fdi}`;
                const isActive =
                  highlightId === toothId || highlightFdi === item.fdi;
                const targetObj: DiagnosticTarget = {
                  kind: 'tooth',
                  id: toothId,
                  fdi: item.fdi,
                  label: `Impacted Tooth #${item.fdi}`,
                  point: item.centroid,
                  condition: 'impacted',
                  detail: `${item.classification} impaction`,
                  severity: item.severity,
                };
                return (
                  <button
                    key={item.fdi}
                    type="button"
                    onMouseEnter={() => onHoverFinding(targetObj)}
                    onMouseLeave={() => onHoverFinding(null)}
                    onClick={() => onFocusFinding(targetObj)}
                    className={cn(
                      'w-full flex items-center justify-between rounded-md px-2.5 py-1.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#362011] border-[#f97316] text-[#ffdcc2]'
                        : 'bg-[#141e28] border-[#233240] hover:border-[#5e3418] hover:bg-[#1a2734] text-[#c5d1dc]'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 min-w-7 items-center justify-center rounded bg-[#2b1a0f] px-1.5 font-mono tabular-nums text-[11px] font-bold text-[#f59f5c] border border-[#5e3418]">
                        #{item.fdi}
                      </span>
                      <span className="text-xs font-medium">
                        {item.classification}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-[10px] font-semibold uppercase tracking-[0.04em]',
                        item.severity === 'critical'
                          ? 'text-[#f58a99]'
                          : 'text-[#f59f5c]'
                      )}
                    >
                      {item.severity}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Supernumerary Findings Card */}
        <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#e8eef4]">Supernumerary</h3>
            <span className="text-[11px] font-mono tabular-nums text-[#7f92a6]">
              {analysis.supernumerary.length} detected
            </span>
          </div>
          {analysis.supernumerary.length === 0 ? (
            <p className="text-xs text-[#7f92a6]">None detected</p>
          ) : (
            <div className="space-y-1.5">
              {analysis.supernumerary.map((sup) => {
                const isActive = highlightId === sup.id;
                const targetObj: DiagnosticTarget = {
                  kind: 'supernumerary',
                  id: sup.id,
                  label: `Supernumerary: ${sup.name}`,
                  point: sup.centroid,
                  confidence: sup.confidence,
                  detail: sup.notes,
                };
                return (
                  <button
                    key={sup.id}
                    type="button"
                    onMouseEnter={() => onHoverFinding(targetObj)}
                    onMouseLeave={() => onHoverFinding(null)}
                    onClick={() => onFocusFinding(targetObj)}
                    className={cn(
                      'w-full rounded-md p-2.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#362b10] border-[#eab308] text-[#fde6a6]'
                        : 'bg-[#141e28] border-[#233240] hover:border-[#594418] hover:bg-[#1a2734]'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f0c35e]">
                        <Sparkles className="h-3.5 w-3.5" />
                        {sup.name}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-[#7f92a6]">
                        {Math.round(sup.confidence * 100)}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#94a6b8]">
                      {sup.regionLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Dental Implants + 4-Class Condition Badges & Alerts */}
        <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#e8eef4]">
              Dental Implants
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-[#7f92a6]">
              {analysis.implants.length} fixtures
            </span>
          </div>

          {analysis.implants.length === 0 ? (
            <p className="text-xs text-[#7f92a6]">No dental implants present</p>
          ) : (
            <div className="space-y-2">
              {analysis.implants.map((imp) => {
                const condStyle = CONDITION_STYLES[imp.condition];
                const isActive =
                  highlightId === imp.id || highlightFdi === imp.fdi;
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
                  <button
                    key={imp.id}
                    type="button"
                    onMouseEnter={() => onHoverFinding(targetObj)}
                    onMouseLeave={() => onHoverFinding(null)}
                    onClick={() => onFocusFinding(targetObj)}
                    className={cn(
                      'w-full rounded-md p-2.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#112a31] border-[#1f5c63]'
                        : 'bg-[#141e28] border-[#233240] hover:bg-[#1a2734] hover:border-[#2d3f50]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {imp.severity === 'critical' ? (
                          <AlertOctagon className="h-4 w-4 text-[#f58a99] shrink-0" />
                        ) : imp.severity === 'warning' ? (
                          <AlertTriangle className="h-4 w-4 text-[#f0c35e] shrink-0" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-[#5fd4a7] shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-[#e8eef4] truncate">
                          {imp.label}
                        </span>
                      </div>

                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold border',
                          imp.severity === 'critical'
                            ? 'bg-[#2c1218] text-[#f58a99] border-[#5c212e]'
                            : imp.severity === 'warning'
                            ? 'bg-[#2b1a0f] text-[#f59f5c] border-[#5e3418]'
                            : 'bg-[#0e2620] text-[#5fd4a7] border-[#1f5745]'
                        )}
                      >
                        {imp.statusLabel}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded px-1.5 py-0.5 border font-medium',
                          condStyle.badgeBg,
                          condStyle.badgeText,
                          condStyle.badgeBorder
                        )}
                      >
                        <CircleDot className="h-2.5 w-2.5" />
                        Class: {condStyle.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#7f92a6]">
                        Conf {Math.round(imp.confidence * 100)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Structural Anomaly Alerts (Crestal / Periapical / Peri-implantitis) */}
        {analysis.structuralAnomalies.length > 0 && (
          <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-[#e8eef4]">
                Structural Anomaly Alerts
              </h3>
              <span className="text-[11px] font-mono tabular-nums font-semibold text-[#f58a99]">
                {analysis.structuralAnomalies.length} alerts
              </span>
            </div>
            <div className="space-y-1.5">
              {analysis.structuralAnomalies.map((anom) => {
                const isActive =
                  highlightId === anom.id || highlightFdi === anom.affectedFdi;
                const [rx, ry, rw, rh] = anom.region;
                const targetObj: DiagnosticTarget = {
                  kind: 'anomaly',
                  id: anom.id,
                  fdi: String(anom.affectedFdi),
                  label: `${anom.label} (#${anom.affectedFdi})`,
                  point: [rx + rw / 2, ry + rh / 2],
                  detail: anom.description,
                  severity: anom.severity === 'critical' ? 'critical' : 'warning',
                };
                return (
                  <button
                    key={anom.id}
                    type="button"
                    onMouseEnter={() => onHoverFinding(targetObj)}
                    onMouseLeave={() => onHoverFinding(null)}
                    onClick={() => onFocusFinding(targetObj)}
                    className={cn(
                      'w-full rounded-md p-2.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#2c1218] border-[#f43f5e]'
                        : 'bg-[#141e28] border-[#233240] hover:border-[#5c212e] hover:bg-[#1a2734]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          anom.severity === 'critical'
                            ? 'text-[#f58a99]'
                            : 'text-[#f0c35e]'
                        )}
                      >
                        {anom.label}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-[#7f92a6]">
                        Site #{anom.affectedFdi}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#94a6b8] leading-snug">
                      {anom.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 4-Class Condition Legend / Filter Badges */}
        <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#e8eef4]">
              Condition Legend
            </h3>
            {conditionFilter && (
              <button
                type="button"
                onClick={() => onToggleConditionFilter(conditionFilter)}
                className="text-[10px] font-medium text-[#5ecad0] hover:underline cursor-pointer"
              >
                Clear filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CONDITION_LIST.map((cond) => {
              const isSelected = conditionFilter === cond.key;
              const count = analysis.conditionCounts[cond.key] ?? 0;
              return (
                <button
                  key={cond.key}
                  type="button"
                  onClick={() => onToggleConditionFilter(cond.key)}
                  className={cn(
                    'flex items-center justify-between rounded-md px-2.5 py-2 border text-left transition-all cursor-pointer',
                    isSelected
                      ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0]'
                      : 'bg-[#141e28] border-[#233240] hover:bg-[#1a2734] hover:border-[#2d3f50] text-[#c5d1dc]'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cond.dotColor }}
                    />
                    <span className="text-[11px] font-medium truncate">
                      {cond.label}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[10px] text-[#7f92a6] ml-1">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
}

