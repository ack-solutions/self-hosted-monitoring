import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { PieChart } from '@mui/x-charts/PieChart';
import type { MonitorStatus } from '@shm/shared';
import { STATUS_DISPLAY_ORDER, STATUS_META } from '../theme/status.js';

export interface StatusDonutProps {
  counts: Record<MonitorStatus, number>;
  size?: number;
}

export function StatusDonut({ counts, size = 156 }: StatusDonutProps) {
  const theme = useTheme();
  const total = STATUS_DISPLAY_ORDER.reduce((sum, status) => sum + counts[status], 0);
  const summary = STATUS_DISPLAY_ORDER.map(
    (s) => `${counts[s]} ${STATUS_META[s].label.toLowerCase()}`,
  ).join(', ');
  const data = STATUS_DISPLAY_ORDER.filter((s) => counts[s] > 0).map((s) => ({
    id: s,
    value: counts[s],
    label: STATUS_META[s].label,
    color: theme.palette.status[s].solid,
  }));

  return (
    <Box
      component="figure"
      aria-label={`${total} monitors: ${summary}.`}
      sx={{
        m: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 3,
        flexWrap: 'wrap',
        justifyContent: 'center',
      }}
    >
      <Box sx={{ position: 'relative', width: size, height: size }} aria-hidden>
        <PieChart
          width={size}
          height={size}
          hideLegend
          skipAnimation
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          series={[
            {
              data:
                data.length > 0 ? data : [{ id: 'empty', value: 1, color: theme.palette.divider }],
              innerRadius: size * 0.34,
              outerRadius: size / 2,
              paddingAngle: data.length > 1 ? 2 : 0,
              cornerRadius: 4,
            },
          ]}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
          }}
        >
          <Box>
            <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1 }}>
              {total}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              monitors
            </Typography>
          </Box>
        </Box>
      </Box>
      <Box
        component="ul"
        sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1, minWidth: 140 }}
      >
        {STATUS_DISPLAY_ORDER.map((status) => {
          const { label, Icon } = STATUS_META[status];
          return (
            <Box component="li" key={status} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Icon
                aria-hidden
                sx={(t) => ({ fontSize: 16, color: t.vars.palette.status[status].main })}
              />
              <Typography variant="body2" sx={{ flexGrow: 1 }}>
                {label}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {counts[status]}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
