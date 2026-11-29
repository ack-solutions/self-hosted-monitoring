import { keyframes } from '@emotion/react';
import Box from '@mui/material/Box';
import type { Incident } from '@shm/shared';

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`;

export function IncidentStatus({
  incident,
}: {
  incident: Pick<Incident, 'resolvedAt' | 'resolution'>;
}) {
  const open = incident.resolvedAt === null;
  const tone = open ? 'down' : incident.resolution === 'monitor_paused' ? 'paused' : 'up';
  const label = open ? 'Ongoing' : tone === 'paused' ? 'Closed (paused)' : 'Resolved';
  return (
    <Box
      component="span"
      sx={(theme) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1,
        py: 0.25,
        borderRadius: 999,
        fontSize: '0.75rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: theme.vars.palette.status[tone].main,
        backgroundColor: theme.vars.palette.status[tone].surface,
      })}
    >
      <Box
        component="span"
        aria-hidden
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: 'currentColor',
          ...(open && { animation: `${pulse} 2s ease-in-out infinite` }),
        }}
      />
      {label}
    </Box>
  );
}
