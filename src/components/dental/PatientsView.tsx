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
    <div className="enterprise-data-view flex-1 overflow-y-auto p-5 sm:p-6 max-w-6xl w-full mx-auto space-y-5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-[#e8eef4] tracking-[-0.015em]">
            Patient OPG Registry
          </h1>
          <p className="text-xs text-[#94a6b8] mt-0.5">
            Select any patient radiograph to inspect AI segmentation and clinical findings.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#7f92a6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patient, ID, or scan..."
            aria-label="Search patients"
            className="w-full rounded-md bg-[#141e28] border border-[#233240] pl-9 pr-3 py-2 text-xs text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0] transition-colors"
          />
        </div>
      </div>

      <div className="rounded-lg border border-[#1c2834] bg-[#101820] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0d141b] border-b border-[#1c2834] text-[#7f92a6] uppercase tracking-[0.08em] text-[10px] font-semibold">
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
            <tbody className="divide-y divide-[#1c2834]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-xs text-[#7f92a6]"
                  >
                    No patients matched &ldquo;{query.trim()}&rdquo;.
                  </td>
                </tr>
              ) : (
                filtered.map((record) => {
                  const { scan, analysis } = record;
                  const isCurrent = scan.id === activeScanId;
                  return (
                    <tr
                      key={scan.id}
                      className={cn(
                        'transition-colors hover:bg-[#1a2734]',
                        isCurrent && 'bg-[#112a31]/55'
                      )}
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold tabular-nums text-[#5ecad0]">
                        {scan.scanCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#e8eef4]">
                          {scan.patient.name}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-[#7f92a6]">
                          {scan.patient.id}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#c5d1dc]">
                        {scan.patient.dob} ({scan.patient.sex})
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#c5d1dc]">
                        {scan.scanDate}
                      </td>
                      <td className="py-3.5 px-4 text-[#c5d1dc]">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="rounded border border-[#233240] bg-[#141e28] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[#c5d1dc]">
                            {analysis.implants.length}{' '}
                            {analysis.implants.length === 1 ? 'Implant' : 'Implants'}
                          </span>
                          <span className="rounded border border-[#233240] bg-[#141e28] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[#c5d1dc]">
                            {analysis.impactedTeeth.length} Impacted
                          </span>
                          {analysis.structuralAnomalies.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#5c212e] bg-[#2c1218] text-[#f58a99] px-1.5 py-0.5 text-[10px] font-medium tabular-nums">
                              <ShieldAlert className="h-3 w-3 shrink-0" />
                              {analysis.structuralAnomalies.length}{' '}
                              {analysis.structuralAnomalies.length === 1
                                ? 'Alert'
                                : 'Alerts'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            'inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold border whitespace-nowrap',
                            analysis.overallRisk === 'High'
                              ? 'bg-[#2c1218] text-[#f58a99] border-[#5c212e]'
                              : analysis.overallRisk === 'Moderate'
                              ? 'bg-[#29210d] text-[#f0c35e] border-[#594418]'
                              : 'bg-[#0e2620] text-[#5fd4a7] border-[#1f5745]'
                          )}
                        >
                          {analysis.overallRisk}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenScanInDashboard(scan.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#112a31] hover:bg-[#163841] border border-[#1f5c63] hover:border-[#2a7982] px-2.5 py-1.5 text-xs font-medium text-[#5ecad0] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Open Viewer
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

