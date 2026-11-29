import { zodResolver } from '@hookform/resolvers/zod';
import DarkModeRounded from '@mui/icons-material/DarkModeRounded';
import LightModeRounded from '@mui/icons-material/LightModeRounded';
import SettingsBrightnessRounded from '@mui/icons-material/SettingsBrightnessRounded';
import LockRounded from '@mui/icons-material/LockRounded';
import PaletteRounded from '@mui/icons-material/PaletteRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';
import Alert from '@mui/material/Alert';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import {
  ApiError,
  useChangePassword,
  useSession,
  useSettings,
  useUpdateProfile,
  useUpdateSettings,
} from '@shm/data-access';
import {
  MONITOR_LIMITS,
  PASSWORD_RULES,
  type AppSettings,
  type ThemePreference,
  type UserProfile,
} from '@shm/shared';
import { ErrorState, LoadingBlock, PageHeader, SectionCard } from '@shm/ui';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useNotify } from '../../app/use-notify.js';
import { useThemePreference } from '../../app/theme-preference.js';
import { useUrlState } from '../../components/url-state.js';

function errorText(error: unknown, fallback: string): string | null {
  if (!error) return null;
  if (error instanceof ApiError && error.status !== 0) {
    return error.details.length > 0 ? `${error.message} ${error.details.join(' ')}` : error.message;
  }
  return fallback;
}

function FormActions({ children }: { children: ReactNode }) {
  return <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>{children}</Box>;
}

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100, 'Use 100 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .email('Enter a valid email address.'),
});

function ProfileForm({ user }: { user: UserProfile }) {
  const notify = useNotify();
  const update = useUpdateProfile();
  const { register, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  });
  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => {
        reset({ name: saved.name, email: saved.email });
        notify('Your profile has been saved.');
      },
    }),
  );
  const message = errorText(update.error, 'Could not save your profile. Please try again.');
  return (
    <SectionCard
      title="Profile"
      description="Your name and the email address you use to sign in."
      icon={<PersonRounded />}
    >
      <Box component="form" noValidate onSubmit={onSubmit}>
        {message && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField
            label="Name"
            autoComplete="name"
            {...register('name')}
            error={!!formState.errors.name}
            helperText={formState.errors.name?.message}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            {...register('email')}
            error={!!formState.errors.email}
            helperText={formState.errors.email?.message}
          />
        </Box>
        <FormActions>
          <Button
            type="submit"
            variant="contained"
            loading={update.isPending}
            disabled={!formState.isDirty}
          >
            Save profile
          </Button>
        </FormActions>
      </Box>
    </SectionCard>
  );
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z
      .string()
      .min(PASSWORD_RULES.minLength, `Use at least ${PASSWORD_RULES.minLength} characters.`)
      .max(PASSWORD_RULES.maxLength, `Use ${PASSWORD_RULES.maxLength} characters or fewer.`),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The passwords do not match.',
  });

function PasswordForm() {
  const notify = useNotify();
  const change = useChangePassword();
  const { register, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const onSubmit = handleSubmit(({ currentPassword, newPassword }) =>
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          reset();
          notify('Your password has been changed. Other sessions have been signed out.');
        },
      },
    ),
  );
  const message = errorText(change.error, 'Could not change your password. Please try again.');
  const e = formState.errors;
  return (
    <SectionCard
      title="Password"
      description="Changing your password signs out all your other sessions."
      icon={<LockRounded />}
    >
      <Box component="form" noValidate onSubmit={onSubmit}>
        {message && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}
        <Box
          sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}
        >
          <TextField
            label="Current password"
            type="password"
            autoComplete="current-password"
            {...register('currentPassword')}
            error={!!e.currentPassword}
            helperText={e.currentPassword?.message}
          />
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            {...register('newPassword')}
            error={!!e.newPassword}
            helperText={
              e.newPassword?.message ?? `At least ${PASSWORD_RULES.minLength} characters.`
            }
          />
          <TextField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            error={!!e.confirmPassword}
            helperText={e.confirmPassword?.message}
          />
        </Box>
        <FormActions>
          <Button type="submit" variant="contained" loading={change.isPending}>
            Change password
          </Button>
        </FormActions>
      </Box>
    </SectionCard>
  );
}

