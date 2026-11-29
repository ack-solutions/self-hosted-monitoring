import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import ErrorRounded from '@mui/icons-material/ErrorRounded';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import InsightsRounded from '@mui/icons-material/InsightsRounded';
import MonitorHeartRounded from '@mui/icons-material/MonitorHeartRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import PauseCircleRounded from '@mui/icons-material/PauseCircleRounded';
import PauseRounded from '@mui/icons-material/PauseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded';
import SpeedRounded from '@mui/icons-material/SpeedRounded';
import TimelineRounded from '@mui/icons-material/TimelineRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';
import ViewDayRounded from '@mui/icons-material/ViewDayRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import {
  ApiError,
  useIncidents,
  useMonitor,
  useMonitorChecks,
  useMonitorStats,
} from '@shm/data-access';
import {
  STATS_RANGES,
  type CheckResult,
  type CheckStatus,
  type Monitor,
  type StatsRange,
} from '@shm/shared';
import {
  ActivityTimeline,
  ERROR_CATEGORY_LABELS,
  EmptyState,
  ErrorState,
  IconChip,
  LoadingBlock,
  LoadingRows,
  Mono,
  ResponseTimeChart,
  STATUS_META,
  SectionCard,
  SegmentedControl,
  StatusBadge,
  UptimeBar,
  UptimeGauge,
  formatDateTime,
  formatDuration,
  formatInterval,
  formatRelativeTime,
  formatResponseTime,
  formatUptime,
} from '@shm/ui';
import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toPositiveInt, useUrlState } from '../../components/url-state.js';
import { useMonitorActions } from './use-monitor-actions.js';

const RANGE_LABELS: Record<StatsRange, string> = {
  '24h': 'last 24 hours',
  '7d': 'last 7 days',
  '30d': 'last 30 days',
};
const TABS = [
  { value: 'overview', label: 'Overview', icon: <InsightsRounded fontSize="small" /> },
  { value: 'history', label: 'Check history', icon: <ViewDayRounded fontSize="small" /> },
  { value: 'incidents', label: 'Incidents', icon: <ReportProblemRounded fontSize="small" /> },
  { value: 'configuration', label: 'Configuration', icon: <TuneRounded fontSize="small" /> },
] as const;
type TabValue = (typeof TABS)[number]['value'];

function Fact({
  label,
  children,
  caption,
}: {
  label: string;
  children: ReactNode;
  caption?: ReactNode;
}) {
  return (
    <Box sx={{ p: 2, minWidth: 0 }}>
      <Typography
        variant="caption"
        color="text.secondary"
        component="p"
        sx={{ fontWeight: 600, mb: 0.5 }}
      >
        {label}
      </Typography>
      <Typography component="div" sx={{ fontWeight: 700, fontSize: '1rem' }} noWrap>
        {children}
      </Typography>
      {caption && (
        <Typography variant="caption" color="text.secondary" component="p" noWrap>
          {caption}
        </Typography>
      )}
    </Box>
  );
}

