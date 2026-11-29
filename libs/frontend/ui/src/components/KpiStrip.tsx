import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { IconChip, type ChipTone } from './IconChip.js';

export interface KpiItem {
  key: string;
  label: string;
  value: ReactNode;
  caption?: ReactNode;
  icon: ReactNode;
  tone?: ChipTone;
  href?: string;
  valueVariant?: 'number' | 'text';
}

export interface KpiStripProps {
  items: KpiItem[];
  loading?: boolean;
  columns?: { xs?: number; sm?: number; md?: number; lg?: number };
  ariaLabel?: string;
}

function KpiContent({ item }: { item: KpiItem }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        p: 2,
        height: '100%',
        width: '100%',
        textAlign: 'left',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
        <IconChip icon={item.icon} tone={item.tone} size={30} />
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontWeight: 600, lineHeight: 1.3 }}
        >
          {item.label}
        </Typography>
      </Box>
      <Typography
        component="p"
        sx={
          item.valueVariant === 'text'
            ? { fontSize: { xs: '1.0625rem', sm: '1.1875rem' }, fontWeight: 700, lineHeight: 1.3 }
            : {
                fontSize: { xs: '1.5rem', sm: '1.75rem' },
                fontWeight: 700,
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
              }
        }
      >
        {item.value}
      </Typography>
      {item.caption && (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 'auto' }}>
          {item.caption}
        </Typography>
      )}
    </Box>
  );
}

export function KpiStrip({ items, loading = false, columns, ariaLabel }: KpiStripProps) {
  const cols = { xs: 2, sm: Math.min(items.length, 3), lg: items.length, ...columns };
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={ariaLabel}
      sx={{ overflow: 'hidden' }}
    >
      <Box
        component="ul"
        sx={(theme) => ({
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'grid',
          gridTemplateColumns: Object.fromEntries(
            Object.entries(cols).map(([bp, n]) => [bp, `repeat(${n}, minmax(0, 1fr))`]),
          ),
          marginRight: '-1px',
          marginBottom: '-1px',
          '& > li': {
            minWidth: 0,
            borderRight: `1px solid ${theme.vars.palette.divider}`,
            borderBottom: `1px solid ${theme.vars.palette.divider}`,
          },
        })}
      >
        {items.map((item) => (
          <li key={item.key}>
            {loading ? (
              <Box sx={{ p: 2 }}>
                <Skeleton width="60%" />
                <Skeleton width="40%" height={40} />
              </Box>
            ) : item.href ? (
              <ButtonBase
                href={item.href}
                sx={(theme) => ({
                  width: '100%',
                  height: '100%',
                  '&:hover': { backgroundColor: theme.vars.palette.background.subtle },
                })}
              >
                <KpiContent item={item} />
              </ButtonBase>
            ) : (
              <KpiContent item={item} />
            )}
          </li>
        ))}
      </Box>
    </Paper>
  );
}
