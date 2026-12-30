'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Info,
  Search,
  Wrench,
} from 'lucide-react';
import type { BackendHealthResponse } from '@/lib/api-client';
import { cn } from '@/lib/utils';

type SolutionStatus = 'implemented' | 'partial' | 'in_development';

interface SolutionRow {
  id: string;
  solution: string;
  description: string;
  area: string;
  status: SolutionStatus;
  notes: string;
}

interface AboutViewProps {
  backendState?: 'checking' | 'online' | 'offline';
  backendHealth?: BackendHealthResponse | null;
}

const STATUS_META: Record<
  SolutionStatus,
  {
    label: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  implemented: {
    label: 'Implemented',
    badgeClass: 'bg-[#0e2620] text-[#5fd4a7] border-[#1f5745]',
    icon: CheckCircle2,
  },
  partial: {
    label: 'Partial',
    badgeClass: 'bg-[#29210d] text-[#f0c35e] border-[#594418]',
    icon: Clock3,
  },
  in_development: {
    label: 'Under Development',
    badgeClass: 'bg-[#102136] text-[#7bb5f7] border-[#214269]',
    icon: Wrench,
  },
};

const SOLUTIONS: SolutionRow[] = [
  // Implemented
  {
    id: 'light-enterprise-ui',
    solution: 'Clinical Dark PACS Workstation',
    description:
      'Dark clinical PACS design system (IBM Plex Sans / IBM Plex Mono), top navigation, telemetry context header with risk badge, and responsive layouts across all tabs.',
    area: 'UI & Workspace',
    status: 'implemented',
    notes: 'Live across Dashboard, Patients, Reports, Settings, and About.',
  },
  {
    id: 'opg-viewer',
    solution: 'Interactive OPG Radiograph Viewer',
    description:
      'Zoom, pan, reset, brightness/contrast windowing, invert mode, polygon segmentation masks, FDI badges, and hover/click focus highlighting.',
    area: 'Imaging & Viewer',
    status: 'implemented',
    notes: 'Supports 4-class condition filtering synced with the findings sidebar.',
  },
  {
    id: 'findings-sidebar',
    solution: 'Structured Diagnostic Findings Panel',
    description:
      'Categorized cards for missing teeth, impacted teeth (angulation/classification), supernumerary findings, implants, and structural anomaly alerts.',
    area: 'Clinical Findings',
    status: 'implemented',
    notes: 'Condition legend counts dynamically reflect the active confidence threshold.',
  },
  {
    id: 'fdi-validation',
    solution: 'Permanent-Tooth FDI Validation',
    description:
      'Strict ISO 3950 / FDI parser accepting permanent teeth 11–48 and rejecting malformed or out-of-range values from backend responses.',
    area: 'Clinical Findings',
    status: 'implemented',
    notes: 'Verified by unit tests in src/lib/fdi-number.test.mjs.',
  },
  {
    id: 'patient-registry',
    solution: 'Patient OPG Registry & Case Switcher',
    description:
      'Searchable registry table (name, ID, scan code, DOB/sex, alert summary, risk level) and sidebar switcher to open any scan in the viewer.',
    area: 'UI & Workspace',
    status: 'implemented',
    notes: 'Includes empty-state search feedback and current-case highlighting.',
  },
  {
    id: 'client-reports',
    solution: 'Client-Side Report Exports & Print View',
    description:
      'Printable clinical report modal (@media print) with Markdown (.md) and structured JSON downloads from both the modal and Reports tab.',
    area: 'Reporting',
    status: 'implemented',
    notes: 'Works offline without requiring the backend PDF service.',
  },
  {
    id: 'live-upload-guardrails',
    solution: 'Strict Live-Backend Upload Guardrails',
    description:
      'Uploaded .jpg/.jpeg/.png radiographs require the live backend; synthetic overlays are never used as a fallback on upload failure.',
    area: 'AI & Backend',
    status: 'implemented',
    notes: 'Revokes created object URLs on upload error and component unmount.',
  },
  {
    id: 'viewer-settings',
    solution: 'Viewer Preferences & Display Controls',
    description:
      'Controls for overlay opacity, confidence threshold, default mask/FDI visibility, and clinic/clinician display headers.',
    area: 'UI & Workspace',
    status: 'implemented',
    notes: 'Threshold and opacity apply to the live workspace view; only clinicName applies to exported reports.',
  },
  {
    id: 'api-mapping',
    solution: 'API Response Mapping & DOB/Sex Parsing',
    description:
      'Bidirectional adapters between backend schemas and UI state, including age calculation from DD/MM/YYYY or ISO YYYY-MM-DD DOB and optional sex mapping.',
    area: 'AI & Backend',
    status: 'implemented',
    notes: 'Covered by unit tests in src/lib/api-client.test.mjs.',
  },
  {
    id: 'ci-tooling',
    solution: 'Unit Test Script, Docs & CI Workflow',
    description:
      'npm test via Node native type-stripping, .env.example, project README with API contract, clean ESLint ignores, and GitHub Actions CI.',
    area: 'Quality & DevOps',
    status: 'implemented',
    notes: 'CI runs type-check, lint, tests, and production build on pushes to main.',
  },

  // Partial
  {
    id: 'live-onnx-backend',
    solution: 'Live FastAPI / ONNX Inference Integration',
    description:
      'Frontend client (GET /health, POST /api/analyze) and real-time status indicator are wired for Stage A/B/C inference models.',
    area: 'AI & Backend',
    status: 'partial',
    notes:
      'External FastAPI/ONNX backend is not bundled in this repo; end-to-end validation with live weights is pending.',
  },
  {
    id: 'server-pdf-export',
    solution: 'Server-Side PDF Report Generation',
    description:
      'Client sends POST /api/report requests and handles PDF binary downloads and inline error reporting.',
    area: 'Reporting',
    status: 'partial',
    notes:
      'Requires the external ReportLab backend endpoint to be running and configured via NEXT_PUBLIC_API_BASE_URL.',
  },
  {
    id: 'measure-annotate',
    solution: 'Measurement & Annotation Pin Tools',
    description:
      'Interactive distance measurement lines and callout annotation pins can be placed directly on the panoramic image.',
    area: 'Imaging & Viewer',
    status: 'partial',
    notes:
      'Pixel-to-mm scale is not DICOM-calibrated yet, and measurements/annotations clear on reload or scan switch.',
  },
  {
    id: 'upload-metadata',
    solution: 'Patient Metadata Entry on Upload',
    description:
      'Collapsible optional form in the upload sidebar captures patient name, ID, DOB, and clinical indication for POST /api/analyze.',
    area: 'UI & Workspace',
    status: 'partial',
    notes:
      'Input format validation is minimal and patient sex input is not exposed in the upload form yet.',
  },
  {
    id: 'automated-testing',
    solution: 'Automated Test Coverage',
    description:
      'Unit tests cover FDI validation and API client mapping/round-trip conversion via node --test.',
    area: 'Quality & DevOps',
    status: 'partial',
    notes:
      'Markdown report helper extraction, React component tests, and automated browser E2E tests are not yet added.',
  },
  {
    id: 'demo-cases',
    solution: 'Seeded Panoramic Demo Cases',
    description:
      'Three sample OPG cases (opg-case-1.jpg through opg-case-3.jpg) allow immediate exploration of the viewer and reporting workflow.',
    area: 'Clinical Findings',
    status: 'partial',
    notes:
      'Annotations on seeded cases are static pre-authored demo data, not live model predictions.',
  },

  // Under Development
  {
    id: 'persistence-db',
    solution: 'Persistent Storage & Database',
    description:
      'Durable storage for uploaded radiographs, inference outputs, clinician settings, measurements, and annotation pins.',
    area: 'Data & Security',
    status: 'in_development',
    notes: 'Currently held in browser memory only; state resets on full page reload.',
  },
  {
    id: 'auth-audit',
    solution: 'Authentication, Roles & Audit Trail',
    description:
      'Clinician sign-in, role-based access control, protected sessions, and clinical access/export audit logs.',
    area: 'Data & Security',
    status: 'in_development',
    notes: 'Clinician name is currently an editable display label in Settings.',
  },
  {
    id: 'dicom-support',
    solution: 'DICOM Ingestion & Physical Calibration',
    description:
      'Native DICOM parsing, embedded patient metadata extraction, Hounsfield/windowing presets, and calibrated mm/pixel measurements.',
    area: 'Imaging & Viewer',
    status: 'in_development',
    notes: 'Only raster .jpg, .jpeg, and .png uploads are supported today.',
  },
  {
    id: 'longitudinal-compare',
    solution: 'Longitudinal Scan Comparison',
    description:
      'Side-by-side comparison of prior and current OPG radiographs with bone-loss progression tracking over time.',
    area: 'Clinical Findings',
    status: 'in_development',
    notes: 'Planned once multi-visit patient records are backed by persistent storage.',
  },
  {
    id: 'clinician-review',
    solution: 'Editable Findings & Clinician Sign-Off',
    description:
      'Interactive editing to confirm or override AI tooth classifications, adjust segmentation polygons, and record formal report sign-off.',
    area: 'Clinical Findings',
    status: 'in_development',
    notes: 'Findings are currently read-only AI/demo outputs.',
  },
  {
    id: 'fullstack-deployment',
    solution: 'Unified Full-Stack Hosting & Monitoring',
    description:
      'Containerized FastAPI/ONNX deployment, model artifact versioning, latency/error telemetry, and production health alerting.',
    area: 'Quality & DevOps',
    status: 'in_development',
    notes: 'Only the Next.js frontend is currently tracked in this repository.',
  },
];

