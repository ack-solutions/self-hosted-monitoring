import Box from '@mui/material/Box';
import type { MonitorStatus } from '@shm/shared';
import type { ReactNode } from 'react';
import { radii } from '../theme/tokens.js';

export type ChipTone = MonitorStatus | 'accent';

export interface IconChipProps {
  icon: ReactNode;
  tone?: ChipTone;
  size?: number;
}

export function IconChip({ icon, tone = 'accent', size = 34 }: IconChipProps) {
  return (
    <Box
      aria-hidden
      sx={(theme) => {
        const palette =
          tone === 'accent' ? theme.vars.palette.accent : theme.vars.palette.status[tone];
        return {
          width: size,
          height: size,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          borderRadius: `${radii.chip + 2}px`,
          color: palette.main,
          backgroundColor: palette.surface,
          '& svg': { fontSize: Math.round(size * 0.53) },
        };
      }}
    >
      {icon}
    </Box>
  );
}