function SummaryCard({
  monitor,
  actions,
}: {
  monitor: Monitor;
  actions: ReturnType<typeof useMonitorActions>;
}) {
  const stats = useMonitorStats(monitor.id, '24h').data;
  return (
    <Paper variant="outlined" component="header" sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          display: 'flex',
          gap: 2,
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <IconChip icon={<MonitorHeartRounded />} tone={monitor.status} size={48} />
        <Box sx={{ minWidth: 0, flex: '1 1 240px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
            <Typography variant="h1" sx={{ overflowWrap: 'anywhere' }}>
              {monitor.name}
            </Typography>
            <StatusBadge status={monitor.status} />
          </Box>
          <Link
            href={monitor.url}
            target="_blank"
            rel="noopener noreferrer"
            color="text.secondary"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              mt: 0.5,
              maxWidth: '100%',
            }}
          >
            <Mono component="span" color="inherit" sx={{ minWidth: 0, wordBreak: 'break-all' }}>
              {monitor.method} {monitor.url}
            </Mono>
            <OpenInNewRounded
              sx={{ fontSize: 14, flexShrink: 0 }}
              aria-label="(opens in a new tab)"
            />
          </Link>
          {monitor.description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.75, overflowWrap: 'anywhere' }}
            >
              {monitor.description}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            flexWrap: 'wrap',
            width: { xs: '100%', md: 'auto' },
            '& > *': { flex: { xs: '1 1 auto', md: '0 0 auto' } },
          }}
        >
          <Button
            variant="outlined"
            startIcon={<EditRounded />}
            href={`/monitors/${monitor.id}/edit`}
          >
            Edit
          </Button>
          <Button
            variant="outlined"
            startIcon={monitor.enabled ? <PauseRounded /> : <PlayArrowRounded />}
            onClick={() => actions.togglePaused(monitor)}
            loading={actions.pendingPauseId === monitor.id}
          >
            {monitor.enabled ? 'Pause' : 'Resume'}
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteOutlineRounded />}
            onClick={() => actions.requestDelete(monitor)}
          >
            Delete
          </Button>
        </Box>
      </Box>
      <Box
        component="dl"
        sx={(theme) => ({
          m: 0,
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(5, minmax(0, 1fr))' },
          gap: '1px',
          borderTop: `1px solid ${theme.vars.palette.divider}`,
          backgroundColor: theme.vars.palette.divider,
          '& > div': { backgroundColor: theme.vars.palette.background.subtle },
        })}
      >
        <div>
          <Fact
            label="Current status"
            caption={`Since ${formatRelativeTime(monitor.statusChangedAt)}`}
          >
            {STATUS_META[monitor.status].label}
          </Fact>
        </div>
        <div>
          <Fact
            label="Uptime (24h)"
            caption={stats ? `${stats.uptime.downChecks} failed checks` : undefined}
          >
            {stats ? formatUptime(stats.uptime.uptimePercent) : '…'}
          </Fact>
        </div>
        <div>
          <Fact label="Average response (24h)" caption="Successful checks only">
            {stats ? formatResponseTime(stats.avgResponseTimeMs) : '…'}
          </Fact>
        </div>
        <div>
          <Fact
            label="Last check"
            caption={monitor.lastStatusCode ? `HTTP ${monitor.lastStatusCode}` : undefined}
          >
            {monitor.lastCheckedAt ? formatRelativeTime(monitor.lastCheckedAt) : 'Not yet'}
          </Fact>
        </div>
        <Box sx={{ gridColumn: { xs: 'span 2', md: 'auto' } }}>
          <Fact label="Schedule" caption={`Timeout ${monitor.timeoutMs.toLocaleString()} ms`}>
            {formatInterval(monitor.intervalSeconds)}
          </Fact>
        </Box>
      </Box>
    </Paper>
  );
}

function StatusNotice({ monitor }: { monitor: Monitor }) {
  if (monitor.status === 'paused') {
    return (
      <Alert severity="info">
        Checks are paused. Resume the monitor to continue checking this URL.
      </Alert>
    );
  }
  if (monitor.status === 'pending') {
    return (
      <Alert severity="info">
        Waiting for the first check to finish. This page updates automatically.
      </Alert>
    );
  }
  if (monitor.status === 'down') {
    return (
      <Alert severity="error">
        <strong>
          {monitor.lastErrorCategory
            ? ERROR_CATEGORY_LABELS[monitor.lastErrorCategory]
            : 'Check failed'}
          .
        </strong>{' '}
        {monitor.lastErrorMessage}
      </Alert>
    );
  }
  return null;
}