const STATUS_FILTERS: Array<{ id: 'all' | SolutionStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'implemented', label: 'Implemented' },
  { id: 'partial', label: 'Partial' },
  { id: 'in_development', label: 'Under Development' },
];

export function AboutView({
  backendState = 'checking',
  backendHealth = null,
}: AboutViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | SolutionStatus>(
    'all'
  );
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const result = {
      total: SOLUTIONS.length,
      implemented: 0,
      partial: 0,
      in_development: 0,
    };
    for (const row of SOLUTIONS) {
      result[row.status] += 1;
    }
    return result;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SOLUTIONS.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.solution.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q) ||
        row.area.toLowerCase().includes(q) ||
        row.notes.toLowerCase().includes(q)
      );
    });
  }, [query, statusFilter]);

  const modelsList = backendHealth ? Object.values(backendHealth.models) : [];
  const loadedModels = modelsList.filter((m) => m.status === 'loaded').length;
  const totalModels = modelsList.length;

  return (
    <div className="enterprise-data-view flex-1 overflow-y-auto p-5 sm:p-6 max-w-6xl w-full mx-auto space-y-5 print:hidden">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-[#e8eef4] tracking-[-0.015em]">
            About & Solution Status
          </h1>
          <p className="text-xs text-[#94a6b8] mt-0.5 max-w-2xl">
            Tabular overview of capabilities implemented in the Dental AI
            Diagnostic Suite, partially wired integrations, and features still
            under development.
          </p>
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs',
            backendState === 'online' &&
              loadedModels === totalModels &&
              totalModels > 0
              ? 'border-[#1f5745] bg-[#0e2620] text-[#5fd4a7]'
              : backendState === 'online'
              ? 'border-[#594418] bg-[#29210d] text-[#f0c35e]'
              : backendState === 'offline'
              ? 'border-[#5c212e] bg-[#2c1218] text-[#f58a99]'
              : 'border-[#233240] bg-[#141e28] text-[#94a6b8]'
          )}
        >
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span className="font-medium tabular-nums">
            {backendState === 'online'
              ? `Live backend connected (${loadedModels}/${totalModels} models loaded)`
              : backendState === 'offline'
              ? 'Live inference backend currently offline'
              : 'Checking inference backend status...'}
          </span>
        </div>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#1c2834] bg-[#101820] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#7f92a6]">
            Total Solutions
          </p>
          <p className="mt-1 text-2xl font-bold text-[#e8eef4] tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-lg border border-[#1f5745] bg-[#0e2620] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5fd4a7]">
            Implemented
          </p>
          <p className="mt-1 text-2xl font-bold text-[#e8eef4] tabular-nums">
            {counts.implemented}
          </p>
        </div>
        <div className="rounded-lg border border-[#594418] bg-[#29210d] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#f0c35e]">
            Partial
          </p>
          <p className="mt-1 text-2xl font-bold text-[#e8eef4] tabular-nums">
            {counts.partial}
          </p>
        </div>
        <div className="rounded-lg border border-[#214269] bg-[#102136] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#7bb5f7]">
            Under Development
          </p>
          <p className="mt-1 text-2xl font-bold text-[#e8eef4] tabular-nums">
            {counts.in_development}
          </p>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter solutions by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.id;
            const filterCount =
              filter.id === 'all' ? counts.total : counts[filter.id];
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(filter.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'border-[#1f5c63] bg-[#112a31] text-[#5ecad0]'
                    : 'border-[#1c2834] bg-[#101820] text-[#94a6b8] hover:bg-[#1a2734] hover:border-[#2d3f50] hover:text-[#e8eef4]'
                )}
              >
                <span>{filter.label}</span>
                <span className="font-mono text-[10px] tabular-nums opacity-80">
                  {filterCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#7f92a6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by feature, area, or note..."
            aria-label="Filter solutions"
            className="w-full rounded-md bg-[#141e28] border border-[#233240] pl-9 pr-3 py-2 text-xs text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0] transition-colors"
          />
        </div>
      </div>

      {/* Solutions Matrix Table */}
      <div className="rounded-lg border border-[#1c2834] bg-[#101820] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0d141b] border-b border-[#1c2834] text-[#7f92a6] uppercase tracking-[0.08em] text-[10px] font-semibold">
              <tr>
                <th className="py-3 px-4 min-w-[260px]">Solution / Feature</th>
                <th className="py-3 px-4 whitespace-nowrap">Area</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 min-w-[240px]">Current Scope / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c2834]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 px-4 text-center text-xs text-[#7f92a6]"
                  >
                    No solutions matched your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const meta = STATUS_META[row.status];
                  const StatusIcon = meta.icon;
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-[#1a2734] align-top"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#e8eef4]">
                          {row.solution}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#7f92a6]">
                          {row.description}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex rounded border border-[#233240] bg-[#141e28] px-2 py-0.5 text-[10px] font-medium text-[#c5d1dc]">
                          {row.area}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold',
                            meta.badgeClass
                          )}
                        >
                          <StatusIcon className="h-3 w-3 shrink-0" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] leading-relaxed text-[#94a6b8]">
                        {row.notes}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-[#7f92a6] leading-relaxed">
        Note: Seeded panoramic cases use static pre-authored annotations for
        demonstration. Uploaded radiographs require the external FastAPI/ONNX
        backend and are never replaced with synthetic overlays.
      </p>
    </div>
  );
}
