'use client';

import React from 'react';
import { RefreshCw, Server, Sliders } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  API_BASE_URL,
  type BackendHealthResponse,
} from '@/lib/api-client';
import type { DiagnosticSettings } from '@/types/radiograph';

interface SettingsViewProps {
  settings: DiagnosticSettings;
  onUpdateSettings: (patch: Partial<DiagnosticSettings>) => void;
  backendState?: 'checking' | 'online' | 'offline';
  backendHealth?: BackendHealthResponse | null;
  onRefreshHealth?: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  backendState = 'checking',
  backendHealth = null,
  onRefreshHealth,
}: SettingsViewProps) {
  return (
    <div className="enterprise-data-view flex-1 overflow-y-auto p-5 sm:p-6 max-w-3xl w-full mx-auto space-y-5 print:hidden">
      <div>
        <h1 className="text-lg font-semibold text-[#e8eef4] tracking-[-0.015em]">
          Diagnostic Viewer Settings
        </h1>
        <p className="text-xs text-[#94a6b8] mt-0.5">
          Configure segmentation overlay defaults, clinician metadata, and inference service preferences.
        </p>
      </div>

      <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-5 space-y-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5ecad0]">
          <Sliders className="h-4 w-4" />
          Overlay & Display Preferences
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#e8eef4] font-medium">
              Segmentation Mask Opacity
            </span>
            <span className="font-mono tabular-nums text-[#5ecad0]">
              {Math.round(settings.overlayOpacity * 100)}%
            </span>
          </div>
          <Slider
            value={[Math.round(settings.overlayOpacity * 100)]}
            min={25}
            max={100}
            step={5}
            aria-label="Segmentation Mask Opacity"
            onValueChange={(v) => {
              const next = Array.isArray(v) ? v[0] : v;
              onUpdateSettings({
                overlayOpacity: (typeof next === 'number' ? next : 85) / 100,
              });
            }}
          />
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#e8eef4] font-medium">
              AI Confidence Display Threshold
            </span>
            <span className="font-mono tabular-nums text-[#5ecad0]">
              {Math.round(settings.confidenceThreshold * 100)}%
            </span>
          </div>
          <Slider
            value={[Math.round(settings.confidenceThreshold * 100)]}
            min={50}
            max={95}
            step={5}
            aria-label="AI Confidence Display Threshold"
            onValueChange={(v) => {
              const next = Array.isArray(v) ? v[0] : v;
              onUpdateSettings({
                confidenceThreshold: (typeof next === 'number' ? next : 75) / 100,
              });
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#1c2834]">
          <div>
            <p className="text-xs font-medium text-[#e8eef4]">
              Show FDI Tooth Badges by Default
            </p>
            <p className="text-[11px] text-[#7f92a6]">
              Display ISO 3950 / FDI notation (11–48) on OPG load
            </p>
          </div>
          <Switch
            checked={settings.showFdiByDefault}
            aria-label="Show FDI Tooth Badges by Default"
            onCheckedChange={(checked) =>
              onUpdateSettings({ showFdiByDefault: checked })
            }
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#1c2834]">
          <div>
            <p className="text-xs font-medium text-[#e8eef4]">
              Show Segmentation Polygons by Default
            </p>
            <p className="text-[11px] text-[#7f92a6]">
              Render color-coded tooth & implant overlays automatically
            </p>
          </div>
          <Switch
            checked={settings.showMasksByDefault}
            aria-label="Show Segmentation Polygons by Default"
            onCheckedChange={(checked) =>
              onUpdateSettings({ showMasksByDefault: checked })
            }
          />
        </div>
      </section>

      <section className="rounded-lg border border-[#1c2834] bg-[#101820] p-5 space-y-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5ecad0]">
          <Server className="h-4 w-4" />
          Clinician & Inference Client Adapter
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-clinician-name"
              className="block text-[11px] font-medium text-[#94a6b8] mb-1.5"
            >
              Clinician Name
            </label>
            <input
              id="settings-clinician-name"
              type="text"
              value={settings.clinicianName}
              onChange={(e) =>
                onUpdateSettings({ clinicianName: e.target.value })
              }
              className="w-full rounded-md bg-[#141e28] border border-[#233240] px-3 py-2 text-xs text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0] transition-colors"
            />
          </div>
          <div>
            <label
              htmlFor="settings-clinic-name"
              className="block text-[11px] font-medium text-[#94a6b8] mb-1.5"
            >
              Clinic / Practice Header
            </label>
            <input
              id="settings-clinic-name"
              type="text"
              value={settings.clinicName}
              onChange={(e) => onUpdateSettings({ clinicName: e.target.value })}
              className="w-full rounded-md bg-[#141e28] border border-[#233240] px-3 py-2 text-xs text-[#e8eef4] placeholder:text-[#6b7e92] focus:outline-none focus:border-[#22a8b0] transition-colors"
            />
          </div>
        </div>

        <div className="rounded-md bg-[#0d141b] border border-[#1c2834] p-3.5 space-y-2.5 text-[11px] text-[#94a6b8]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[#c5d1dc] font-medium">
                FastAPI + ONNX Endpoint:{' '}
              </span>
              <span className="font-mono text-[#5ecad0] break-all">{API_BASE_URL}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={
                  backendState === 'online'
                    ? 'rounded-md border border-[#1f5745] bg-[#0e2620] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#5fd4a7]'
                    : backendState === 'offline'
                    ? 'rounded-md border border-[#5c212e] bg-[#2c1218] px-2 py-0.5 font-mono text-[10px] text-[#f58a99]'
                    : 'rounded-md border border-[#233240] bg-[#141e28] px-2 py-0.5 font-mono text-[10px] text-[#94a6b8]'
                }
              >
                {backendState === 'online'
                  ? `Connected · ORT ${backendHealth?.onnxruntime_version ?? ''}`
                  : backendState === 'offline'
                  ? 'Offline'
                  : 'Checking...'}
              </span>
              {onRefreshHealth && (
                <button
                  type="button"
                  onClick={onRefreshHealth}
                  className="inline-flex items-center gap-1 rounded-md border border-[#233240] bg-[#141e28] hover:bg-[#1a2734] hover:border-[#2d3f50] px-2 py-0.5 text-[10px] text-[#c5d1dc] transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </button>
              )}
            </div>
          </div>

          {backendHealth && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {Object.entries(backendHealth.models).map(([name, info]) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-md border border-[#1c2834] bg-[#101820] px-2.5 py-1.5"
                >
                  <span className="font-mono text-[#c5d1dc]">{name}</span>
                  <span
                    className={
                      info.status === 'loaded'
                        ? 'font-mono text-[10px] text-[#5fd4a7]'
                        : 'font-mono text-[10px] text-[#f0c35e]'
                    }
                  >
                    {info.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
