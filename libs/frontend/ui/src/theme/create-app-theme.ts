import type { ElementType } from 'react';
import { createTheme, type Theme } from '@mui/material/styles';
import type {} from '@mui/material/themeCssVarsAugmentation';
import type {} from '@mui/x-charts/themeAugmentation';
import {
  darkTokens,
  fontFamilies,
  lightTokens,
  radii,
  type AccentTone,
  type StatusPalette,
} from './tokens.js';

declare module '@mui/material/styles' {
  interface Palette {
    status: StatusPalette;
    accent: AccentTone;
    cardShadow: string;
  }
  interface PaletteOptions {
    status?: StatusPalette;
    accent?: AccentTone;
    cardShadow?: string;
  }
  interface TypeBackground {
    subtle: string;
  }
}

type Tokens = typeof lightTokens;

function paletteFor(t: Tokens, mode: 'light' | 'dark') {
  return {
    mode,
    primary: {
      main: t.primary,
      dark: t.primaryHover,
      contrastText: mode === 'light' ? '#FFFFFF' : '#0B0F17',
    },
    error: { main: t.status.down.main },
    warning: { main: t.status.pending.main },
    success: { main: t.status.up.main },
    background: { default: t.background, paper: t.paper, subtle: t.paperAlt },
    divider: t.border,
    text: { primary: t.textPrimary, secondary: t.textSecondary, disabled: t.textDisabled },
    status: t.status,
    accent: { main: t.primary, surface: t.primarySurface },
    cardShadow: t.cardShadow,
  };
}

