import type {
  ClaimItem,
  EdgeStyle,
  FontStyle,
  MissReasonPreset,
  PresetStamp,
  SuggestedStamp,
  ThemeConfig,
  VibePresetId,
} from '../types';
 
export interface VibePreset {
  id: VibePresetId;
  name: string;
  subtitle: string;
  backdropType: 'solid' | 'gradient';
  backdropSolid: string;
  backdropGradA: string;
  backdropGradB: string;
  backdropAngle: number;
  paper: string;
  ink: string;
  accent: string;
}
 
export const VIBE_PRESETS: Record<VibePresetId, VibePreset> = {
  classic: {
    id: 'classic',
    name: 'Classic Thermal',
    subtitle: 'The classic theme of Stub',
    backdropType: 'solid',
    backdropSolid: '#0D0D0F',
    backdropGradA: '#0D0D0F',
    backdropGradB: '#1C1C22',
    backdropAngle: 160,
    paper: '#F7F5EE',
    ink: '#111113',
    accent: '#D94E28',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Void',
    subtitle: 'Matte charcoal Stub, mint ink',
    backdropType: 'solid',
    backdropSolid: '#07080A',
    backdropGradA: '#07080A',
    backdropGradB: '#10161B',
    backdropAngle: 160,
    paper: '#17191E',
    ink: '#E7F9F0',
    accent: '#34D399',
  },
  dreamy: {
    id: 'dreamy',
    name: 'Lavender',
    subtitle: 'Lavender-pink gradient',
    backdropType: 'gradient',
    backdropSolid: '#E8DDF7',
    backdropGradA: '#E8DDF7',
    backdropGradB: '#F7DCEB',
    backdropAngle: 160,
    paper: '#FDFBFE',
    ink: '#3B1E4A',
    accent: '#9333EA',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Peach',
    subtitle: 'Light version of Classic Thermal',
    backdropType: 'gradient',
    backdropSolid: '#FBD5BA',
    backdropGradA: '#FBD5BA',
    backdropGradB: '#F3A996',
    backdropAngle: 160,
    paper: '#FFF8F0',
    ink: '#3A1D12',
    accent: '#C84B1D',
  },
  mint: {
    id: 'mint',
    name: 'Retro Mint',
    subtitle: 'Retro Vibe with 90s pastel sage',
    backdropType: 'solid',
    backdropSolid: '#CBE0D3',
    backdropGradA: '#CBE0D3',
    backdropGradB: '#B2D0BF',
    backdropAngle: 160,
    paper: '#F6F4EA',
    ink: '#1C3A2F',
    accent: '#0F766E',
  },
  lily: {
    id: 'lily',
    name: 'Lily Pond',
    subtitle: 'Soft petal cream & waterlily violet',
    backdropType: 'gradient',
    backdropSolid: '#E7EEF5',
    backdropGradA: '#E7EEF5',
    backdropGradB: '#F3E8F7',
    backdropAngle: 155,
    paper: '#FCFBF9',
    ink: '#23273A',
    accent: '#7C5DFA',
  },
  darkPurple: {
    id: 'darkPurple',
    name: 'Dark Purple',
    subtitle: 'Deep amethyst void & neon orchid',
    backdropType: 'gradient',
    backdropSolid: '#0D0816',
    backdropGradA: '#0D0816',
    backdropGradB: '#1B102E',
    backdropAngle: 160,
    paper: '#160E24',
    ink: '#F3EBFF',
    accent: '#A855F7',
  },
  monochrome: {
    id: 'monochrome',
    name: 'Monochrome',
    subtitle: 'Pure stark contrast, zero distractions',
    backdropType: 'solid',
    backdropSolid: '#111111',
    backdropGradA: '#111111',
    backdropGradB: '#1E1E1E',
    backdropAngle: 160,
    paper: '#FFFFFF',
    ink: '#000000',
    accent: '#18181B',
  },
  beige: {
    id: 'beige',
    name: 'Warm Beige',
    subtitle: 'Sandstone desk & oat-toned stub',
    backdropType: 'solid',
    backdropSolid: '#E6DEC8',
    backdropGradA: '#E6DEC8',
    backdropGradB: '#D8CCB0',
    backdropAngle: 160,
    paper: '#FBF7EE',
    ink: '#2E261B',
    accent: '#9A5B13',
  },
  rose: {
    id: 'rose',
    name: 'Rose',
    subtitle: 'Crimson blush & bold rose ink',
    backdropType: 'gradient',
    backdropSolid: '#FDE2E7',
    backdropGradA: '#FDE2E7',
    backdropGradB: '#F9C5D1',
    backdropAngle: 160,
    paper: '#FFF9FA',
    ink: '#3B111C',
    accent: '#E11D48',
  },
  darkRose: {
    id: 'darkRose',
    name: 'Dark Rose',
    subtitle: 'Velvet wine shadow & glowing crimson',
    backdropType: 'gradient',
    backdropSolid: '#14070B',
    backdropGradA: '#14070B',
    backdropGradB: '#260C14',
    backdropAngle: 160,
    paper: '#1D0A10',
    ink: '#FFE4EC',
    accent: '#FB7185',
  },
  sky: {
    id: 'sky',
    name: 'Sky',
    subtitle: 'Clear daylight blue & crisp azure',
    backdropType: 'gradient',
    backdropSolid: '#DCEEFB',
    backdropGradA: '#DCEEFB',
    backdropGradB: '#C2E2FA',
    backdropAngle: 160,
    paper: '#F9FCFF',
    ink: '#12293D',
    accent: '#0284C7',
  },
  darkSky: {
    id: 'darkSky',
    name: 'Dark Sky',
    subtitle: 'Midnight storm blue & electric sky',
    backdropType: 'gradient',
    backdropSolid: '#07111C',
    backdropGradA: '#07111C',
    backdropGradB: '#0D2136',
    backdropAngle: 160,
    paper: '#0C1928',
    ink: '#E6F4FF',
    accent: '#38BDF8',
  },
};
 
