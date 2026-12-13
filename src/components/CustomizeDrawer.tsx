import { Check, Dices, RotateCcw, X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  DEFAULT_THEME,
  EDGE_STYLES,
  FONT_STYLES,
  themeFromPreset,
  VIBE_PRESETS,
} from '../constants/themes';
import type {
  PaperWear,
  StampInkMode,
  ThemeConfig,
  VibePresetId,
} from '../types';

interface CustomizeDrawerProps {
  open: boolean;
  theme: ThemeConfig;
  moniker: string;
  onChangeTheme: (next: ThemeConfig) => void;
  onChangeMoniker: (moniker: string) => void;
  onClose: () => void;
}

const STAMP_INK_OPTIONS: { id: StampInkMode; label: string; swatch: string }[] = [
  { id: 'accent', label: 'Accent', swatch: 'var(--stub-accent)' },
  { id: 'auto', label: 'Smart Contrast', swatch: 'var(--stub-stamp-ink)' },
  { id: 'red', label: 'Thermal Red', swatch: '#DC2626' },
  { id: 'black', label: 'Pure Ink', swatch: '#111113' },
];

const PAPER_WEAR_OPTIONS: { id: PaperWear; label: string }[] = [
  { id: 'fresh', label: 'Crisp Fresh' },
  { id: 'faded', label: 'Faded Thermal' },
  { id: 'aged', label: 'Vintage Aged' },
];