function AppearanceSection() {
  const { preference, setPreference } = useThemePreference();
  const options: { value: ThemePreference; label: string; icon: ReactNode }[] = [
    { value: 'system', label: 'System', icon: <SettingsBrightnessRounded fontSize="small" /> },
    { value: 'light', label: 'Light', icon: <LightModeRounded fontSize="small" /> },
    { value: 'dark', label: 'Dark', icon: <DarkModeRounded fontSize="small" /> },
  ];
  return (
    <SectionCard
      title="Appearance"
      description="System follows the light or dark setting of your device."
      icon={<PaletteRounded />}
    >
      <ToggleButtonGroup
        exclusive
        value={preference}
        onChange={(_e, value: ThemePreference | null) => value && setPreference(value)}
        aria-label="Theme"
        sx={{ flexWrap: 'wrap' }}
      >
        {options.map((option) => (
          <ToggleButton
            key={option.value}
            value={option.value}
            sx={{ gap: 1, px: 2, textTransform: 'none' }}
          >
            {option.icon}
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </SectionCard>
  );
}

const L = MONITOR_LIMITS;
const defaultsSchema = z
  .object({
    defaultIntervalSeconds: z
      .number({ error: 'Enter a number.' })
      .int('Use a whole number.')
      .min(L.intervalMinSeconds, `Use at least ${L.intervalMinSeconds}.`)
      .max(L.intervalMaxSeconds, `Use at most ${L.intervalMaxSeconds.toLocaleString()}.`),
    defaultTimeoutMs: z
      .number({ error: 'Enter a number.' })
      .int('Use a whole number.')
      .min(L.timeoutMinMs, `Use at least ${L.timeoutMinMs.toLocaleString()}.`)
      .max(L.timeoutMaxMs, `Use at most ${L.timeoutMaxMs.toLocaleString()}.`),
    defaultExpectedStatus: z
      .number({ error: 'Enter a number.' })
      .int('Use a whole number.')
      .min(L.expectedStatusMin, `Use at least ${L.expectedStatusMin}.`)
      .max(L.expectedStatusMax, `Use at most ${L.expectedStatusMax}.`),
  })
  .refine((v) => v.defaultTimeoutMs < v.defaultIntervalSeconds * 1000, {
    path: ['defaultTimeoutMs'],
    message: 'The timeout must be shorter than the check interval.',
  });

function DefaultsForm({ settings }: { settings: AppSettings }) {
  const notify = useNotify();
  const update = useUpdateSettings();
  const { register, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(defaultsSchema),
    defaultValues: {
      defaultIntervalSeconds: settings.defaultIntervalSeconds,
      defaultTimeoutMs: settings.defaultTimeoutMs,
      defaultExpectedStatus: settings.defaultExpectedStatus,
    },
  });
  const asNumber = { setValueAs: (value: string) => (value === '' ? undefined : Number(value)) };
  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => {
        reset({
          defaultIntervalSeconds: saved.defaultIntervalSeconds,
          defaultTimeoutMs: saved.defaultTimeoutMs,
          defaultExpectedStatus: saved.defaultExpectedStatus,
        });
        notify('Monitor defaults have been saved.');
      },
    }),
  );
  const message = errorText(update.error, 'Could not save the defaults. Please try again.');
  const e = formState.errors;
  return (
    <SectionCard
      title="Monitor defaults"
      description="Pre-filled values for new monitors. Existing monitors are not changed."
      icon={<TuneRounded />}
    >
      <Box component="form" noValidate onSubmit={onSubmit}>
        {message && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}
        <Box
          sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}
        >
          <TextField
            label="Check interval (seconds)"
            type="number"
            {...register('defaultIntervalSeconds', asNumber)}
            error={!!e.defaultIntervalSeconds}
            helperText={e.defaultIntervalSeconds?.message}
          />
          <TextField
            label="Timeout (milliseconds)"
            type="number"
            {...register('defaultTimeoutMs', asNumber)}
            error={!!e.defaultTimeoutMs}
            helperText={e.defaultTimeoutMs?.message}
          />
          <TextField
            label="Expected status"
            type="number"
            {...register('defaultExpectedStatus', asNumber)}
            error={!!e.defaultExpectedStatus}
            helperText={e.defaultExpectedStatus?.message}
          />
        </Box>
        <FormActions>
          <Button
            type="submit"
            variant="contained"
            loading={update.isPending}
            disabled={!formState.isDirty}
          >
            Save defaults
          </Button>
        </FormActions>
      </Box>
    </SectionCard>
  );
}

