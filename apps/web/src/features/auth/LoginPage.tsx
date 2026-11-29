import { zodResolver } from '@hookform/resolvers/zod';
import InsightsRounded from '@mui/icons-material/InsightsRounded';
import MonitorHeartRounded from '@mui/icons-material/MonitorHeartRounded';
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ApiError, useLogin, useSession } from '@shm/data-access';
import { useColorScheme } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { BrandMark } from '../../components/Brand.js';
import { FullPageSpinner } from './RequireAuth.js';

const FEATURES = [
  {
    title: 'Checks on your schedule',
    description: 'HTTP and HTTPS endpoints checked every 30 seconds or more.',
    icon: <MonitorHeartRounded fontSize="small" />,
  },
  {
    title: 'Incidents opened automatically',
    description: 'Each outage is recorded with its cause and duration.',
    icon: <ReportProblemRounded fontSize="small" />,
  },
  {
    title: 'Clear uptime and response times',
    description: 'See trends for the last day, week or month.',
    icon: <InsightsRounded fontSize="small" />,
  },
];

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});
type FormValues = z.infer<typeof schema>;

function safeRedirect(from: unknown): string {
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';
}

export function LoginPage() {
  const session = useSession();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const { setMode } = useColorScheme();
  const redirectTo = safeRedirect((location.state as { from?: unknown } | null)?.from);
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (session.isPending) return <FullPageSpinner />;
  if (session.data) return <Navigate to={redirectTo} replace />;

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (result) => {
        setMode(result.user.themePreference);
        void navigate(redirectTo, { replace: true });
      },
    }),
  );

  const errorMessage =
    login.error instanceof ApiError
      ? login.error.status === 429
        ? 'Too many sign-in attempts. Please wait a minute and try again.'
        : login.error.message
      : login.error
        ? 'Could not sign in. Please try again.'
        : null;

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
        bgcolor: 'background.default',
      }}
    >
      <Box
        sx={(theme) => ({
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: '#FFFFFF',
          backgroundColor: '#1D2B6B',
          ...theme.applyStyles('dark', { backgroundColor: '#121A3D' }),
        })}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <BrandMark size={36} />
          <Typography sx={{ fontWeight: 800, fontSize: '1.0625rem' }}>
            Self-Hosted Monitoring
          </Typography>
        </Box>
        <Box sx={{ maxWidth: 440 }}>
          <Typography
            component="p"
            sx={{
              fontSize: '2rem',
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              mb: 2,
            }}
          >
            Know when your services go down, and for how long.
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}>
            {FEATURES.map((feature) => (
              <Box component="li" key={feature.title} sx={{ display: 'flex', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '10px',
                    display: 'grid',
                    placeItems: 'center',
                    backgroundColor: 'rgba(255, 255, 255, 0.12)',
                    flexShrink: 0,
                  }}
                >
                  {feature.icon}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem' }}>
                    {feature.title}
                  </Typography>
                  <Typography sx={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.78)' }}>
                    {feature.description}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
        <Typography sx={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.7)' }}>
          Runs on your own infrastructure.
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', placeItems: 'center', px: 2, py: 4 }}>
        <Box sx={{ width: '100%', maxWidth: 400 }}>
          <Box
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              gap: 1.5,
              mb: 3,
              justifyContent: 'center',
            }}
          >
            <BrandMark size={36} />
            <Typography sx={{ fontWeight: 800, fontSize: '1.0625rem' }}>
              Self-Hosted Monitoring
            </Typography>
          </Box>
          <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h1" sx={{ mb: 0.5 }}>
              Sign in
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Use your administrator account to continue.
            </Typography>
            <Box
              component="form"
              noValidate
              onSubmit={onSubmit}
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {errorMessage && (
                <Alert severity="error" role="alert">
                  {errorMessage}
                </Alert>
              )}
              <TextField
                label="Email"
                type="email"
                autoComplete="username"
                autoFocus
                {...register('email')}
                error={!!formState.errors.email}
                helperText={formState.errors.email?.message}
              />
              <TextField
                label="Password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                error={!!formState.errors.password}
                helperText={formState.errors.password?.message}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                loading={login.isPending}
                sx={{ mt: 1 }}
              >
                Sign in
              </Button>
            </Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
