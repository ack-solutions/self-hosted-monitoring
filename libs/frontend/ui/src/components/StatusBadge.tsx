import Box from '@mui/material/Box';
import type { MonitorStatus } from '@shm/shared';
import { STATUS_META } from '../theme/status.js';
import { radii } from '../theme/tokens.js';

export interface StatusBadgeProps {
  status: MonitorStatus;
  size?: 'small' | 'medium';
}

export function StatusBadge({ status, size = 'medium' }: StatusBadgeProps) {
  const { label, Icon } = STATUS_META[status];
  const small = size === 'small';
  return (
    <Box
      component="span"
      sx={(theme) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        px: small ? 0.75 : 1,
        height: small ? 22 : 26,
        borderRadius: `${radii.chip - 2}px`,
        fontSize: small ? '0.75rem' : '0.8125rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: theme.vars.palette.status[status].main,
        backgroundColor: theme.vars.palette.status[status].surface,
      })}
    >
      <Icon aria-hidden sx={{ fontSize: small ? 14 : 16 }} />
      {label}
    </Box>
  );
}