function OverviewTab({ monitorId }: { monitorId: string }) {
  const [url, setUrl] = useUrlState({ range: '24h' });
  const range = (STATS_RANGES as readonly string[]).includes(url.range)
    ? (url.range as StatsRange)
    : '24h';
  const stats = useMonitorStats(monitorId, range);
  const s = stats.data;
  const rangeControl = (
    <SegmentedControl
      ariaLabel="Time range"
      value={range}
      onChange={(value) => setUrl({ range: value })}
      options={STATS_RANGES.map((r) => ({ value: r, label: r }))}
    />
  );

  if (stats.isError)
    return (
      <ErrorState
        message="Could not load statistics. Please try again."
        onRetry={() => void stats.refetch()}
      />
    );

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' },
        }}
      >
        <SectionCard
          title="Response time"
          description={`Average of successful checks, ${RANGE_LABELS[range]}`}
          icon={<TimelineRounded />}
          action={rangeControl}
        >
          {s ? (
            <ResponseTimeChart
              points={s.buckets.map((b) => ({ time: b.bucketStart, value: b.avgResponseTimeMs }))}
              showDate={range !== '24h'}
            />
          ) : (
            <LoadingBlock />
          )}
        </SectionCard>
        <SectionCard
          title="Uptime"
          description={`Completed checks, ${RANGE_LABELS[range]}`}
          icon={<SpeedRounded />}
        >
          {s ? (
            <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', gap: 1 }}>
              <UptimeGauge percent={s.uptime.uptimePercent} caption={`uptime, ${range}`} />
              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                {s.uptime.upChecks + s.uptime.downChecks > 0
                  ? `${s.uptime.downChecks} of ${(s.uptime.upChecks + s.uptime.downChecks).toLocaleString()} checks failed`
                  : 'No checks in this period'}
              </Typography>
            </Box>
          ) : (
            <LoadingBlock />
          )}
        </SectionCard>
      </Box>
      <SectionCard
        title="Availability"
        description="Periods without checks, such as when the monitor was paused, are not counted as up or down."
        icon={<InsightsRounded />}
      >
        {s ? (
          <UptimeBar
            buckets={s.buckets}
            summary={
              s.uptime.uptimePercent === null
                ? `No checks in the ${RANGE_LABELS[range]}.`
                : `${formatUptime(s.uptime.uptimePercent)} uptime in the ${RANGE_LABELS[range]}, ${s.uptime.downChecks} failed checks.`
            }
          />
        ) : (
          <LoadingBlock height={72} />
        )}
      </SectionCard>
    </Box>
  );
}

function IncidentsTab({ monitorId }: { monitorId: string }) {
  const incidents = useIncidents({ status: 'all', monitorId, page: 1, pageSize: 20 });
  if (incidents.isError)
    return (
      <ErrorState
        message="Could not load incidents. Please try again."
        onRetry={() => void incidents.refetch()}
      />
    );
  return (
    <SectionCard
      title="Incidents"
      description="An incident opens when a check fails and closes when the monitor recovers."
      icon={<ReportProblemRounded />}
      action={
        incidents.data && incidents.data.total > incidents.data.items.length ? (
          <Link href={`/incidents?monitorId=${monitorId}`} variant="body2" sx={{ fontWeight: 600 }}>
            View all {incidents.data.total}
          </Link>
        ) : undefined
      }
    >
      {!incidents.data ? (
        <LoadingRows rows={3} />
      ) : incidents.data.items.length === 0 ? (
        <EmptyState
          compact
          icon={<CheckCircleRounded />}
          title="No incidents"
          description="This monitor has not had any incidents."
        />
      ) : (
        <ActivityTimeline
          ariaLabel="Incidents"
          items={incidents.data.items.map((incident) => {
            const open = incident.resolvedAt === null;
            const paused = incident.resolution === 'monitor_paused';
            const Icon = open ? ErrorRounded : paused ? PauseCircleRounded : CheckCircleRounded;
            return {
              id: incident.id,
              icon: <Icon />,
              tone: open ? 'down' : paused ? 'paused' : 'up',
              title: `${incident.causeCategory ? ERROR_CATEGORY_LABELS[incident.causeCategory] : 'Check failed'}${open ? ' · ongoing' : ''}`,
              description:
                `${incident.causeMessage ?? ''} ${open ? 'Ongoing for' : paused ? 'Closed when paused after' : 'Resolved after'} ${formatDuration(incident.durationMs)}.`.trim(),
              time: incident.startedAt,
              timeLabel: formatDateTime(incident.startedAt),
            };
          })}
        />
      )}
    </SectionCard>
  );
}

