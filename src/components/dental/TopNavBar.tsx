'use client';

import React from 'react';
import {
  FileText,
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
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#e7f4f1] border border-[#cde5e0] text-[#087f75]">
          <ScanLine className="h-5 w-5" />
        </div>
        <div className="flex flex-col min-w-0 leading-none">
          <span className="font-semibold tracking-tight text-[#1c303c] text-sm sm:text-[15px] truncate">
            Dental<span className="text-[#087f75]">AI</span>
          </span>
          <span className="mt-1.5 hidden sm:block text-[9px] font-semibold tracking-[0.13em] text-[#71818d]">
            CLINICAL IMAGING
          </span>
        </div>
        <div className="hidden lg:flex items-center gap-2 border-l border-[#e1e8ec] pl-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#edf3f5] text-[10px] font-bold text-[#3d5665]">
            {clinicianInitials}
          </span>
          <div className="leading-tight">
            <span className="block text-xs font-semibold text-[#263946]">
              {clinicianName}
            </span>
            <span className="block text-[10px] text-[#71818d]">Clinician</span>
          </div>
          <button
            type="button"
            onClick={() => onTabChange('settings')}
            title="Inspect ONNX backend readiness in Settings"
            className={cn(
              'hidden md:inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono transition-colors cursor-pointer',
              backendState === 'online' && loadedModels === totalModels && totalModels > 0
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : backendState === 'online'
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : backendState === 'offline'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-[#dce4e9] bg-[#f7f9fa] text-[#64748b]'
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                backendState === 'online' && loadedModels === totalModels && totalModels > 0
                  ? 'bg-emerald-500'
                  : backendState === 'online'
                  ? 'bg-amber-500'
                  : backendState === 'offline'
                  ? 'bg-rose-500'
                  : 'bg-[#94a3b8] animate-pulse'
              )}
            />
            {backendState === 'online'
              ? `ONNX ${loadedModels}/${totalModels}`
              : backendState === 'offline'
              ? 'Backend Offline'
              : 'Connecting...'}
          </button>
        </div>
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
                'relative h-9 rounded-lg px-2.5 sm:px-3 inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-[#e7f4f1] text-[#087f75]'
                  : 'text-[#647583] hover:bg-[#f2f6f7] hover:text-[#243947]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden xl:inline">{label}</span>
              {id === 'patients' && (
                <span className="hidden lg:inline-flex items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-[10px] font-mono text-[#657784]">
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

