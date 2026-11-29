import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Gauge, gaugeClasses } from '@mui/x-charts/Gauge';
import type { MonitorStatus } from '@shm/shared';
import { formatUptime } from '../format/format.js';

export interface UptimeGaugeProps {
  percent: number | null;
  caption: string;
  size?: number;
}

export const UPTIME_TARGET = 99.9;

function toneFor(percent: number | null): MonitorStatus {
  if (percent === null) return 'paused';
  if (percent >= UPTIME_TARGET) return 'up';
  if (percent >= 99) return 'pending';
  return 'down';
}

const TONE_LABEL: Record<MonitorStatus, string> = {
  up: 'Meets the 99.9% target',
  pending: 'Below the 99.9% target',
  down: 'Below 99%',
  paused: 'No checks yet',
};

export function UptimeGauge({ percent, caption, size = 180 }: UptimeGaugeProps) {
  const tone = toneFor(percent);
  const text = formatUptime(percent);
  return (
    <Box
      component="figure"
      sx={{ m: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      aria-label={`Uptime ${text}. ${TONE_LABEL[tone]}.`}
    >
      <Box sx={{ width: size, height: size * 0.72, position: 'relative' }} aria-hidden>
        <Gauge
          width={size}
          height={size * 0.72}
          value={percent ?? 0}
          startAngle={-110}
          endAngle={110}
          innerRadius="78%"
          cornerRadius="50%"
          text=""
          skipAnimation
          sx={(theme) => ({
            [`& .${gaugeClasses.valueArc}`]: { fill: theme.vars.palette.status[tone].solid },
            [`& .${gaugeClasses.referenceArc}`]: { fill: theme.vars.palette.background.subtle },
          })}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            pb: 0.5,
          }}
        >
          <Typography
            sx={{
              fontSize: '1.625rem',
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
            }}
          >
            {text}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {caption}
          </Typography>
        </Box>
      </Box>
      <Typography
        component="figcaption"
        variant="caption"
        sx={(theme) => ({ mt: 1, fontWeight: 600, color: theme.vars.palette.status[tone].main })}
      >
        {TONE_LABEL[tone]}
      </Typography>
    </Box>
  );
}
