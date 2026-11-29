import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { MonitorStatsBucket } from '@shm/shared';
import { formatDateTime } from '../format/format.js';

type BarState = 'up' | 'down' | 'partial' | 'none';

function stateOf(bucket: MonitorStatsBucket): BarState {
  if (bucket.upChecks === 0 && bucket.downChecks === 0) return 'none';
  if (bucket.downChecks === 0) return 'up';
  if (bucket.upChecks === 0) return 'down';
  return 'partial';
}

const LABEL: Record<BarState, string> = {
  up: 'All checks up',
  down: 'All checks down',
  partial: 'Some checks failed',
  none: 'No checks',
};

export interface UptimeBarProps {
  buckets: MonitorStatsBucket[];
  summary: string;
}

export function UptimeBar({ buckets, summary }: UptimeBarProps) {
  return (
    <Box>
      <Box
        role="img"
        aria-label={summary}
        sx={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: 40 }}
      >
        {buckets.map((bucket) => {
          const state = stateOf(bucket);
          return (
            <Tooltip
              key={bucket.bucketStart}
              title={
                <>
                  <Typography variant="caption" component="div" sx={{ fontWeight: 600 }}>
                    {formatDateTime(bucket.bucketStart)}
                  </Typography>
                  <Typography variant="caption" component="div">
                    {LABEL[state]}
                    {state !== 'none' && ` · ${bucket.upChecks} up, ${bucket.downChecks} down`}
                  </Typography>
                </>
              }
              disableInteractive
            >
              <Box
                sx={(theme) => ({
                  flex: '1 1 0',
                  minWidth: 2,
                  borderRadius: '3px',
                  height: state === 'up' ? '70%' : state === 'none' ? '70%' : '100%',
                  backgroundColor:
                    state === 'up'
                      ? theme.vars.palette.status.up.solid
                      : state === 'down'
                        ? theme.vars.palette.status.down.solid
                        : state === 'partial'
                          ? theme.vars.palette.status.pending.solid
                          : 'transparent',
                  border: state === 'none' ? `1px dashed ${theme.vars.palette.divider}` : 'none',
                })}
              />
            </Tooltip>
          );
        })}
      </Box>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1 }} aria-hidden>
        {(['up', 'partial', 'down', 'none'] as BarState[]).map((state) => (
          <Box key={state} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box
              sx={(theme) => ({
                width: 10,
                height: 10,
                borderRadius: '2px',
                backgroundColor:
                  state === 'up'
                    ? theme.vars.palette.status.up.solid
                    : state === 'down'
                      ? theme.vars.palette.status.down.solid
                      : state === 'partial'
                        ? theme.vars.palette.status.pending.solid
                        : 'transparent',
                border:
                  state === 'none' ? `1px dashed ${theme.vars.palette.text.disabled}` : 'none',
              })}
            />
            <Typography variant="caption" color="text.secondary">
              {LABEL[state]}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
