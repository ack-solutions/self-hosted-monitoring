import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorRounded from '@mui/icons-material/ErrorRounded';
import PauseCircleRounded from '@mui/icons-material/PauseCircleRounded';
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded';
import TaskAltRounded from '@mui/icons-material/TaskAltRounded';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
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
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { useIncidents } from '@shm/data-access';
import type { ReactNode } from 'react';
import type { Incident } from '@shm/shared';
import {
  ERROR_CATEGORY_LABELS,
  EmptyState,
  ErrorState,
  IconChip,
  KpiStrip,
  LoadingRows,
  PageHeader,
  formatDateTime,
  formatDuration,
  type ChipTone,
} from '@shm/ui';
import { IncidentStatus } from '../../components/IncidentStatus.js';
import { toPositiveInt, useUrlState } from '../../components/url-state.js';

type StatusFilter = 'open' | 'resolved' | 'all';
const TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Ongoing' },
  { value: 'resolved', label: 'Closed' },
];

function cause(incident: Incident): string {
  return incident.causeCategory ? ERROR_CATEGORY_LABELS[incident.causeCategory] : 'Unknown cause';
}

function incidentTone(incident: Incident): { tone: ChipTone; icon: ReactNode } {
  if (incident.resolvedAt === null) return { tone: 'down', icon: <ErrorRounded /> };
  if (incident.resolution === 'monitor_paused')
    return { tone: 'paused', icon: <PauseCircleRounded /> };
  return { tone: 'up', icon: <CheckCircleRounded /> };
}

