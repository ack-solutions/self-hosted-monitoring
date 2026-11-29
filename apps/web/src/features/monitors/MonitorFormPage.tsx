import { zodResolver } from '@hookform/resolvers/zod';
import AccessTimeRounded from '@mui/icons-material/AccessTimeRounded';
import DescriptionRounded from '@mui/icons-material/DescriptionRounded';
import HttpRounded from '@mui/icons-material/HttpRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  ApiError,
  useCreateMonitor,
  useMonitor,
  useSettings,
  useUpdateMonitor,
} from '@shm/data-access';
import { HTTP_METHODS, MONITOR_DEFAULTS, MONITOR_LIMITS, type Monitor } from '@shm/shared';
import {
  ErrorState,
  IconChip,
  LoadingBlock,
  Mono,
  PageHeader,
  SectionCard,
  formatInterval,
} from '@shm/ui';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { useNotify } from '../../app/use-notify.js';
import { monitorFormSchema, type MonitorFormValues } from './monitor-form-schema.js';

function toFormValues(monitor: Monitor): MonitorFormValues {
  return {
    name: monitor.name,
    url: monitor.url,
    method: monitor.method,
    expectedStatus: monitor.expectedStatus,
    intervalSeconds: monitor.intervalSeconds,
    timeoutMs: monitor.timeoutMs,
    description: monitor.description ?? '',
    enabled: monitor.enabled,
  };
}

function CheckSummary({
  control,
  mode,
}: {
  control: Control<MonitorFormValues>;
  mode: 'create' | 'edit';
}) {
  const values = useWatch({ control });
  const interval = Number(values.intervalSeconds);
  const timeout = Number(values.timeoutMs);
  const rows = [
    {
      label: 'Request',
      value: (
        <Mono
          sx={{ overflowWrap: 'anywhere' }}
        >{`${values.method ?? 'GET'} ${values.url || 'https://…'}`}</Mono>
      ),
    },
    {
      label: 'Counts as up',
      value: `HTTP ${values.expectedStatus || '—'} within ${Number.isFinite(timeout) && timeout > 0 ? `${(timeout / 1000).toLocaleString()} s` : '—'}`,
    },
    {
      label: 'Schedule',
      value: Number.isFinite(interval) && interval > 0 ? formatInterval(interval) : '—',
    },
    ...(mode === 'create'
      ? [
          {
            label: 'After saving',
            value: values.enabled
              ? 'The first check runs immediately.'
              : 'The monitor stays paused.',
          },
        ]
      : []),
  ];
  return (
    <Paper variant="outlined" sx={{ p: 2.5 }} aria-live="polite">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2 }}>
        <IconChip icon={<InfoOutlined />} size={30} />
        <Typography variant="h2" component="h2">
          Check summary
        </Typography>
      </Box>
      <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.5 }}>
        {rows.map((row) => (
          <Box key={row.label}>
            <Typography
              component="dt"
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 600 }}
            >
              {row.label}
            </Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>
              {row.value}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
        One failed check marks the monitor as down and opens an incident.
      </Typography>
    </Paper>
  );
}

interface MonitorFormProps {
  initialValues: MonitorFormValues;
  mode: 'create' | 'edit';
  monitorId?: string;
}