function ConfigurationTab({ monitor }: { monitor: Monitor }) {
  const rows: [string, ReactNode][] = [
    ['Method', <Mono key="m">{monitor.method}</Mono>],
    [
      'URL',
      <Mono key="u" sx={{ overflowWrap: 'anywhere' }}>
        {monitor.url}
      </Mono>,
    ],
    ['Expected status', <Mono key="s">{monitor.expectedStatus}</Mono>],
    ['Check interval', formatInterval(monitor.intervalSeconds)],
    ['Timeout', `${monitor.timeoutMs.toLocaleString()} ms`],
    ['Description', monitor.description ?? '—'],
    ['Created', formatDateTime(monitor.createdAt)],
  ];
  return (
    <SectionCard
      title="Configuration"
      description="Changes apply from the next check."
      icon={<TuneRounded />}
      action={
        <Button
          variant="outlined"
          startIcon={<EditRounded />}
          href={`/monitors/${monitor.id}/edit`}
        >
          Edit
        </Button>
      }
    >
      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '180px 1fr' },
          rowGap: { xs: 0.5, sm: 1.5 },
          columnGap: 2,
        }}
      >
        {rows.map(([label, value]) => (
          <Box key={label} sx={{ display: 'contents' }}>
            <Typography
              component="dt"
              variant="body2"
              color="text.secondary"
              sx={{ mt: { xs: 1, sm: 0 } }}
            >
              {label}
            </Typography>
            <Typography
              component="dd"
              variant="body2"
              sx={{ m: 0, fontWeight: 600, overflowWrap: 'anywhere' }}
            >
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
    </SectionCard>
  );
}

function toLocalInput(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string {
  return value ? new Date(value).toISOString() : '';
}

function describeCheck(check: CheckResult): string {
  if (check.status === 'up') return `HTTP ${check.statusCode}`;
  const category = check.errorCategory ? ERROR_CATEGORY_LABELS[check.errorCategory] : 'Failed';
  return check.statusCode ? `${category} (HTTP ${check.statusCode})` : category;
}

function HistoryTab({ monitorId }: { monitorId: string }) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [url, setUrl] = useUrlState({
    checkStatus: '',
    from: '',
    to: '',
    checkPage: '1',
    checkPageSize: '20',
  });
  const status =
    url.checkStatus === 'up' || url.checkStatus === 'down'
      ? (url.checkStatus as CheckStatus)
      : undefined;
  const params = {
    status,
    from: url.from || undefined,
    to: url.to || undefined,
    page: toPositiveInt(url.checkPage, 1),
    pageSize: toPositiveInt(url.checkPageSize, 20, 100),
  };
  const checks = useMonitorChecks(monitorId, params);
  const invalidRange = Boolean(params.from && params.to && params.from > params.to);
  const filtered = Boolean(status || params.from || params.to);

  return (
    <SectionCard
      title="Check history"
      description="Every completed check, newest first."
      icon={<HistoryRounded />}
      flush
    >
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          p: 2,
          gridTemplateColumns: { xs: '1fr', sm: '180px 1fr 1fr' },
        }}
      >
        <TextField
          select
          label="Result"
          value={url.checkStatus}
          onChange={(e) => setUrl({ checkStatus: e.target.value, checkPage: '1' })}
          slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
        >
          <MenuItem value="">All results</MenuItem>
          <MenuItem value="up">Up</MenuItem>
          <MenuItem value="down">Down</MenuItem>
        </TextField>
        <TextField
          label="From"
          type="datetime-local"
          value={toLocalInput(url.from)}
          onChange={(e) => setUrl({ from: fromLocalInput(e.target.value), checkPage: '1' })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="To"
          type="datetime-local"
          value={toLocalInput(url.to)}
          onChange={(e) => setUrl({ to: fromLocalInput(e.target.value), checkPage: '1' })}
          slotProps={{ inputLabel: { shrink: true } }}
          error={invalidRange}
          helperText={invalidRange ? 'The end must be after the start.' : undefined}
        />
      </Box>
      {checks.isError ? (
        <ErrorState
          message="Could not load check history. Please try again."
          onRetry={() => void checks.refetch()}
        />
      ) : !checks.data ? (
        <LoadingRows rows={5} height={36} />
      ) : checks.data.items.length === 0 ? (
        <EmptyState
          compact
          title={filtered ? 'No checks match these filters' : 'No checks yet'}
          description={
            filtered
              ? 'Change the filters to see more results.'
              : 'Results appear here after each check.'
          }
        />
      ) : isDesktop ? (
        <TableContainer sx={{ borderTop: 1, borderColor: 'divider' }}>
          <Table size="small" aria-label="Check history">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 210 }}>Time</TableCell>
                <TableCell sx={{ width: 110 }}>Result</TableCell>
                <TableCell>Details</TableCell>
                <TableCell align="right" sx={{ width: 140 }}>
                  Response time
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {checks.data.items.map((check) => (
                <TableRow key={check.id}>
                  <TableCell>
                    <Typography variant="body2" component="time" dateTime={check.checkedAt}>
                      {formatDateTime(check.checkedAt)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={check.status} size="small" />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{describeCheck(check)}</Typography>
                    {check.status === 'down' && check.errorMessage && (
                      <Typography variant="caption" color="text.secondary">
                        {check.errorMessage}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {formatResponseTime(check.responseTimeMs)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Box
          component="ul"
          aria-label="Check history"
          sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'divider' }}
        >
          {checks.data.items.map((check) => (
            <Box
              component="li"
              key={check.id}
              sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider' }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 1,
                  alignItems: 'center',
                }}
              >
                <StatusBadge status={check.status} size="small" />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {formatResponseTime(check.responseTimeMs)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {describeCheck(check)}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                component="time"
                dateTime={check.checkedAt}
              >
                {formatDateTime(check.checkedAt)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
      {checks.data && checks.data.total > 0 && (
        <TablePagination
          component="div"
          count={checks.data.total}
          page={params.page - 1}
          rowsPerPage={params.pageSize}
          rowsPerPageOptions={[20, 50, 100]}
          onPageChange={(_e, page) => setUrl({ checkPage: String(page + 1) })}
          onRowsPerPageChange={(e) => setUrl({ checkPageSize: e.target.value, checkPage: '1' })}
          labelRowsPerPage={isDesktop ? 'Rows per page' : 'Rows'}
        />
      )}
    </SectionCard>
  );
}

export function MonitorDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [url, setUrl] = useUrlState({ tab: 'overview' });
  const tab: TabValue = TABS.some((t) => t.value === url.tab) ? (url.tab as TabValue) : 'overview';
  const monitor = useMonitor(id);
  const actions = useMonitorActions({
    onDeleted: () => void navigate('/monitors', { replace: true }),
  });
  const breadcrumbs = (
    <Typography
      variant="body2"
      color="text.secondary"
      component="nav"
      aria-label="Breadcrumb"
      sx={{ mb: 1.5 }}
    >
      <Link href="/monitors" color="text.secondary">
        Monitors
      </Link>{' '}
      /{' '}
      <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }} aria-current="page">
        {monitor.data?.name ?? 'Monitor'}
      </Box>
    </Typography>
  );

  if (monitor.isError) {
    const notFound =
      monitor.error instanceof ApiError &&
      (monitor.error.status === 404 || monitor.error.status === 400);
    return (
      <>
        {breadcrumbs}
        <ErrorState
          title={notFound ? 'Monitor not found' : undefined}
          message={notFound ? 'This monitor does not exist or has been deleted.' : undefined}
          onRetry={notFound ? undefined : () => void monitor.refetch()}
        />
      </>
    );
  }
  if (!monitor.data) {
    return (
      <Box sx={{ display: 'grid', gap: 2 }}>
        <LoadingBlock height={190} />
        <LoadingBlock height={320} />
      </Box>
    );
  }

  const m = monitor.data;
  return (
    <>
      {breadcrumbs}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <SummaryCard monitor={m} actions={actions} />
        <StatusNotice monitor={m} />
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tab}
            onChange={(_e, value: TabValue) => setUrl({ tab: value })}
            variant="scrollable"
            allowScrollButtonsMobile
            aria-label="Monitor sections"
          >
            {TABS.map((t) => (
              <Tab
                key={t.value}
                value={t.value}
                label={t.label}
                icon={t.icon}
                iconPosition="start"
                sx={{ gap: 0.75 }}
              />
            ))}
          </Tabs>
        </Box>
        {tab === 'overview' && <OverviewTab monitorId={m.id} />}
        {tab === 'history' && <HistoryTab monitorId={m.id} />}
        {tab === 'incidents' && <IncidentsTab monitorId={m.id} />}
        {tab === 'configuration' && <ConfigurationTab monitor={m} />}
      </Box>
      {actions.dialog}
    </>
  );
}
