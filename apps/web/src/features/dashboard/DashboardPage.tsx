import AddRounded from '@mui/icons-material/AddRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorRounded from '@mui/icons-material/ErrorRounded';
import HourglassTopRounded from '@mui/icons-material/HourglassTopRounded';
import MonitorHeartRounded from '@mui/icons-material/MonitorHeartRounded';
import PauseCircleRounded from '@mui/icons-material/PauseCircleRounded';
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded';
import TimelineRounded from '@mui/icons-material/TimelineRounded';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import DonutLargeRounded from '@mui/icons-material/DonutLargeRounded';
import SpeedRounded from '@mui/icons-material/SpeedRounded';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useDashboardSummary } from '@shm/data-access';
import type { ActivityEvent, DashboardSummary, Incident } from '@shm/shared';
import {
  ActivityTimeline,
  ChecksBarChart,
  ERROR_CATEGORY_LABELS,
  EmptyState,
  ErrorState,
  IconChip,
  KpiStrip,
  LoadingBlock,
  PageHeader,
  ResponseTimeChart,
  SectionCard,
  StatusDonut,
  UptimeGauge,
  formatDuration,
  formatRelativeTime,
  formatTime,
  type ChipTone,
} from '@shm/ui';
import { IncidentStatus } from '../../components/IncidentStatus.js';

function overallState(data: DashboardSummary): {
  tone: ChipTone;
  title: string;
  description: string;
} {
  const { counts } = data;
  const active = counts.total - counts.paused;
  if (counts.down > 0) {
    return {
      tone: 'down',
      title: counts.down === 1 ? '1 monitor is down' : `${counts.down} monitors are down`,
      description: `${data.activeIncidents.length} ongoing ${data.activeIncidents.length === 1 ? 'incident needs' : 'incidents need'} attention.`,
    };
  }
  if (active === 0) {
    return {
      tone: 'paused',
      title: 'No monitors are being checked',
      description: 'All monitors are paused. Resume a monitor to start checking it again.',
    };
  }
  if (counts.pending > 0 && counts.up === 0) {
    return {
      tone: 'pending',
      title: 'Waiting for the first checks',
      description: 'Results appear here when the first checks finish.',
    };
  }
  return {
    tone: 'up',
    title: 'All active monitors are up',
    description:
      counts.pending > 0
        ? `${counts.pending} monitors are waiting for their first check.`
        : 'Every monitor that is running responded as expected.',
  };
}

const TONE_ICON: Record<ChipTone, typeof CheckCircleRounded> = {
  up: CheckCircleRounded,
  down: ErrorRounded,
  pending: HourglassTopRounded,
  paused: PauseCircleRounded,
  accent: MonitorHeartRounded,
};

function OverallStatus({ data }: { data: DashboardSummary }) {
  const state = overallState(data);
  const Icon = TONE_ICON[state.tone];
  return (
    <Paper
      variant="outlined"
      role="status"
      sx={(theme) => ({
        p: { xs: 2, sm: 2.5 },
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        flexWrap: 'wrap',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          insetBlock: 0,
          left: 0,
          width: 4,
          backgroundColor:
            state.tone === 'accent'
              ? theme.vars.palette.primary.main
              : theme.vars.palette.status[state.tone].solid,
        },
      })}
    >
      <IconChip icon={<Icon />} tone={state.tone} size={44} />
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="h2" component="p" sx={{ fontSize: '1.0625rem' }}>
          {state.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {state.description}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" component="p">
        Updated at {formatTime(data.generatedAt)} · refreshes every 30 seconds
      </Typography>
    </Paper>
  );
}

