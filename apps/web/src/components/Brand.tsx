import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        borderRadius: '10px',
        bgcolor: 'primary.main',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 24 24" fill="none">
        <path
          d="M2 13h4l2.5-6 3.5 11 2.5-7 1.5 2H22"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ color: 'var(--mui-palette-primary-contrastText)' }}
        />
      </svg>
    </Box>
  );
}

export function Brand() {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
      <BrandMark />
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{ fontWeight: 800, fontSize: '0.9375rem', lineHeight: 1.2, letterSpacing: '-0.01em' }}
          noWrap
        >
          Self-Hosted
        </Typography>
        <Typography
          sx={{ fontWeight: 600, fontSize: '0.75rem', lineHeight: 1.2, color: 'text.secondary' }}
          noWrap
        >
          Monitoring
        </Typography>
      </Box>
    </Box>
  );
}
