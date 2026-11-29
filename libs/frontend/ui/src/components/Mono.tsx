import Typography, { type TypographyProps } from '@mui/material/Typography';
import { fontFamilies } from '../theme/tokens.js';

export function Mono({ sx, ...props }: TypographyProps) {
  return (
    <Typography
      component="span"
      variant="body2"
      {...props}
      sx={[
        { fontFamily: fontFamilies.mono, fontSize: '0.8125rem' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}
