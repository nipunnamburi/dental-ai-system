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
    <div className="flex-1 overflow-y-auto p-6 max-w-3xl w-full mx-auto space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-[#e6f1f5]">
          Diagnostic Viewer Settings
        </h1>
        <p className="text-xs text-[#8aa4b3]">
          Configure segmentation overlay defaults, clinician metadata, and inference service preferences.
        </p>
      </div>

      <section className="rounded-xl border border-[#213846] bg-[#13222b] p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
          <Sliders className="h-4 w-4" />
          Overlay & Display Preferences
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#d5e6ef] font-medium">
              Segmentation Mask Opacity
            </span>
            <span className="font-mono text-teal-300">
              {Math.round(settings.overlayOpacity * 100)}%
            </span>
          </div>
          <Slider
            value={[Math.round(settings.overlayOpacity * 100)]}
            min={25}
            max={100}
            step={5}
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
            <span className="text-[#d5e6ef] font-medium">
              AI Confidence Display Threshold
            </span>
            <span className="font-mono text-teal-300">
              {Math.round(settings.confidenceThreshold * 100)}%
            </span>
          </div>
          <Slider
            value={[Math.round(settings.confidenceThreshold * 100)]}
            min={50}
            max={95}
            step={5}
            onValueChange={(v) => {
              const next = Array.isArray(v) ? v[0] : v;
              onUpdateSettings({
                confidenceThreshold: (typeof next === 'number' ? next : 75) / 100,
              });
            }}
          />
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#1e3340]">
          <div>
            <p className="text-xs font-medium text-[#e6f1f5]">
              Show FDI Tooth Badges by Default
            </p>
            <p className="text-[11px] text-[#7a97a7]">
              Display ISO 3950 / FDI notation (11–48) on OPG load
            </p>
          </div>
          <Switch
            checked={settings.showFdiByDefault}
            onCheckedChange={(checked) =>
              onUpdateSettings({ showFdiByDefault: checked })
            }
          />
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#1e3340]">
          <div>
            <p className="text-xs font-medium text-[#e6f1f5]">
              Show Segmentation Polygons by Default
            </p>
            <p className="text-[11px] text-[#7a97a7]">
              Render color-coded tooth & implant overlays automatically
            </p>
          </div>
          <Switch
            checked={settings.showMasksByDefault}
            onCheckedChange={(checked) =>
              onUpdateSettings({ showMasksByDefault: checked })
            }
          />
        </div>
      </section>

      <section className="rounded-xl border border-[#213846] bg-[#13222b] p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
          <Server className="h-4 w-4" />
          Clinician & Inference Client Adapter
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] text-[#8aa4b3] mb-1">
              Clinician Name
            </label>
            <input
              type="text"
              value={settings.clinicianName}
              onChange={(e) =>
                onUpdateSettings({ clinicianName: e.target.value })
              }
              className="w-full rounded-lg bg-[#0d181e] border border-[#243d4c] px-3 py-2 text-xs text-[#e6f1f5] focus:outline-none focus:border-teal-400"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8aa4b3] mb-1">
              Clinic / Practice Header
            </label>
            <input
              type="text"
              value={settings.clinicName}
              onChange={(e) => onUpdateSettings({ clinicName: e.target.value })}
              className="w-full rounded-lg bg-[#0d181e] border border-[#243d4c] px-3 py-2 text-xs text-[#e6f1f5] focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#1e3340]">
          <div>
            <p className="text-xs font-medium text-[#e6f1f5]">
              Allow Simulated Offline Fallback
            </p>
            <p className="text-[11px] text-[#7a97a7]">
              Use client-side simulated overlay if the FastAPI backend is offline
            </p>
          </div>
          <Switch
            checked={settings.useOfflineMockFallback}
            onCheckedChange={(checked) =>
              onUpdateSettings({ useOfflineMockFallback: checked })
            }
          />
        </div>

        <div className="rounded-lg bg-[#0d181e] border border-[#1f3542] p-3.5 space-y-2.5 text-[11px] text-[#8aa4b3]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[#d5e6ef] font-medium">
                FastAPI + ONNX Endpoint:{' '}
              </span>
              <span className="font-mono text-teal-300">{API_BASE_URL}</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={
                  backendState === 'online'
                    ? 'rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300'
                    : backendState === 'offline'
                    ? 'rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-300'
                    : 'rounded-full border border-[#284556] bg-[#13222b] px-2 py-0.5 font-mono text-[10px] text-[#8aa4b3]'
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
                  className="inline-flex items-center gap-1 rounded border border-[#284556] bg-[#13222b] hover:bg-[#192d39] px-2 py-0.5 text-[10px] text-[#cbe0eb] cursor-pointer"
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
                  className="flex items-center justify-between rounded border border-[#1d3340] bg-[#111e26] px-2.5 py-1.5"
                >
                  <span className="font-mono text-[#d5e6ef]">{name}</span>
                  <span
                    className={
                      info.status === 'loaded'
                        ? 'font-mono text-[10px] text-emerald-300'
                        : 'font-mono text-[10px] text-amber-300'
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
