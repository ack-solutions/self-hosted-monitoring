import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { IconChip, type ChipTone } from './IconChip.js';

export interface TimelineItem {
  id: string;
  icon: ReactNode;
  tone: ChipTone;
  title: ReactNode;
  description?: ReactNode;
  time: string;
  timeLabel: string;
}

export function ActivityTimeline({
  items,
  ariaLabel,
}: {
  items: TimelineItem[];
  ariaLabel: string;
}) {
  return (
    <Box component="ol" aria-label={ariaLabel} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {items.map((item, index) => (
        <Box
          component="li"
          key={item.id}
          sx={{
            display: 'flex',
            gap: 1.5,
            position: 'relative',
            pb: index === items.length - 1 ? 0 : 2,
          }}
        >
          {index < items.length - 1 && (
            <Box
              aria-hidden
              sx={(theme) => ({
                position: 'absolute',
                left: 14,
                top: 32,
                bottom: 0,
                width: '2px',
                borderRadius: 1,
                backgroundColor: theme.vars.palette.divider,
              })}
            />
          )}
          <IconChip icon={item.icon} tone={item.tone} size={30} />
          <Box sx={{ minWidth: 0, flexGrow: 1, pt: 0.25 }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 1,
                alignItems: 'baseline',
              }}
            >
              <Typography
                variant="body2"
                sx={{ fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}
              >
                {item.title}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                component="time"
                dateTime={item.time}
                sx={{ flexShrink: 0 }}
              >
                {item.timeLabel}
              </Typography>
            </Box>
            {item.description && (
              <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.25 }}>
                {item.description}
              </Typography>
            )}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