export const EDGE_STYLES: { id: EdgeStyle; label: string }[] = [
  { id: 'serrated', label: 'Serrated Zig-Zag' },
  { id: 'perforated', label: 'Perforated' },
  { id: 'clean', label: 'Clean Straight' },
];
 
export const FONT_STYLES: { id: FontStyle; label: string; stack: string }[] = [
  {
    id: 'mono',
    label: 'Monospace',
    stack: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  },
  {
    id: 'sans',
    label: 'Geometric Sans',
    stack: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  {
    id: 'serif',
    label: 'Editorial Serif',
    stack: "'Fraunces', Georgia, serif",
  },
];
 
export const ACCENT_SWATCHES: { name: string; color: string }[] = [
  { name: 'Thermal Red', color: '#D94E28' },
  { name: 'Mint', color: '#34D399' },
  { name: 'Amber', color: '#D97706' },
  { name: 'Plum', color: '#9333EA' },
  { name: 'Orchid', color: '#A855F7' },
  { name: 'Rose', color: '#E11D48' },
  { name: 'Sky', color: '#0284C7' },
  { name: 'Pine', color: '#0F766E' },
  { name: 'Monochrome', color: '#18181B' },
];
 
export const MISS_REASON_PRESETS: MissReasonPreset[] = [
  'Low energy',
  'Ran out of time',
  'Not for me',
  'Tired !',
];
 
export const STAMP_PRESETS: PresetStamp[] = [
  'DID IT !',
  'COMPLETED',
  'HALF DONE AT LEAST',
  'MISSED',
  'STRAIGHT UP BS TODAY',
];
 
export function themeFromPreset(
  vibeId: VibePresetId,
  overrides?: Partial<ThemeConfig>
): ThemeConfig {
  const p = VIBE_PRESETS[vibeId] ?? VIBE_PRESETS.classic;
  return {
    mode: 'preset',
    vibe: p.id,
    backdropType: p.backdropType,
    backdropSolid: p.backdropSolid,
    backdropGradA: p.backdropGradA,
    backdropGradB: p.backdropGradB,
    backdropAngle: p.backdropAngle,
    paper: p.paper,
    ink: p.ink,
    accent: p.accent,
    glassEnabled: overrides?.glassEnabled ?? false,
    glassBlur: overrides?.glassBlur ?? 8,
    glassOpacity: overrides?.glassOpacity ?? 0.82,
    edge: overrides?.edge ?? 'serrated',
    font: overrides?.font ?? 'mono',
    grain: overrides?.grain ?? true,
  };
}
 
export const DEFAULT_THEME: ThemeConfig = themeFromPreset('classic');
 
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 17, g: 17, b: 19 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}
 