const SECTIONS = [
  { value: 'profile', label: 'Profile', icon: <PersonRounded fontSize="small" /> },
  { value: 'password', label: 'Password', icon: <LockRounded fontSize="small" /> },
  { value: 'appearance', label: 'Appearance', icon: <PaletteRounded fontSize="small" /> },
  { value: 'defaults', label: 'Monitor defaults', icon: <TuneRounded fontSize="small" /> },
] as const;
type SectionValue = (typeof SECTIONS)[number]['value'];

export function SettingsPage() {
  const session = useSession();
  const settings = useSettings();
  const user = session.data?.user;
  const [url, setUrl] = useUrlState({ section: 'profile' });
  const section: SectionValue = SECTIONS.some((s) => s.value === url.section)
    ? (url.section as SectionValue)
    : 'profile';

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your account, appearance and the defaults for new monitors."
      />
      <Box
        sx={{
          display: { xs: 'block', md: 'none' },
          mb: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Tabs
          value={section}
          onChange={(_e, value: SectionValue) => setUrl({ section: value })}
          variant="scrollable"
          allowScrollButtonsMobile
          aria-label="Settings sections"
        >
          {SECTIONS.map((item) => (
            <Tab key={item.value} value={item.value} label={item.label} />
          ))}
        </Tabs>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '240px minmax(0, 1fr)' },
          alignItems: 'start',
          maxWidth: 1100,
        }}
      >
        <Paper
          variant="outlined"
          sx={{ p: 1, display: { xs: 'none', md: 'block' }, position: 'sticky', top: 88 }}
        >
          {user && (
            <Box sx={{ px: 1.5, py: 1.25, mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                {user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap component="p">
                {user.email}
              </Typography>
            </Box>
          )}
          <List
            component="nav"
            aria-label="Settings sections"
            disablePadding
            sx={{ display: 'grid', gap: 0.5 }}
          >
            {SECTIONS.map((item) => (
              <ListItemButton
                key={item.value}
                selected={section === item.value}
                aria-current={section === item.value ? 'page' : undefined}
                onClick={() => setUrl({ section: item.value })}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '0.875rem' } } }}
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>
        <Box sx={{ minWidth: 0 }}>
          {section === 'profile' &&
            (user ? <ProfileForm user={user} /> : <LoadingBlock height={180} />)}
          {section === 'password' && <PasswordForm />}
          {section === 'appearance' && <AppearanceSection />}
          {section === 'defaults' &&
            (settings.isError ? (
              <SectionCard title="Monitor defaults" icon={<TuneRounded />}>
                <ErrorState
                  message="Could not load the defaults. Please try again."
                  onRetry={() => void settings.refetch()}
                />
              </SectionCard>
            ) : settings.data ? (
              <DefaultsForm settings={settings.data} />
            ) : (
              <LoadingBlock height={180} />
            ))}
        </Box>
      </Box>
    </>
  );
}