function ActiveIncidentList({ incidents }: { incidents: Incident[] }) {
  if (incidents.length === 0) {
    return (
      <EmptyState
        compact
        icon={<CheckCircleRounded />}
        title="No active incidents"
        description="All active monitors are responding as expected."
      />
    );
  }
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {incidents.map((incident) => (
        <Box
          component="li"
          key={incident.id}
          sx={{
            display: 'flex',
            gap: 1.5,
            alignItems: 'center',
            px: 2.5,
            py: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <IconChip icon={<ReportProblemRounded />} tone="down" size={32} />
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Link
              href={`/monitors/${incident.monitorId}`}
              sx={{ fontWeight: 600, display: 'block' }}
              noWrap
            >
              {incident.monitorName}
            </Link>
            <Typography variant="caption" color="text.secondary" component="p" noWrap>
              {incident.causeCategory
                ? ERROR_CATEGORY_LABELS[incident.causeCategory]
                : 'Unknown cause'}{' '}
              · down for {formatDuration(incident.durationMs)}
            </Typography>
          </Box>
          <IncidentStatus incident={incident} />
        </Box>
      ))}
    </Box>
  );
}

function activityItems(events: ActivityEvent[]) {
  return events.map((event) => {
    const opened = event.type === 'incident_opened';
    const paused = event.resolution === 'monitor_paused';
    const tone: ChipTone = opened ? 'down' : paused ? 'paused' : 'up';
    const Icon = opened ? ErrorRounded : paused ? PauseCircleRounded : CheckCircleRounded;
    return {
      id: `${event.type}-${event.incidentId}`,
      icon: <Icon />,
      tone,
      title: (
        <>
          <Link href={`/monitors/${event.monitorId}`}>{event.monitorName}</Link>{' '}
          {opened ? 'went down' : paused ? 'was paused' : 'recovered'}
        </>
      ),
      description: opened
        ? event.causeCategory
          ? ERROR_CATEGORY_LABELS[event.causeCategory]
          : 'Check failed'
        : paused
          ? 'The ongoing incident was closed.'
          : 'The incident was resolved.',
      time: event.at,
      timeLabel: formatRelativeTime(event.at),
    };
  });
}

export function DashboardPage() {
  const summary = useDashboardSummary();
  const addButton = (
    <Button variant="contained" startIcon={<AddRounded />} href="/monitors/new">
      Add monitor
    </Button>
  );
  const header = (
    <PageHeader
      title="Dashboard"
      description="Current status of all monitors, with uptime and response times for the last 24 hours."
      actions={addButton}
    />
  );

  if (summary.isError) {
    return (
      <>
        {header}
        <ErrorState
          message="Could not load the dashboard. Please try again."
          onRetry={() => void summary.refetch()}
        />
      </>
    );
  }

  const data = summary.data;

  if (data && data.counts.total === 0) {
    return (
      <>
        {header}
        <SectionCard>
          <EmptyState
            icon={<MonitorHeartRounded />}
            title="Add your first monitor"
            description="A monitor checks a URL on a schedule and records whether it is up, how fast it responds and when it goes down."
            action={addButton}
          />
        </SectionCard>
      </>
    );
  }

  const uptime = data?.uptime24h;
  const checks = uptime ? uptime.upChecks + uptime.downChecks : 0;
  const twoColumns = { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' };

  return (
    <>
      {header}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {data ? <OverallStatus data={data} /> : <LoadingBlock height={84} />}

        <KpiStrip
          ariaLabel="Monitor summary"
          loading={!data}
          columns={{ xs: 2, sm: 3, lg: 5 }}
          items={[
            {
              key: 'up',
              label: 'Up',
              value: data?.counts.up ?? 0,
              caption: `of ${data?.counts.total ?? 0} monitors`,
              icon: <CheckCircleRounded />,
              tone: 'up',
              href: '/monitors?status=up',
            },
            {
              key: 'down',
              label: 'Down',
              value: data?.counts.down ?? 0,
              caption: data && data.counts.down > 0 ? 'Needs attention' : 'None failing',
              icon: <ErrorRounded />,
              tone: 'down',
              href: '/monitors?status=down',
            },
            {
              key: 'pending',
              label: 'Pending',
              value: data?.counts.pending ?? 0,
              caption: 'Waiting for first check',
              icon: <HourglassTopRounded />,
              tone: 'pending',
              href: '/monitors?status=pending',
            },
            {
              key: 'paused',
              label: 'Paused',
              value: data?.counts.paused ?? 0,
              caption: 'Not being checked',
              icon: <PauseCircleRounded />,
              tone: 'paused',
              href: '/monitors?status=paused',
            },
            {
              key: 'incidents',
              label: 'Ongoing incidents',
              value: data?.activeIncidents.length ?? 0,
              caption: 'Open until recovery',
              icon: <ReportProblemRounded />,
              tone: 'accent',
              href: '/incidents?status=open',
            },
          ]}
        />

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: twoColumns }}>
          <SectionCard
            title="Response time"
            description="Hourly average of successful checks"
            icon={<TimelineRounded />}
          >
            {data ? (
              <ResponseTimeChart
                points={data.responseTimeTrend.buckets.map((b) => ({
                  time: b.bucketStart,
                  value: b.avgResponseTimeMs,
                }))}
              />
            ) : (
              <LoadingBlock />
            )}
          </SectionCard>
          <SectionCard
            title="Uptime"
            description="Last 24 hours, all monitors"
            icon={<SpeedRounded />}
          >
            {data ? (
              <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', gap: 1 }}>
                <UptimeGauge percent={uptime?.uptimePercent ?? null} caption="uptime" />
                <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                  {checks > 0
                    ? `${uptime!.downChecks.toLocaleString()} of ${checks.toLocaleString()} checks failed`
                    : 'No checks completed in the last 24 hours'}
                </Typography>
              </Box>
            ) : (
              <LoadingBlock />
            )}
          </SectionCard>
        </Box>

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: twoColumns }}>
          <SectionCard
            title="Checks per hour"
            description="Successful and failed checks across all monitors"
            icon={<BarChartRounded />}
          >
            {data ? <ChecksBarChart buckets={data.responseTimeTrend.buckets} /> : <LoadingBlock />}
          </SectionCard>
          <SectionCard
            title="Monitor status"
            description="Current status of every monitor"
            icon={<DonutLargeRounded />}
          >
            {data ? (
              <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}>
                <StatusDonut counts={data.counts} />
              </Box>
            ) : (
              <LoadingBlock />
            )}
          </SectionCard>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
          }}
        >
          <SectionCard
            title="Active incidents"
            icon={<ReportProblemRounded />}
            flush
            action={
              <Link href="/incidents?status=open" variant="body2" sx={{ fontWeight: 600 }}>
                View all
              </Link>
            }
          >
            {data ? (
              <ActiveIncidentList incidents={data.activeIncidents} />
            ) : (
              <Box sx={{ p: 2 }}>
                <LoadingBlock height={160} />
              </Box>
            )}
          </SectionCard>
          <SectionCard title="Recent activity" icon={<HistoryRounded />}>
            {!data ? (
              <LoadingBlock height={160} />
            ) : data.recentActivity.length === 0 ? (
              <EmptyState
                compact
                title="No activity yet"
                description="Incidents opened and resolved will appear here."
              />
            ) : (
              <ActivityTimeline
                ariaLabel="Recent activity"
                items={activityItems(data.recentActivity)}
              />
            )}
          </SectionCard>
        </Box>
      </Box>
    </>
  );
}
