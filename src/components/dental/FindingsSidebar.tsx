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
    <aside className="w-full lg:w-[320px] xl:w-[345px] shrink-0 bg-[#111e26] border-t lg:border-t-0 lg:border-l border-[#213846] flex flex-col overflow-hidden print:hidden">
      <div className="px-4 py-3 border-b border-[#1d3340] flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#d5e6ef]">
          Diagnostic Findings
        </h2>
        <span className="font-mono text-[10px] text-teal-300 bg-teal-500/10 border border-teal-500/30 rounded px-1.5 py-0.5">
          {analysis.inferenceTimeMs}ms
        </span>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-3.5">
        {/* Missing Teeth Card */}
        <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#d9eaf2]">Missing Teeth</h3>
            <span className="text-[11px] font-mono text-[#7a97a7]">
              {analysis.missingTeeth.length} detected
            </span>
          </div>
          {analysis.missingTeeth.length === 0 ? (
            <p className="text-xs text-[#6e8b9b]">No missing teeth detected</p>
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
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-mono font-semibold border transition-all cursor-pointer',
                      isActive
                        ? 'bg-rose-500/30 border-rose-300 text-white shadow-[0_0_10px_rgba(244,63,94,0.35)]'
                        : 'bg-rose-500/12 border-rose-500/35 text-rose-300 hover:bg-rose-500/20'
                    )}
                  >
                    <span className="h-2 w-2 rounded-full bg-rose-400" />
                    #{item.fdi}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Impacted Teeth Card */}
        <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#d9eaf2]">Impacted Teeth</h3>
            <span className="text-[11px] font-mono text-[#7a97a7]">
              {analysis.impactedTeeth.length} detected
            </span>
          </div>
          {analysis.impactedTeeth.length === 0 ? (
            <p className="text-xs text-[#6e8b9b]">No impacted teeth detected</p>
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
                      'w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-orange-500/25 border-orange-300 text-white'
                        : 'bg-[#0e1920] border-[#213846] hover:border-orange-400/50 text-[#d5e6ef]'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 min-w-7 items-center justify-center rounded bg-orange-500/20 px-1.5 font-mono text-[11px] font-bold text-orange-300 border border-orange-500/40">
                        #{item.fdi}
                      </span>
                      <span className="text-xs font-medium">
                        {item.classification}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-[10px] font-semibold uppercase',
                        item.severity === 'critical'
                          ? 'text-rose-400'
                          : 'text-orange-300'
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
        <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#d9eaf2]">Supernumerary</h3>
            <span className="text-[11px] font-mono text-[#7a97a7]">
              {analysis.supernumerary.length} detected
            </span>
          </div>
          {analysis.supernumerary.length === 0 ? (
            <p className="text-xs text-[#6e8b9b]">None detected</p>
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
                      'w-full rounded-lg p-2.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-amber-500/20 border-amber-300 text-white'
                        : 'bg-[#0e1920] border-[#213846] hover:border-amber-400/50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        {sup.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#8aa4b3]">
                        {Math.round(sup.confidence * 100)}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#8aa4b3]">
                      {sup.regionLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Dental Implants + 4-Class Condition Badges & Alerts */}
        <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#d9eaf2]">
              Dental Implants
            </h3>
            <span className="text-[11px] font-mono text-[#7a97a7]">
              {analysis.implants.length} fixtures
            </span>
          </div>

          {analysis.implants.length === 0 ? (
            <p className="text-xs text-[#6e8b9b]">No dental implants present</p>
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
                      'w-full rounded-lg p-2.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#1a3340] border-teal-300 shadow-[0_0_12px_rgba(45,212,191,0.22)]'
                        : 'bg-[#0e1920] border-[#213846] hover:border-[#35596e]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {imp.severity === 'critical' ? (
                          <AlertOctagon className="h-4 w-4 text-rose-400 shrink-0" />
                        ) : imp.severity === 'warning' ? (
                          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-[#e6f1f5] truncate">
                          {imp.label}
                        </span>
                      </div>

                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold border',
                          imp.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/45'
                            : imp.severity === 'warning'
                            ? 'bg-orange-500/20 text-orange-300 border-orange-500/45'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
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
                      <span className="font-mono text-[#7a97a7]">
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
          <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-[#d9eaf2]">
                Structural Anomaly Alerts
              </h3>
              <span className="text-[11px] font-mono text-rose-300">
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
                      'w-full rounded-lg p-2.5 text-left border transition-all cursor-pointer',
                      isActive
                        ? 'bg-rose-500/15 border-rose-300'
                        : 'bg-[#0e1920] border-[#213846] hover:border-rose-400/50'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          anom.severity === 'critical'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                        )}
                      >
                        {anom.label}
                      </span>
                      <span className="font-mono text-[10px] text-[#9ab3c2]">
                        Site #{anom.affectedFdi}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#8aa4b3] leading-snug">
                      {anom.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 4-Class Condition Legend / Filter Badges */}
        <section className="rounded-xl border border-[#213846] bg-[#13222b] p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#d9eaf2]">
              Condition Legend
            </h3>
            {conditionFilter && (
              <button
                type="button"
                onClick={() => onToggleConditionFilter(conditionFilter)}
                className="text-[10px] text-teal-300 hover:underline cursor-pointer"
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
                    'flex items-center justify-between rounded-lg px-2.5 py-2 border text-left transition-all cursor-pointer',
                    isSelected
                      ? 'bg-[#1a3441] border-teal-400 text-white'
                      : 'bg-[#0e1920] border-[#213846] hover:border-[#34576b] text-[#c7dde8]'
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
                  <span className="font-mono text-[10px] text-[#8aa4b3] ml-1">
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

