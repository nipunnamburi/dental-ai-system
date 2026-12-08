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

  return (
    <header className="h-14 shrink-0 border-b border-[#213846] bg-[#0f1c24]/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between print:hidden">
      {/* Brand + Clinician */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 border border-teal-400/30 text-teal-300 shadow-inner">
          <ScanLine className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-semibold tracking-tight text-[#e6f1f5] text-sm sm:text-base truncate">
            Dental AI Diagnostic Suite
          </span>
          <span className="hidden sm:inline text-[#385869]">|</span>
          <div className="hidden sm:flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-teal-400 shadow-[0_0_8px_#2dd4bf]" />
            <span className="text-xs sm:text-sm font-medium text-[#b5ccd8]">
              {clinicianName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onTabChange('settings')}
            title="Inspect ONNX backend readiness in Settings"
            className={cn(
              'hidden md:inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono transition-colors cursor-pointer',
              backendState === 'online' && loadedModels === totalModels && totalModels > 0
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : backendState === 'online'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : backendState === 'offline'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                : 'border-[#284556] bg-[#13222b] text-[#8aa4b3]'
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                backendState === 'online' && loadedModels === totalModels && totalModels > 0
                  ? 'bg-emerald-400'
                  : backendState === 'online'
                  ? 'bg-amber-400'
                  : backendState === 'offline'
                  ? 'bg-rose-400'
                  : 'bg-[#7a97a7] animate-pulse'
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

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1 sm:gap-2 h-full">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={cn(
                'relative h-full px-2.5 sm:px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer',
                active
                  ? 'text-teal-300'
                  : 'text-[#8aa4b3] hover:text-[#d5e6ef]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">{label}</span>
              {id === 'patients' && (
                <span className="hidden lg:inline-flex items-center justify-center rounded-full bg-[#192e3a] px-1.5 py-0.5 text-[10px] font-mono text-[#9ec0d1]">
                  {scanCount}
                </span>
              )}
              {active && (
                <span className="absolute bottom-0 left-1 right-1 h-0.5 rounded-full bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.7)]" />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