export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56;
}
 
export function shiftColor(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(r + amount);
  const ng = clamp(g + amount);
  const nb = clamp(b + amount);
  return `#${[nr, ng, nb].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
 
export function computeBackdropCss(theme: ThemeConfig): string {
  if (theme.backdropType === 'gradient') {
    return `linear-gradient(${theme.backdropAngle}deg, ${theme.backdropGradA} 0%, ${theme.backdropGradB} 100%)`;
  }
  return theme.backdropSolid;
}
 
export function getStampContrastColor(
  paperHex: string,
  accentHex: string
): string {
  const lightPaper = isLightColor(paperHex);
  const lightAccent = isLightColor(accentHex);
 
  if (lightPaper && lightAccent) {
    return shiftColor(accentHex, -70);
  }
  if (!lightPaper && !lightAccent) {
    return shiftColor(accentHex, 85);
  }
  return accentHex;
}
 
export function resolveStampInk(theme: ThemeConfig): string {
  switch (theme.stampInk) {
    case 'auto':
      return getStampContrastColor(theme.paper, theme.accent);
    case 'red':
      return '#DC2626';
    case 'black':
      return '#111113';
    default:
      return theme.accent;
  }
}
 
export function getVerdictLine(
  claims: ClaimItem[],
  sideQuestsCount: number
): string {
  const done = claims.filter((c) => c.status === 'done').length;
  if (claims.length === 0 && sideQuestsCount === 0) {
    return 'Blank tape. Zero alibis.';
  }
  if (claims.length > 0 && done === claims.length) {
    return 'Called the shot. Collected in full.';
  }
  if (sideQuestsCount > done) return 'Off-script side quest run.';
  if (done === 0) return 'Rough pass. Roll the leftovers.';
  return 'Partial hit. Reality still counts.';
}
 
/** Falls back to grey when the accent would vanish into the background. */
function getUiAccent(accentHex: string, bgHex: string): string {
  const luminance = (hex: string): number => {
    const { r, g, b } = hexToRgb(hex);
    const [lr, lg, lb] = [r, g, b].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  };
  const [hi, lo] = [luminance(accentHex), luminance(bgHex)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05) < 3 ? '#71717A' : accentHex;
}
 
export function applyThemeCssVars(theme: ThemeConfig): void {
  const fontObj = FONT_STYLES.find((f) => f.id === theme.font) ?? FONT_STYLES[0];
  const root = document.documentElement;
 
  const baseBgHex =
    theme.backdropType === 'gradient' ? theme.backdropGradA : theme.backdropSolid;
  const lightBg = isLightColor(baseBgHex);
  const lightPaper = isLightColor(theme.paper);
 
  const uiSurface = lightBg
    ? shiftColor('#FFFFFF', -3)
    : shiftColor(baseBgHex, 10);
  const uiSurfaceAlt = lightBg
    ? shiftColor('#F6F4FA', -6)
    : shiftColor(baseBgHex, 20);
  const uiText = lightBg ? '#18181B' : '#F5F4EF';
  const uiMuted = lightBg ? '#52525B' : '#A1A1AA';
  const uiBorder = lightBg
    ? 'rgba(24, 24, 27, 0.14)'
    : 'rgba(255, 255, 255, 0.13)';
 
  const { r: pr, g: pg, b: pb } = hexToRgb(theme.paper);
  const { r: ir, g: ig, b: ib } = hexToRgb(theme.ink);
 
  const paperSurface = theme.glassEnabled
    ? `rgba(${pr}, ${pg}, ${pb}, ${theme.glassOpacity})`
    : theme.paper;
  const inkMuted = `rgba(${ir}, ${ig}, ${ib}, 0.62)`;
  const paperBorder = lightPaper
    ? `rgba(${ir}, ${ig}, ${ib}, 0.18)`
    : `rgba(${ir}, ${ig}, ${ib}, 0.22)`;
  const stampColor = getStampContrastColor(theme.paper, theme.accent);
 
  root.style.setProperty('--stub-backdrop', computeBackdropCss(theme));
  root.style.setProperty('--stub-backdrop-base', baseBgHex);
  root.style.setProperty('--stub-ui-surface', uiSurface);
  root.style.setProperty('--stub-ui-surface-alt', uiSurfaceAlt);
  root.style.setProperty('--stub-ui-text', uiText);
  root.style.setProperty('--stub-ui-muted', uiMuted);
  root.style.setProperty('--stub-ui-border', uiBorder);
 
  root.style.setProperty('--stub-paper', paperSurface);
  root.style.setProperty('--stub-paper-solid', theme.paper);
  root.style.setProperty('--stub-ink', theme.ink);
  root.style.setProperty('--stub-ink-muted', inkMuted);
  root.style.setProperty('--stub-paper-border', paperBorder);
  root.style.setProperty('--stub-accent', getUiAccent(theme.accent, baseBgHex));
  root.style.setProperty('--stub-paper-accent', theme.accent);
  root.style.setProperty('--stub-stamp-ink', stampColor);
  root.style.setProperty('--stub-font-family', fontObj.stack);
 
  root.style.setProperty(
    '--stub-glass-blur',
    theme.glassEnabled ? `${theme.glassBlur}px` : '0px'
  );
 
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', baseBgHex);
  }
}
 
export function computeHonestyRate(claims: ClaimItem[]): number {
  if (claims.length === 0) return 0;
  const completed = claims.filter((c) => c.status === 'done').length;
  return Math.round((completed / claims.length) * 100);
}
 
export function suggestStamp(
  honestyRate: number,
  sideQuestsCount: number,
  claimsCount: number
): SuggestedStamp {
  if (claimsCount === 0) return sideQuestsCount > 0 ? 'OFF-PLAN' : 'PARTIAL';
  if (honestyRate === 100) return 'COMPLETE';
  if (sideQuestsCount >= 2 && honestyRate < 60) return 'OFF-PLAN';
  if (honestyRate === 0) return 'UNFINISHED';
  if (honestyRate >= 50) return 'PARTIAL';
  return sideQuestsCount > 0 ? 'OFF-PLAN' : 'UNFINISHED';
}
 
export function defaultPersonalNote(
  honestyRate: number,
  sideQuestsCount: number,
  claimsCount: number
): string {
  if (claimsCount === 0 && sideQuestsCount === 0) {
    return 'Nothing claimed yet.';
  }
  if (claimsCount === 0 && sideQuestsCount > 0) {
    return 'Off-plan work completed.';
  }
  if (honestyRate === 100 && sideQuestsCount === 0) {
    return 'All commitments met.';
  }
  if (honestyRate === 100 && sideQuestsCount > 0) {
    return 'All commitments met, plus unplanned work.';
  }
  if (honestyRate >= 50) {
    return 'Partial completion.';
  }
  if (sideQuestsCount > 0) {
    return 'Day shifted toward unplanned work.';
  }
  return 'Unfinished day.';
}
 
