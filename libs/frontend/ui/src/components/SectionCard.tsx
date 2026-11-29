import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useId, type ReactNode } from 'react';
import { IconChip } from './IconChip.js';

export interface SectionCardProps {
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
}

export function SectionCard({
  title,
  description,
  icon,
  action,
  children,
  flush = false,
}: SectionCardProps) {
  const headingId = useId();
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-labelledby={title ? headingId : undefined}
      sx={{ overflow: 'hidden', minWidth: 0, display: 'flex', flexDirection: 'column' }}
    >
      {(title || action) && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            flexWrap: 'wrap',
            px: 2.5,
            pt: 2,
            pb: flush ? 2 : 0,
            ...(flush && { borderBottom: 1, borderColor: 'divider' }),
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            {icon && <IconChip icon={icon} size={30} />}
            <Box sx={{ minWidth: 0 }}>
              {title && (
                <Typography id={headingId} variant="h2" component="h2">
                  {title}
                </Typography>
              )}
              {description && (
                <Typography variant="caption" color="text.secondary" component="p">
                  {description}
                </Typography>
              )}
            </Box>
          </Box>
          {action}
        </Box>
      )}
      <Box sx={flush ? { flexGrow: 1 } : { p: 2.5, flexGrow: 1 }}>{children}</Box>
    </Paper>
  );
}
