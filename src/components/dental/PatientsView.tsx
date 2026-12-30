'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Search, ShieldAlert } from 'lucide-react';
import type { AnalyzedScanRecord } from '@/types/radiograph';
import { cn } from '@/lib/utils';

interface PatientsViewProps {
  records: AnalyzedScanRecord[];
  activeScanId: string;
  onOpenScanInDashboard: (scanId: string) => void;
}

export function PatientsView({
  records,
  activeScanId,
  onOpenScanInDashboard,
}: PatientsViewProps) {
  const [query, setQuery] = useState('');

  const filtered = records.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.scan.patient.name.toLowerCase().includes(q) ||
      r.scan.patient.id.toLowerCase().includes(q) ||
      r.scan.scanCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="enterprise-data-view flex-1 overflow-y-auto p-6 max-w-6xl w-full mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-[#e6f1f5]">
            Patient OPG Registry
          </h1>
          <p className="text-xs text-[#8aa4b3]">
            Select any patient radiograph to inspect AI segmentation and clinical findings.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#6d8a9a] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patient, ID, or scan..."
            className="w-full rounded-lg bg-[#13222b] border border-[#243d4c] pl-9 pr-3 py-2 text-xs text-[#e6f1f5] placeholder:text-[#6d8a9a] focus:outline-none focus:border-teal-400"
          />
        </div>
      </div>

      <div className="rounded-xl border border-[#213846] bg-[#13222b] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0f1c24] border-b border-[#213846] text-[#8aa4b3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Scan ID</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">DOB / Sex</th>
                <th className="py-3 px-4">Scan Date</th>
                <th className="py-3 px-4">Key Alerts</th>
                <th className="py-3 px-4">Risk</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1d3340]">
              {filtered.map((record) => {
                const { scan, analysis } = record;
                const isCurrent = scan.id === activeScanId;
                return (
                  <tr
                    key={scan.id}
                    className={cn(
                      'transition-colors hover:bg-[#172a35]',
                      isCurrent && 'bg-[#152934]'
                    )}
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-teal-300">
                      {scan.scanCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#e6f1f5]">
                        {scan.patient.name}
                      </div>
                      <div className="font-mono text-[11px] text-[#7a97a7]">
                        {scan.patient.id}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#b5ccd8]">
                      {scan.patient.dob} ({scan.patient.sex})
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#b5ccd8]">
                      {scan.scanDate}
                    </td>
                    <td className="py-3.5 px-4 text-[#b5ccd8]">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded bg-[#0e1920] border border-[#243d4c] px-1.5 py-0.5 text-[10px]">
                          {analysis.implants.length} Implants
                        </span>
                        <span className="rounded bg-[#0e1920] border border-[#243d4c] px-1.5 py-0.5 text-[10px]">
                          {analysis.impactedTeeth.length} Impacted
                        </span>
                        {analysis.structuralAnomalies.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 border border-rose-500/35 text-rose-300 px-1.5 py-0.5 text-[10px]">
                            <ShieldAlert className="h-3 w-3" />
                            {analysis.structuralAnomalies.length} Alerts
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold border',
                          analysis.overallRisk === 'High'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            : analysis.overallRisk === 'Moderate'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        )}
                      >
                        {analysis.overallRisk}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenScanInDashboard(scan.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/40 px-2.5 py-1.5 text-xs font-medium text-teal-200 cursor-pointer"
                      >
                        Open Viewer
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