export function CustomizeDrawer({
  open,
  theme,
  moniker,
  onChangeTheme,
  onChangeMoniker,
  onClose,
}: CustomizeDrawerProps) {
  if (!open) return null;

  const vibeList = Object.values(VIBE_PRESETS);
  const currentStampInk: StampInkMode = theme.stampInk ?? 'accent';
  const currentPaperWear: PaperWear = theme.paperWear ?? 'fresh';
  const tiltEnabled = theme.tiltEnabled ?? true;

  const handleSelectVibe = (vibeId: VibePresetId) => {
    onChangeTheme({
      ...themeFromPreset(vibeId, {
        edge: theme.edge,
        font: theme.font,
        grain: theme.grain,
      }),
      stampInk: currentStampInk,
      paperWear: currentPaperWear,
      tiltEnabled,
    });
  };

  const handleSurpriseMe = () => {
    const randomVibe = vibeList[Math.floor(Math.random() * vibeList.length)];
    const randomEdge =
      EDGE_STYLES[Math.floor(Math.random() * EDGE_STYLES.length)];
    const randomFont =
      FONT_STYLES[Math.floor(Math.random() * FONT_STYLES.length)];
    const randomWear =
      PAPER_WEAR_OPTIONS[Math.floor(Math.random() * PAPER_WEAR_OPTIONS.length)];

    onChangeTheme({
      ...themeFromPreset(randomVibe.id, {
        edge: randomEdge.id,
        font: randomFont.id,
        grain: Math.random() > 0.2,
      }),
      stampInk: currentStampInk,
      paperWear: randomWear.id,
      tiltEnabled,
    });
  };

  const updateManual = (patch: Partial<ThemeConfig>) => {
    onChangeTheme({
      ...theme,
      ...patch,
      mode: 'custom',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="drawer-scroll overscroll-contain flex h-full w-full max-w-md flex-col overflow-y-auto border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--stub-ui-surface)',
          borderColor: 'var(--stub-ui-border)',
          color: 'var(--stub-ui-text)',
        }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--stub-ui-surface)',
            borderColor: 'var(--stub-ui-border)',
          }}
        >
          <div>
            <h2 id="customize-title" className="text-base font-bold">
              Customize Studio
            </h2>
            <p className="text-xs" style={{ color: 'var(--stub-ui-muted)' }}>
              Presets, tactile feel &amp; controls · Saved locally
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              aria-label="Randomize theme"
              title="Surprise me"
              className="flex h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              <Dices className="h-4 w-4" style={{ color: 'var(--stub-accent)' }} />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close customize studio"
              className="flex h-11 w-11 items-center justify-center rounded-xl border transition-transform active:scale-95"
              style={{
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 p-5">
          {/* Receipt Moniker */}
          <div>
            <label
              htmlFor="studio-moniker"
              className="block text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Receipt Name / Moniker
            </label>
            <input
              id="studio-moniker"
              type="text"
              maxLength={24}
              value={moniker}
              onChange={(e) => onChangeMoniker(e.target.value)}
              onBlur={() => {
                if (!moniker.trim()) onChangeMoniker('LOCAL USER');
              }}
              placeholder="LOCAL USER"
              className="mt-2 min-h-[44px] w-full rounded-xl border px-3.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            />
          </div>

          {/* Vibe Presets */}
          <div>
            <h3
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Vibe Presets
            </h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              {vibeList.map((preset) => {
                const active =
                  theme.mode === 'preset' && theme.vibe === preset.id;
                const swatchBg =
                  preset.backdropType === 'gradient'
                    ? `linear-gradient(${preset.backdropAngle}deg, ${preset.backdropGradA}, ${preset.backdropGradB})`
                    : preset.backdropSolid;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectVibe(preset.id)}
                    className="flex min-h-[54px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: active
                        ? 'var(--stub-ui-surface-alt)'
                        : 'transparent',
                      borderColor: active
                        ? 'var(--stub-accent)'
                        : 'var(--stub-ui-border)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          background: swatchBg,
                          borderColor: 'var(--stub-ui-border)',
                        }}
                      >
                        <span
                          className="h-4 w-4 rounded-sm border"
                          style={{
                            backgroundColor: preset.paper,
                            borderColor: preset.accent,
                          }}
                        />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{preset.name}</p>
                        <p
                          className="text-xs"
                          style={{ color: 'var(--stub-ui-muted)' }}
                        >
                          {preset.subtitle}
                        </p>
                      </div>
                    </div>
                    {active && (
                      <Check
                        className="h-4 w-4 shrink-0"
                        style={{ color: 'var(--stub-accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fun & Tactile Controls */}
          <div
            className="space-y-3 border-t pt-5"
            style={{ borderColor: 'var(--stub-ui-border)' }}
          >
            <h3
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Stamp Ink &amp; Paper Feel
            </h3>

            <div>
              <p
                className="mb-2 text-xs font-medium"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                Stamp Ink Style
              </p>
              <div className="grid grid-cols-2 gap-2">
                {STAMP_INK_OPTIONS.map((opt) => {
                  const active = currentStampInk === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeTheme({ ...theme, stampInk: opt.id })
                      }
                      className="flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-transform active:scale-95"
                      style={{
                        backgroundColor: active
                          ? 'var(--stub-ui-surface-alt)'
                          : 'transparent',
                        borderColor: active
                          ? 'var(--stub-accent)'
                          : 'var(--stub-ui-border)',
                        color: 'var(--stub-ui-text)',
                      }}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p
                className="mb-2 text-xs font-medium"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                Thermal Print Wear
              </p>
              <div className="grid grid-cols-3 gap-2">
                {PAPER_WEAR_OPTIONS.map((wear) => {
                  const active = currentPaperWear === wear.id;
                  return (
                    <button
                      key={wear.id}
                      type="button"
                      onClick={() =>
                        onChangeTheme({ ...theme, paperWear: wear.id })
                      }
                      className="min-h-[42px] rounded-xl border px-2 py-2 text-xs font-semibold transition-transform active:scale-95"
                      style={{
                        backgroundColor: active
                          ? 'var(--stub-accent)'
                          : 'var(--stub-ui-surface-alt)',
                        borderColor: active
                          ? 'var(--stub-accent)'
                          : 'var(--stub-ui-border)',
                        color: active ? '#FFFFFF' : 'var(--stub-ui-text)',
                      }}
                    >
                      {wear.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={tiltEnabled}
              onClick={() =>
                onChangeTheme({ ...theme, tiltEnabled: !tiltEnabled })
              }
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
              }}
            >
              <span>3D pointer tilt &amp; sheen</span>
              <span
                className="flex h-6 w-11 items-center rounded-full p-0.5 transition-colors"
                style={{
                  backgroundColor: tiltEnabled
                    ? 'var(--stub-accent)'
                    : 'var(--stub-ui-border)',
                }}
              >
                <span
                  className="h-5 w-5 rounded-full bg-white transition-transform duration-150"
                  style={{
                    transform: tiltEnabled
                      ? 'translate3d(20px, 0, 0)'
                      : 'translate3d(0, 0, 0)',
                  }}
                />
              </span>
            </button>
          </div>

          {/* Custom / Manual: Background */}
          <div
            className="space-y-3 border-t pt-5"
            style={{ borderColor: 'var(--stub-ui-border)' }}
          >
            <div className="flex items-center justify-between">
              <h3
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                Custom / Manual · Background
              </h3>
              <div
                className="flex rounded-lg border p-0.5"
                style={{
                  borderColor: 'var(--stub-ui-border)',
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                }}
              >
                <button
                  type="button"
                  onClick={() => updateManual({ backdropType: 'solid' })}
                  className="min-h-[32px] rounded-md px-2.5 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      theme.backdropType === 'solid'
                        ? 'var(--stub-accent)'
                        : 'transparent',
                    color:
                      theme.backdropType === 'solid'
                        ? '#FFFFFF'
                        : 'var(--stub-ui-muted)',
                  }}
                >
                  Solid
                </button>
                <button
                  type="button"
                  onClick={() => updateManual({ backdropType: 'gradient' })}
                  className="min-h-[32px] rounded-md px-2.5 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      theme.backdropType === 'gradient'
                        ? 'var(--stub-accent)'
                        : 'transparent',
                    color:
                      theme.backdropType === 'gradient'
                        ? '#FFFFFF'
                        : 'var(--stub-ui-muted)',
                  }}
                >
                  Gradient
                </button>
              </div>
            </div>

            {theme.backdropType === 'solid' ? (
              <label
                className="flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                  borderColor: 'var(--stub-ui-border)',
                }}
              >
                <span>Background Color</span>
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono uppercase"
                    style={{ color: 'var(--stub-ui-muted)' }}
                  >
                    {theme.backdropSolid}
                  </span>
                  <input
                    type="color"
                    value={theme.backdropSolid}
                    onChange={(e) =>
                      updateManual({ backdropSolid: e.target.value })
                    }
                    aria-label="Solid background color"
                    className="h-7 w-7 cursor-pointer border-0 bg-transparent p-0"
                  />
                </div>
              </label>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className="flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--stub-ui-surface-alt)',
                      borderColor: 'var(--stub-ui-border)',
                    }}
                  >
                    <span>Color A</span>
                    <input
                      type="color"
                      value={theme.backdropGradA}
                      onChange={(e) =>
                        updateManual({ backdropGradA: e.target.value })
                      }
                      aria-label="Gradient color A"
                      className="h-7 w-7 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <label
                    className="flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--stub-ui-surface-alt)',
                      borderColor: 'var(--stub-ui-border)',
                    }}
                  >
                    <span>Color B</span>
                    <input
                      type="color"
                      value={theme.backdropGradB}
                      onChange={(e) =>
                        updateManual({ backdropGradB: e.target.value })
                      }
                      aria-label="Gradient color B"
                      className="h-7 w-7 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>

                <div
                  className="rounded-xl border px-3.5 py-2.5"
                  style={{
                    backgroundColor: 'var(--stub-ui-surface-alt)',
                    borderColor: 'var(--stub-ui-border)',
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Gradient Angle</span>
                    <span className="font-mono tabular-nums">
                      {theme.backdropAngle}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={theme.backdropAngle}
                    onChange={(e) =>
                      updateManual({ backdropAngle: Number(e.target.value) })
                    }
                    aria-label="Gradient angle"
                    className="mt-2 w-full accent-[var(--stub-accent)]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Custom / Manual: Stub Surface */}
          <div
            className="space-y-3 border-t pt-5"
            style={{ borderColor: 'var(--stub-ui-border)' }}
          >
            <h3
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Stub Surface
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <label
                className="flex min-h-[46px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                  borderColor: 'var(--stub-ui-border)',
                }}
              >
                <input
                  type="color"
                  value={theme.paper}
                  onChange={(e) => updateManual({ paper: e.target.value })}
                  aria-label="Paper color"
                  className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
                />
                <span>Paper</span>
              </label>

              <label
                className="flex min-h-[46px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                  borderColor: 'var(--stub-ui-border)',
                }}
              >
                <input
                  type="color"
                  value={theme.ink}
                  onChange={(e) => updateManual({ ink: e.target.value })}
                  aria-label="Ink color"
                  className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
                />
                <span>Ink</span>
              </label>

              <label
                className="flex min-h-[46px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                  borderColor: 'var(--stub-ui-border)',
                }}
              >
                <input
                  type="color"
                  value={theme.accent}
                  onChange={(e) => updateManual({ accent: e.target.value })}
                  aria-label="Accent color"
                  className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
                />
                <span>Accent</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_SWATCHES.map((swatch) => {
                const active =
                  theme.accent.toLowerCase() === swatch.color.toLowerCase();
                return (
                  <button
                    key={swatch.color}
                    type="button"
                    onClick={() => updateManual({ accent: swatch.color })}
                    aria-label={`Select ${swatch.name} accent`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border-2 transition-transform active:scale-90"
                    style={{
                      backgroundColor: swatch.color,
                      borderColor: active ? '#FFFFFF' : 'transparent',
                    }}
                  >
                    {active && <Check className="h-4 w-4 text-white" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Typography & Edges */}
          <div
            className="space-y-3 border-t pt-5"
            style={{ borderColor: 'var(--stub-ui-border)' }}
          >
            <h3
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Typography &amp; Edges
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {EDGE_STYLES.map((edge) => {
                const active = theme.edge === edge.id;
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() =>
                      onChangeTheme({ ...theme, edge: edge.id })
                    }
                    className="min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-transform active:scale-95"
                    style={{
                      backgroundColor: active
                        ? 'var(--stub-accent)'
                        : 'var(--stub-ui-surface-alt)',
                      borderColor: active
                        ? 'var(--stub-accent)'
                        : 'var(--stub-ui-border)',
                      color: active ? '#FFFFFF' : 'var(--stub-ui-text)',
                    }}
                  >
                    {edge.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2">
              {FONT_STYLES.map((font) => {
                const active = theme.font === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() =>
                      onChangeTheme({ ...theme, font: font.id })
                    }
                    className="flex min-h-[46px] items-center justify-between rounded-xl border px-3.5 py-2 text-left text-sm font-medium transition-transform active:scale-[0.98]"
                    style={{
                      fontFamily: font.stack,
                      backgroundColor: active
                        ? 'var(--stub-ui-surface-alt)'
                        : 'transparent',
                      borderColor: active
                        ? 'var(--stub-accent)'
                        : 'var(--stub-ui-border)',
                    }}
                  >
                    <span>{font.label}</span>
                    {active && (
                      <Check
                        className="h-4 w-4 shrink-0"
                        style={{ color: 'var(--stub-accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={theme.grain}
              onClick={() =>
                onChangeTheme({ ...theme, grain: !theme.grain })
              }
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
              }}
            >
              <span>Subtle paper grain texture</span>
              <span
                className="flex h-6 w-11 items-center rounded-full p-0.5 transition-colors"
                style={{
                  backgroundColor: theme.grain
                    ? 'var(--stub-accent)'
                    : 'var(--stub-ui-border)',
                }}
              >
                <span
                  className="h-5 w-5 rounded-full bg-white transition-transform duration-150"
                  style={{
                    transform: theme.grain
                      ? 'translate3d(20px, 0, 0)'
                      : 'translate3d(0, 0, 0)',
                  }}
                />
              </span>
            </button>
          </div>

          {/* Reset */}
          <div
            className="border-t pt-4"
            style={{ borderColor: 'var(--stub-ui-border)' }}
          >
            <button
              type="button"
              onClick={() => onChangeTheme(DEFAULT_THEME)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95"
              style={{
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-muted)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset to Classic Thermal</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