export function createAppTheme(linkComponent?: ElementType): Theme {
  return createTheme({
    cssVariables: { colorSchemeSelector: 'data' },
    colorSchemes: {
      light: { palette: paletteFor(lightTokens, 'light') },
      dark: { palette: paletteFor(darkTokens, 'dark') },
    },
    shape: { borderRadius: radii.control },
    typography: {
      fontFamily: fontFamilies.sans,
      htmlFontSize: 16,
      fontSize: 14,
      h1: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.015em' },
      h2: { fontSize: '1rem', fontWeight: 700, lineHeight: 1.4, letterSpacing: '-0.005em' },
      h3: { fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.4 },
      subtitle1: { fontSize: '0.9375rem', fontWeight: 600 },
      subtitle2: { fontSize: '0.8125rem', fontWeight: 600 },
      body1: { fontSize: '0.9375rem', lineHeight: 1.55 },
      body2: { fontSize: '0.875rem', lineHeight: 1.5 },
      caption: { fontSize: '0.75rem', lineHeight: 1.45 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
      overline: {
        fontSize: '0.6875rem',
        fontWeight: 700,
        letterSpacing: '0.08em',
        lineHeight: 1.6,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { fontFeatureSettings: '"tnum" 1, "cv11" 1' },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              transitionDuration: '0.01ms !important',
            },
          },
        },
      },
      MuiButtonBase: { defaultProps: linkComponent ? { LinkComponent: linkComponent } : {} },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: ({ theme }) => ({
            minHeight: 38,
            borderRadius: radii.control,
            paddingInline: 14,
            [theme.breakpoints.down('md')]: { minHeight: 44 },
          }),
          outlined: ({ theme }) => ({
            borderColor: theme.vars.palette.divider,
            backgroundColor: theme.vars.palette.background.paper,
            '&:hover': {
              borderColor: theme.vars.palette.text.disabled,
              backgroundColor: theme.vars.palette.background.subtle,
            },
          }),
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: radii.control,
            [theme.breakpoints.down('md')]: { minWidth: 44, minHeight: 44 },
          }),
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: ({ theme }) => ({
            borderColor: theme.vars.palette.divider,
            borderRadius: radii.card,
            boxShadow: theme.vars.palette.cardShadow,
          }),
        },
      },
      MuiCard: { defaultProps: { variant: 'outlined' } },
      MuiAppBar: { defaultProps: { elevation: 0, color: 'inherit' } },
      MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
      MuiSelect: { defaultProps: { size: 'small' } },
      MuiFormControl: { defaultProps: { size: 'small' } },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: radii.control,
            backgroundColor: theme.vars.palette.background.paper,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: theme.vars.palette.divider },
            [theme.breakpoints.down('md')]: { minHeight: 44 },
          }),
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: ({ theme }) => ({ borderColor: theme.vars.palette.divider, padding: '12px 16px' }),
          head: ({ theme }) => ({
            fontSize: '0.75rem',
            fontWeight: 600,
            color: theme.vars.palette.text.secondary,
            backgroundColor: theme.vars.palette.background.subtle,
            whiteSpace: 'nowrap',
          }),
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: ({ theme }) => ({
            '&:last-of-type td': { borderBottom: 0 },
            '&.MuiTableRow-hover:hover': { backgroundColor: theme.vars.palette.background.subtle },
          }),
        },
      },
      MuiTablePagination: {
        styleOverrides: {
          root: ({ theme }) => ({ borderTop: `1px solid ${theme.vars.palette.divider}` }),
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: { minHeight: 44 },
          indicator: ({ theme }) => ({
            height: 2,
            borderRadius: 2,
            backgroundColor: theme.vars.palette.primary.main,
          }),
        },
      },
      MuiTab: {
        styleOverrides: {
          root: ({ theme }) => ({
            minHeight: 44,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.875rem',
            color: theme.vars.palette.text.secondary,
            '&.Mui-selected': { color: theme.vars.palette.text.primary },
          }),
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            textTransform: 'none',
            fontWeight: 600,
            border: 0,
            borderRadius: `${radii.chip}px !important`,
            color: theme.vars.palette.text.secondary,
            '&.Mui-selected, &.Mui-selected:hover': {
              color: theme.vars.palette.text.primary,
              backgroundColor: theme.vars.palette.background.paper,
              boxShadow: '0 1px 2px rgba(16, 24, 40, 0.08)',
            },
          }),
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: 3,
            gap: 2,
            borderRadius: radii.control,
            backgroundColor: theme.vars.palette.background.subtle,
            border: `1px solid ${theme.vars.palette.divider}`,
          }),
        },
      },
      MuiTooltip: { defaultProps: { arrow: true } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: radii.chip } } },
      MuiListItemButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: radii.control,
            minHeight: 40,
            color: theme.vars.palette.text.secondary,
            '&:hover': {
              backgroundColor: theme.vars.palette.background.subtle,
              color: theme.vars.palette.text.primary,
            },
            '&.Mui-selected, &.Mui-selected:hover': {
              backgroundColor: theme.vars.palette.accent.surface,
              color: theme.vars.palette.primary.main,
            },
            '&.Mui-selected .MuiListItemIcon-root': { color: theme.vars.palette.primary.main },
          }),
        },
      },
      MuiListItemIcon: { styleOverrides: { root: { color: 'inherit', minWidth: 36 } } },
      MuiMenu: {
        styleOverrides: {
          paper: ({ theme }) => ({
            borderRadius: radii.control,
            border: `1px solid ${theme.vars.palette.divider}`,
            boxShadow: '0 12px 32px rgba(16, 24, 40, 0.12)',
          }),
        },
      },
      MuiDialog: {
        defaultProps: { fullWidth: true, maxWidth: 'xs' },
        styleOverrides: { paper: { borderRadius: radii.card } },
      },
      MuiAlert: { styleOverrides: { root: { borderRadius: radii.control, alignItems: 'center' } } },
      MuiLink: {
        defaultProps: {
          underline: 'hover',
          ...(linkComponent ? { component: linkComponent } : {}),
        },
      },
      MuiChartsAxis: {
        styleOverrides: {
          root: ({ theme }) => ({
            '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { stroke: theme.vars.palette.divider },
            '& .MuiChartsAxis-tickLabel': { fill: theme.vars.palette.text.secondary, fontSize: 11 },
          }),
        },
      },
      MuiChartsGrid: {
        styleOverrides: {
          line: ({ theme }) => ({ stroke: theme.vars.palette.divider, strokeDasharray: '4 4' }),
        },
      },
    },
  });
}
