'use client';

import { RotateCcw } from 'lucide-react';
import { Inline3DCanvas } from '@/components/three/Inline3DCanvas';
import { UploadDropzone } from './UploadDropzone';
import {
  BG3D_PRESETS,
  DEFAULT_BG3D_CONFIG,
  type Bg3dConfig,
  type Bg3dPreset,
  type Bg3dType,
} from '@/lib/types';

interface Live3DStudioProps {
  readonly bg3dType: Bg3dType;
  readonly bg3dModelUrl: string;
  readonly bg3dPreset: Bg3dPreset;
  readonly bg3dConfig: Bg3dConfig;
  readonly onTypeChange: (type: Bg3dType) => void;
  readonly onModelUrlChange: (url: string) => void;
  readonly onPresetChange: (preset: Bg3dPreset) => void;
  readonly onConfigChange: (config: Bg3dConfig) => void;
  readonly folder?: 'models' | 'profile';
}

const SLIDERS: readonly {
  key: keyof Bg3dConfig;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: 'scale', label: 'Scale', min: 0.1, max: 5, step: 0.05 },
  { key: 'posX', label: 'Position X', min: -3, max: 3, step: 0.1 },
  { key: 'posY', label: 'Position Y', min: -3, max: 3, step: 0.1 },
  { key: 'posZ', label: 'Position Z', min: -3, max: 3, step: 0.1 },
  { key: 'rotSpeed', label: 'Rotation Speed', min: 0, max: 3, step: 0.05 },
  { key: 'lightIntensity', label: 'Gold Light Intensity', min: 0, max: 3, step: 0.1 },
];

export function Live3DStudio({
  bg3dType,
  bg3dModelUrl,
  bg3dPreset,
  bg3dConfig,
  onTypeChange,
  onModelUrlChange,
  onPresetChange,
  onConfigChange,
  folder = 'models',
}: Live3DStudioProps) {
  const updateField = (key: keyof Bg3dConfig, value: number) => {
    onConfigChange({
      ...bg3dConfig,
      [key]: value,
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-pure">
            Live 3D Background Studio
          </h3>
          <p className="font-mono text-[11px] text-slate-muted">
            Frame your 3D model exactly as it appears behind this project in the dark galaxy.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { value: 'glb', label: 'Upload .glb' },
              { value: 'preset', label: 'Procedural Preset' },
              { value: 'none', label: 'None' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onTypeChange(opt.value)}
              className={`min-h-10 rounded-lg border px-3 font-mono text-xs transition-colors ${
                bg3dType === opt.value
                  ? 'border-gold bg-gold font-semibold text-obsidian'
                  : 'border-slate-border bg-obsidian text-crisp hover:border-gold/60'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {bg3dType === 'glb' ? (
        <div className="space-y-2">
          <UploadDropzone
            label="Upload 3D Model (.glb or self-contained .gltf)"
            hint="Max 25 MB. Export from Blender as single-file .glb for best results."
            kind="model3d"
            folder={folder}
            accept=".glb,.gltf"
            onUploaded={onModelUrlChange}
          />
          {bg3dModelUrl ? (
            <p className="truncate font-mono text-[11px] text-gold">
              Active model: {bg3dModelUrl}
            </p>
          ) : null}
        </div>
      ) : null}

      {bg3dType === 'preset' ? (
        <div>
          <label
            htmlFor="studio-3d-preset"
            className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-slate-muted"
          >
            Procedural 3D Sculpture
          </label>
          <select
            id="studio-3d-preset"
            value={bg3dPreset}
            onChange={(e) => onPresetChange(e.target.value as Bg3dPreset)}
            className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure focus:border-gold"
          >
            {BG3D_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {bg3dType !== 'none' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-64 overflow-hidden rounded-xl border border-slate-border bg-obsidian lg:col-span-6">
            <Inline3DCanvas
              modelUrl={bg3dType === 'glb' && bg3dModelUrl ? bg3dModelUrl : null}
              preset={bg3dPreset}
              config={bg3dConfig}
              orbitEnabled
              interactiveOrbit
              forceMount
              className="h-full w-full"
            />
          </div>

          <div className="space-y-3 lg:col-span-6">
            {SLIDERS.map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <label htmlFor={`slider-${s.key}`} className="text-crisp">
                    {s.label}
                  </label>
                  <span className="text-gold">{bg3dConfig[s.key].toFixed(2)}</span>
                </div>
                <input
                  id={`slider-${s.key}`}
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={bg3dConfig[s.key]}
                  onChange={(e) => updateField(s.key, Number(e.target.value))}
                  className="w-full accent-[#C5A059]"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() => onConfigChange({ ...DEFAULT_BG3D_CONFIG })}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-border bg-obsidian px-3.5 font-mono text-xs text-crisp transition-colors hover:border-gold hover:text-gold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Transform
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