export function IncidentsPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [url, setUrl] = useUrlState({ status: 'all', monitorId: '', page: '1', pageSize: '20' });
  const status: StatusFilter =
    url.status === 'open' || url.status === 'resolved' ? url.status : 'all';
  const monitorId = /^[0-9a-f-]{36}$/i.test(url.monitorId) ? url.monitorId : undefined;
  const params = {
    status,
    monitorId,
    page: toPositiveInt(url.page, 1),
    pageSize: toPositiveInt(url.pageSize, 20, 100),
  };
  const incidents = useIncidents(params);
  const openCount = useIncidents({ status: 'open', monitorId, page: 1, pageSize: 1 }).data?.total;
  const closedCount = useIncidents({ status: 'resolved', monitorId, page: 1, pageSize: 1 }).data
    ?.total;
  const counts: Record<StatusFilter, number | undefined> = {
    open: openCount,
    resolved: closedCount,
    all: openCount !== undefined && closedCount !== undefined ? openCount + closedCount : undefined,
  };
  const monitorName = monitorId ? incidents.data?.items[0]?.monitorName : undefined;

  return (
    <>
      <PageHeader
        title="Incidents"
        description={
          monitorId ? (
            <>
              Showing incidents for {monitorName ? <strong>{monitorName}</strong> : 'one monitor'}.{' '}
              <Link
                component="button"
                onClick={() => setUrl({ monitorId: '', page: '1' })}
                sx={{ verticalAlign: 'baseline' }}
              >
                Show all monitors
              </Link>
            </>
          ) : (
            'An incident opens when a check fails and closes when the monitor recovers or is paused.'
          )
        }
      />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <KpiStrip
          ariaLabel="Incident summary"
          loading={counts.all === undefined}
          columns={{ xs: 3, sm: 3, lg: 3 }}
          items={[
            {
              key: 'open',
              label: 'Ongoing',
              value: counts.open ?? 0,
              caption: 'Monitors that are down now',
              icon: <ErrorRounded />,
              tone: 'down',
            },
            {
              key: 'closed',
              label: 'Closed',
              value: counts.resolved ?? 0,
              caption: 'Recovered or paused',
              icon: <TaskAltRounded />,
              tone: 'up',
            },
            {
              key: 'all',
              label: 'Total',
              value: counts.all ?? 0,
              caption: 'All recorded incidents',
              icon: <ReportProblemRounded />,
              tone: 'accent',
            },
          ]}
        />
        <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
          <Tabs
            value={status}
            onChange={(_e, value: StatusFilter) => setUrl({ status: value, page: '1' })}
            aria-label="Filter incidents by status"
            sx={{ px: 1.5, borderBottom: 1, borderColor: 'divider' }}
          >
            {TABS.map((tab) => (
              <Tab
                key={tab.value}
                value={tab.value}
                label={
                  counts[tab.value] === undefined
                    ? tab.label
                    : `${tab.label} (${counts[tab.value]})`
                }
              />
            ))}
          </Tabs>

          {incidents.isError ? (
            <ErrorState
              message="Could not load incidents. Please try again."
              onRetry={() => void incidents.refetch()}
            />
          ) : !incidents.data ? (
            <LoadingRows rows={6} />
          ) : incidents.data.items.length === 0 ? (
            <EmptyState
              icon={<CheckCircleRounded />}
              title={status === 'open' ? 'No ongoing incidents' : 'No incidents'}
              description={
                status === 'open'
                  ? 'All active monitors are responding as expected.'
                  : 'Incidents appear here when a monitor goes down.'
              }
            />
          ) : isDesktop ? (
            <TableContainer>
              <Table aria-label="Incidents">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: '30%' }}>Monitor</TableCell>
                    <TableCell sx={{ width: 160 }}>Status</TableCell>
                    <TableCell sx={{ width: 200 }}>Started</TableCell>
                    <TableCell sx={{ width: 120 }}>Duration</TableCell>
                    <TableCell>Cause</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {incidents.data.items.map((incident) => {
                    const { tone, icon } = incidentTone(incident);
                    return (
                      <TableRow key={incident.id} hover>
                        <TableCell sx={{ maxWidth: 0 }}>
                          <Box
                            sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}
                          >
                            <IconChip icon={icon} tone={tone} size={32} />
                            <Link
                              href={`/monitors/${incident.monitorId}`}
                              color="text.primary"
                              sx={{ fontWeight: 600 }}
                              noWrap
                            >
                              {incident.monitorName}
                            </Link>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <IncidentStatus incident={incident} />
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            component="time"
                            dateTime={incident.startedAt}
                          >
                            {formatDateTime(incident.startedAt)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {formatDuration(incident.durationMs)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{cause(incident)}</Typography>
                          {incident.causeMessage && (
                            <Typography variant="caption" color="text.secondary">
                              {incident.causeMessage}
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Box component="ul" aria-label="Incidents" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {incidents.data.items.map((incident) => {
                const { tone, icon } = incidentTone(incident);
                return (
                  <Box
                    component="li"
                    key={incident.id}
                    sx={{
                      display: 'flex',
                      gap: 1.5,
                      px: 2,
                      py: 1.5,
                      borderBottom: 1,
                      borderColor: 'divider',
                    }}
                  >
                    <IconChip icon={icon} tone={tone} size={34} />
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 1,
                          alignItems: 'center',
                        }}
                      >
                        <Link
                          href={`/monitors/${incident.monitorId}`}
                          color="text.primary"
                          sx={{ fontWeight: 700, minWidth: 0 }}
                          noWrap
                        >
                          {incident.monitorName}
                        </Link>
                        <IncidentStatus incident={incident} />
                      </Box>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {cause(incident)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" component="p">
                        {formatDateTime(incident.startedAt)} ·{' '}
                        {incident.resolvedAt ? 'Lasted' : 'Ongoing for'}{' '}
                        {formatDuration(incident.durationMs)}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
          {incidents.data && incidents.data.total > 0 && (
            <TablePagination
              component="div"
              count={incidents.data.total}
              page={params.page - 1}
              rowsPerPage={params.pageSize}
              rowsPerPageOptions={[10, 20, 50, 100]}
              onPageChange={(_e, page) => setUrl({ page: String(page + 1) })}
              onRowsPerPageChange={(e) => setUrl({ pageSize: e.target.value, page: '1' })}
              labelRowsPerPage={isDesktop ? 'Rows per page' : 'Rows'}
            />
          )}
        </Paper>
      </Box>
    </>
  );
}
