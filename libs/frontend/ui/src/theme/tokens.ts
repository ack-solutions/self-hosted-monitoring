import type { MonitorStatus } from '@shm/shared';

export interface StatusTone {
  main: string;
  surface: string;
  solid: string;
}

export type StatusPalette = Record<MonitorStatus, StatusTone>;

export interface AccentTone {
  main: string;
  surface: string;
}

export const lightTokens = {
  primary: '#3656D8',
  primaryHover: '#2944B8',
  primarySurface: '#ECF0FF',
  background: '#F4F6FA',
  paper: '#FFFFFF',
  paperAlt: '#F8F9FC',
  border: '#E5E8EF',
  textPrimary: '#121826',
  textSecondary: '#5A6478',
  textDisabled: '#8A93A5',
  cardShadow: '0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.03)',
  status: {
    up: { main: '#16703F', surface: '#E5F3EB', solid: '#22A05B' },
    down: { main: '#B42318', surface: '#FCEAE8', solid: '#E5483B' },
    pending: { main: '#8F4F00', surface: '#FFF2DB', solid: '#E39B1B' },
    paused: { main: '#4A5260', surface: '#ECEEF2', solid: '#8E96A4' },
  } satisfies StatusPalette,
};

export const darkTokens: typeof lightTokens = {
  primary: '#8EA2FF',
  primaryHover: '#AAB9FF',
  primarySurface: 'rgba(142, 162, 255, 0.14)',
  background: '#0B0F17',
  paper: '#121826',
  paperAlt: '#182030',
  border: '#242D3D',
  textPrimary: '#E8ECF3',
  textSecondary: '#9AA4B5',
  textDisabled: '#687286',
  cardShadow: 'none',
  status: {
    up: { main: '#5DD891', surface: 'rgba(93, 216, 145, 0.12)', solid: '#3DBE74' },
    down: { main: '#FF8A80', surface: 'rgba(255, 138, 128, 0.12)', solid: '#F0645A' },
    pending: { main: '#F7C15C', surface: 'rgba(247, 193, 92, 0.12)', solid: '#E3A630' },
    paused: { main: '#A9B1BE', surface: 'rgba(169, 177, 190, 0.12)', solid: '#7D8694' },
  },
};

export const fontFamilies = {
  sans: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  mono: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

export const radii = {
  card: 14,
  control: 10,
  chip: 8,
  pill: 999,
};