function MonitorForm({ initialValues, mode, monitorId }: MonitorFormProps) {
  const navigate = useNavigate();
  const notify = useNotify();
  const create = useCreateMonitor();
  const update = useUpdateMonitor(monitorId ?? '');
  const mutation = mode === 'create' ? create : update;
  const { register, control, handleSubmit, formState } = useForm<MonitorFormValues>({
    resolver: zodResolver(monitorFormSchema),
    defaultValues: initialValues,
  });
  const errors = formState.errors;

  const onSubmit = handleSubmit((values) => {
    const payload = { ...values, description: values.description || null };
    if (mode === 'create') {
      create.mutate(payload, {
        onSuccess: (monitor) => {
          notify(`Created "${monitor.name}".`);
          void navigate(`/monitors/${monitor.id}`);
        },
      });
    } else {
      const { enabled: _enabled, ...changes } = payload;
      update.mutate(changes, {
        onSuccess: (monitor) => {
          notify(`Saved changes to "${monitor.name}".`);
          void navigate(`/monitors/${monitor.id}`);
        },
      });
    }
  });

  const serverError =
    mutation.error instanceof ApiError
      ? mutation.error
      : mutation.error
        ? new ApiError(0, null)
        : null;
  const numberField = { setValueAs: (value: string) => (value === '' ? undefined : Number(value)) };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={onSubmit}
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 320px' },
        alignItems: 'start',
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        {serverError && (
          <Alert severity="error" role="alert">
            {serverError.status === 0
              ? 'Could not save the monitor. Please try again.'
              : serverError.message}
            {serverError.details.length > 0 && (
              <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
                {serverError.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </Box>
            )}
          </Alert>
        )}

        <SectionCard
          title="Details"
          description="The name and description shown in monitor lists and on the details page."
          icon={<DescriptionRounded />}
        >
          <Box sx={{ display: 'grid', gap: 2 }}>
            <TextField
              label="Name"
              required
              {...register('name')}
              error={!!errors.name}
              helperText={errors.name?.message ?? 'For example: Billing API'}
            />
            <TextField
              label="Description"
              multiline
              minRows={2}
              {...register('description')}
              error={!!errors.description}
              helperText={
                errors.description?.message ??
                `Optional. Up to ${MONITOR_LIMITS.descriptionMaxLength} characters.`
              }
            />
          </Box>
        </SectionCard>

        <SectionCard
          title="Request"
          description="The request sent on every check and the response that counts as up."
          icon={<HttpRounded />}
        >
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', sm: '140px minmax(0, 1fr)' },
            }}
          >
            <Controller
              control={control}
              name="method"
              render={({ field }) => (
                <TextField select label="Method" {...field}>
                  {HTTP_METHODS.map((method) => (
                    <MenuItem key={method} value={method}>
                      {method}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <TextField
              label="URL"
              required
              type="url"
              inputMode="url"
              placeholder="https://example.com/health"
              {...register('url')}
              error={!!errors.url}
              helperText={
                errors.url?.message ??
                'Private and internal network addresses are blocked unless an administrator allows them.'
              }
            />
            <TextField
              label="Expected status"
              type="number"
              required
              {...register('expectedStatus', numberField)}
              error={!!errors.expectedStatus}
              helperText={errors.expectedStatus?.message ?? 'Usually 200.'}
              sx={{ gridColumn: { sm: 'span 2' }, maxWidth: { sm: 280 } }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
            Redirects are followed (up to 5) unless the redirect status is the expected status. The
            response body is not checked.
          </Typography>
        </SectionCard>

        <SectionCard
          title="Schedule"
          description="How often the URL is checked and how long to wait for a response."
          icon={<AccessTimeRounded />}
        >
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField
              label="Check interval (seconds)"
              type="number"
              required
              {...register('intervalSeconds', numberField)}
              error={!!errors.intervalSeconds}
              helperText={
                errors.intervalSeconds?.message ?? 'Between 30 seconds and 24 hours (86,400).'
              }
            />
            <TextField
              label="Timeout (milliseconds)"
              type="number"
              required
              {...register('timeoutMs', numberField)}
              error={!!errors.timeoutMs}
              helperText={
                errors.timeoutMs?.message ??
                'Between 1,000 and 60,000, and shorter than the interval.'
              }
            />
          </Box>
          {mode === 'create' && (
            <Controller
              control={control}
              name="enabled"
              render={({ field }) => (
                <FormControlLabel
                  sx={{ mt: 1.5 }}
                  control={
                    <Switch
                      checked={field.value}
                      onChange={(_e, checked) => field.onChange(checked)}
                    />
                  }
                  label="Start checking immediately"
                />
              )}
            />
          )}
        </SectionCard>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, position: { lg: 'sticky' }, top: { lg: 88 } }}>
        <CheckSummary control={control} mode={mode} />
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            justifyContent: 'flex-end',
            flexDirection: { xs: 'column-reverse', sm: 'row', lg: 'column-reverse' },
          }}
        >
          <Button
            onClick={() =>
              void navigate(mode === 'edit' && monitorId ? `/monitors/${monitorId}` : '/monitors')
            }
          >
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={mutation.isPending}>
            {mode === 'create' ? 'Create monitor' : 'Save changes'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export function MonitorFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id = '' } = useParams();
  const settings = useSettings();
  const monitor = useMonitor(id);
  const isEdit = mode === 'edit';

  const crumbs = isEdit
    ? [
        { label: 'Monitors', href: '/monitors' },
        { label: monitor.data?.name ?? 'Monitor', href: `/monitors/${id}` },
        { label: 'Edit' },
      ]
    : [{ label: 'Monitors', href: '/monitors' }, { label: 'New monitor' }];

  const header = (
    <PageHeader
      title={isEdit ? 'Edit monitor' : 'Add monitor'}
      description={
        isEdit
          ? 'Changes apply from the next check.'
          : 'Monitor an HTTP or HTTPS endpoint on a schedule.'
      }
      breadcrumbs={crumbs}
    />
  );

  if (isEdit) {
    if (monitor.isError) {
      return (
        <>
          {header}
          <ErrorState
            title={
              monitor.error instanceof ApiError && monitor.error.status === 404
                ? 'Monitor not found'
                : undefined
            }
            message={
              monitor.error instanceof ApiError && monitor.error.status === 404
                ? 'This monitor may have been deleted.'
                : undefined
            }
            onRetry={() => void monitor.refetch()}
          />
        </>
      );
    }
    return (
      <>
        {header}
        {monitor.data ? (
          <MonitorForm mode="edit" monitorId={id} initialValues={toFormValues(monitor.data)} />
        ) : (
          <LoadingBlock height={480} />
        )}
      </>
    );
  }

  const defaults: MonitorFormValues = {
    name: '',
    url: '',
    method: MONITOR_DEFAULTS.method,
    expectedStatus: settings.data?.defaultExpectedStatus ?? MONITOR_DEFAULTS.expectedStatus,
    intervalSeconds: settings.data?.defaultIntervalSeconds ?? MONITOR_DEFAULTS.intervalSeconds,
    timeoutMs: settings.data?.defaultTimeoutMs ?? MONITOR_DEFAULTS.timeoutMs,
    description: '',
    enabled: true,
  };

  return (
    <>
      {header}
      {settings.isPending ? (
        <LoadingBlock height={480} />
      ) : (
        <MonitorForm mode="create" initialValues={defaults} />
      )}
    </>
  );
}
