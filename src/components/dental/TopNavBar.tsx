'use client';

import React from 'react';
import {
  FileText,
  Info,
  LayoutDashboard,
  ScanLine,
  Settings,
  Users,
} from 'lucide-react';
import type { BackendHealthResponse } from '@/lib/api-client';
import type { AppNavTab } from '@/types/radiograph';
import { cn } from '@/lib/utils';

interface TopNavBarProps {
  activeTab: AppNavTab;
  onTabChange: (tab: AppNavTab) => void;
  clinicianName: string;
  scanCount: number;
  backendState?: 'checking' | 'online' | 'offline';
  backendHealth?: BackendHealthResponse | null;
}

const NAV_ITEMS: Array<{
  id: AppNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: Info },
];

export function TopNavBar({
  activeTab,
  onTabChange,
  clinicianName,
  scanCount,
  backendState = 'checking',
  backendHealth = null,
}: TopNavBarProps) {
  const modelsList = backendHealth ? Object.values(backendHealth.models) : [];
  const loadedModels = modelsList.filter((m) => m.status === 'loaded').length;
  const totalModels = modelsList.length;
  const clinicianInitials = clinicianName
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="enterprise-topbar shrink-0 border-b px-4 lg:px-7 flex items-center justify-between gap-5 print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#112a31] border border-[#1f5c63] text-[#5ecad0]">
          <ScanLine className="h-4.5 w-4.5" />
        </div>
        <div className="flex flex-col min-w-0 leading-none">
          <span className="font-semibold tracking-tight text-[#e8eef4] text-sm sm:text-[15px] truncate">
            Dental<span className="text-[#5ecad0]">AI</span>
          </span>
          <span className="mt-1 hidden sm:block text-[9px] font-semibold tracking-[0.1em] text-[#7f92a6]">
            CLINICAL IMAGING
          </span>
        </div>
        <div className="hidden lg:flex items-center gap-2 border-l border-[#1c2834] pl-4 shrink-0">
          <span
            className="grid h-8 w-8 place-items-center rounded-md bg-[#141e28] border border-[#233240] text-[10px] font-bold text-[#c5d1dc] tabular-nums"
            aria-hidden="true"
          >
            {clinicianInitials}
          </span>
          <div className="leading-tight">
            <span className="block text-xs font-semibold text-[#e8eef4] whitespace-nowrap">
              {clinicianName}
            </span>
            <span className="block text-[10px] text-[#7f92a6]">Clinician</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onTabChange('settings')}
          title="Inspect ONNX backend readiness in Settings"
          className={cn(
            'hidden md:inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-mono tabular-nums transition-colors cursor-pointer',
            backendState === 'online' && loadedModels === totalModels && totalModels > 0
              ? 'border-[#1f5745] bg-[#0e2620] text-[#5fd4a7]'
              : backendState === 'online'
              ? 'border-[#594418] bg-[#29210d] text-[#f0c35e]'
              : backendState === 'offline'
              ? 'border-[#5c212e] bg-[#2c1218] text-[#f58a99]'
              : 'border-[#233240] bg-[#141e28] text-[#94a6b8]'
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full shrink-0',
              backendState === 'online' && loadedModels === totalModels && totalModels > 0
                ? 'bg-[#34d399]'
                : backendState === 'online'
                ? 'bg-[#eab308]'
                : backendState === 'offline'
                ? 'bg-[#f43f5e]'
                : 'bg-[#7f92a6] animate-pulse'
            )}
          />
          {backendState === 'online'
            ? `ONNX ${loadedModels}/${totalModels}`
            : backendState === 'offline'
            ? 'Backend Offline'
            : 'Connecting...'}
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative h-8.5 rounded-md px-2.5 sm:px-3 inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                active
                  ? 'bg-[#112a31] border-[#1f5c63] text-[#5ecad0]'
                  : 'border-transparent text-[#94a6b8] hover:bg-[#141e28] hover:text-[#e8eef4]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden xl:inline">{label}</span>
              {id === 'patients' && (
                <span className="hidden lg:inline-flex items-center justify-center rounded border border-[#233240] bg-[#141e28] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-[#94a6b8]">
                  {scanCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

