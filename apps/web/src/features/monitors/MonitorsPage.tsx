import AddRounded from '@mui/icons-material/AddRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import MonitorHeartRounded from '@mui/icons-material/MonitorHeartRounded';
import MoreVertRounded from '@mui/icons-material/MoreVertRounded';
import PauseRounded from '@mui/icons-material/PauseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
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
import { useDashboardSummary, useMonitors, type MonitorListParams } from '@shm/data-access';
import { MONITOR_STATUSES, type Monitor, type MonitorStatus } from '@shm/shared';
import {
  EmptyState,
  ErrorState,
  IconChip,
  LoadingRows,
  Mono,
  PageHeader,
  STATUS_DISPLAY_ORDER,
  STATUS_META,
  StatusBadge,
  formatInterval,
  formatRelativeTime,
  formatResponseTime,
} from '@shm/ui';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { toPositiveInt, useDebouncedValue, useUrlState } from '../../components/url-state.js';
import { useMonitorActions } from './use-monitor-actions.js';

const SORT_OPTIONS = [
  { value: 'name', label: 'Name (A–Z)', sort: 'name', order: 'asc' },
  { value: 'status', label: 'Status', sort: 'status', order: 'asc' },
  { value: 'lastChecked', label: 'Last checked', sort: 'lastCheckedAt', order: 'desc' },
  { value: 'newest', label: 'Newest first', sort: 'createdAt', order: 'desc' },
] as const;

function RowMenu({
  monitor,
  actions,
}: {
  monitor: Monitor;
  actions: ReturnType<typeof useMonitorActions>;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  return (
    <>
      <IconButton
        aria-label={`More actions for ${monitor.name}`}
        aria-haspopup="menu"
        onClick={(event) => {
          event.stopPropagation();
          setAnchor(event.currentTarget);
        }}
      >
        <MoreVertRounded />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuItem onClick={() => void navigate(`/monitors/${monitor.id}/edit`)}>
          <ListItemIcon>
            <EditRounded fontSize="small" />
          </ListItemIcon>
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            actions.togglePaused(monitor);
          }}
        >
          <ListItemIcon>
            {monitor.enabled ? (
              <PauseRounded fontSize="small" />
            ) : (
              <PlayArrowRounded fontSize="small" />
            )}
          </ListItemIcon>
          {monitor.enabled ? 'Pause' : 'Resume'}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            actions.requestDelete(monitor);
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlineRounded fontSize="small" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>
    </>
  );
}

function lastCheckText(monitor: Monitor): string {
  return monitor.lastCheckedAt ? formatRelativeTime(monitor.lastCheckedAt) : 'Not checked yet';
}

export function MonitorsPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const navigate = useNavigate();
  const [url, setUrl] = useUrlState({ q: '', status: '', sort: 'name', page: '1', pageSize: '20' });
  const [search, setSearch] = useState(url.q);
  const debouncedSearch = useDebouncedValue(search);
  const lastPushedSearch = useRef(url.q);
  const actions = useMonitorActions();
  const summary = useDashboardSummary();

  useEffect(() => {
    if (debouncedSearch !== lastPushedSearch.current) {
      lastPushedSearch.current = debouncedSearch;
      setUrl({ q: debouncedSearch, page: '1' });
    }
  }, [debouncedSearch, setUrl]);

  useEffect(() => {
    if (url.q !== lastPushedSearch.current) {
      lastPushedSearch.current = url.q;
      setSearch(url.q);
    }
  }, [url.q]);

  const sortOption = SORT_OPTIONS.find((o) => o.value === url.sort) ?? SORT_OPTIONS[0];
  const status = (MONITOR_STATUSES as readonly string[]).includes(url.status)
    ? (url.status as MonitorStatus)
    : undefined;
  const params: MonitorListParams = {
    search: url.q || undefined,
    status,
    sort: sortOption.sort,
    order: sortOption.order,
    page: toPositiveInt(url.page, 1),
    pageSize: toPositiveInt(url.pageSize, 20, 100),
  };
  const monitors = useMonitors(params);
  const filtered = Boolean(params.search || params.status);
  const total = monitors.data?.total ?? 0;
  const counts = summary.data?.counts;

  const addButton = (
    <Button variant="contained" startIcon={<AddRounded />} href="/monitors/new">
      Add monitor
    </Button>
  );

  const tabLabel = (label: string, count: number | undefined) => (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
      {label}
      {count !== undefined && (
        <Box
          component="span"
          sx={(t) => ({
            px: 0.75,
            minWidth: 22,
            height: 20,
            borderRadius: 999,
            display: 'grid',
            placeItems: 'center',
            fontSize: '0.6875rem',
            fontWeight: 700,
            color: t.vars.palette.text.secondary,
            backgroundColor: t.vars.palette.background.subtle,
            border: `1px solid ${t.vars.palette.divider}`,
          })}
        >
          {count}
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <PageHeader
        title="Monitors"
        description="HTTP and HTTPS endpoints checked on a schedule."
        actions={addButton}
      />

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <Tabs
          value={status ?? 'all'}
          onChange={(_event, value: string) =>
            setUrl({ status: value === 'all' ? '' : value, page: '1' })
          }
          variant="scrollable"
          allowScrollButtonsMobile
          aria-label="Filter monitors by status"
          sx={{ px: 1.5, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab value="all" label={tabLabel('All', counts?.total)} />
          {STATUS_DISPLAY_ORDER.map((s) => (
            <Tab key={s} value={s} label={tabLabel(STATUS_META[s].label, counts?.[s])} />
          ))}
        </Tabs>

        <Box
          role="search"
          sx={{
            display: 'grid',
            gap: 1.5,
            p: 2,
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 200px' },
          }}
        >
          <TextField
            placeholder="Search by name or URL"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              htmlInput: { 'aria-label': 'Search monitors' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            label="Sort by"
            value={sortOption.value}
            onChange={(event) => setUrl({ sort: event.target.value, page: '1' })}
          >
            {SORT_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <Box sx={{ height: 2 }}>
          {monitors.isFetching && monitors.data && <LinearProgress aria-label="Refreshing" />}
        </Box>

        {monitors.isError ? (
          <ErrorState
            message="Could not load monitors. Please try again."
            onRetry={() => void monitors.refetch()}
          />
        ) : !monitors.data ? (
          <LoadingRows rows={6} />
        ) : monitors.data.items.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={<SearchRounded />}
              title="No monitors match your filters"
              description="Try a different search term or status."
              action={
                <Button
                  onClick={() => {
                    setSearch('');
                    setUrl({ q: '', status: '', page: '1' });
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<MonitorHeartRounded />}
              title="No monitors yet"
              description="Add a monitor to start checking a URL and recording its availability."
              action={addButton}
            />
          )
        ) : isDesktop ? (
          <TableContainer sx={{ borderTop: 1, borderColor: 'divider' }}>
            <Table aria-label="Monitors">
              <TableHead>
                <TableRow>
                  <TableCell>Monitor</TableCell>
                  <TableCell sx={{ width: 120 }}>Status</TableCell>
                  <TableCell align="right" sx={{ width: 130 }}>
                    Response time
                  </TableCell>
                  <TableCell sx={{ width: 150 }}>Last checked</TableCell>
                  <TableCell sx={{ width: 170 }}>Interval</TableCell>
                  <TableCell align="right" sx={{ width: 140 }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {monitors.data.items.map((monitor) => (
                  <TableRow
                    key={monitor.id}
                    hover
                    onClick={() => void navigate(`/monitors/${monitor.id}`)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell sx={{ maxWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                        <IconChip icon={<MonitorHeartRounded />} tone={monitor.status} size={32} />
                        <Box sx={{ minWidth: 0 }}>
                          <Link
                            href={`/monitors/${monitor.id}`}
                            onClick={(event) => event.stopPropagation()}
                            color="text.primary"
                            sx={{ fontWeight: 600, display: 'block' }}
                            noWrap
                          >
                            {monitor.name}
                          </Link>
                          <Mono
                            color="text.secondary"
                            noWrap
                            sx={{ display: 'block', fontSize: '0.75rem' }}
                          >
                            {monitor.method} {monitor.url}
                          </Mono>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={monitor.status} size="small" />
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {monitor.status === 'up'
                          ? formatResponseTime(monitor.lastResponseTimeMs)
                          : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {lastCheckText(monitor)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {formatInterval(monitor.intervalSeconds)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ py: 0.75, whiteSpace: 'nowrap' }}>
                      <Button
                        size="small"
                        variant="outlined"
                        endIcon={<ChevronRightRounded />}
                        href={`/monitors/${monitor.id}`}
                        onClick={(event) => event.stopPropagation()}
                        aria-label={`View ${monitor.name}`}
                        sx={{ minHeight: 32, mr: 0.5 }}
                      >
                        View
                      </Button>
                      <RowMenu monitor={monitor} actions={actions} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box
            component="ul"
            aria-label="Monitors"
            sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'divider' }}
          >
            {monitors.data.items.map((monitor) => (
              <Box
                component="li"
                key={monitor.id}
                sx={{
                  display: 'flex',
                  gap: 1.5,
                  alignItems: 'flex-start',
                  px: 2,
                  py: 1.5,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <IconChip icon={<MonitorHeartRounded />} tone={monitor.status} size={36} />
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Link
                    href={`/monitors/${monitor.id}`}
                    color="text.primary"
                    sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}
                  >
                    {monitor.name}
                  </Link>
                  <Mono
                    color="text.secondary"
                    sx={{ display: 'block', overflowWrap: 'anywhere', fontSize: '0.75rem' }}
                  >
                    {monitor.url}
                  </Mono>
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1, flexWrap: 'wrap' }}
                  >
                    <StatusBadge status={monitor.status} size="small" />
                    <Typography variant="caption" color="text.secondary">
                      {lastCheckText(monitor)}
                      {monitor.status === 'up' &&
                        ` · ${formatResponseTime(monitor.lastResponseTimeMs)}`}
                    </Typography>
                  </Box>
                </Box>
                <RowMenu monitor={monitor} actions={actions} />
              </Box>
            ))}
          </Box>
        )}

        {monitors.data && total > 0 && (
          <TablePagination
            component="div"
            count={total}
            page={params.page - 1}
            rowsPerPage={params.pageSize}
            rowsPerPageOptions={[10, 20, 50, 100]}
            onPageChange={(_event, page) => setUrl({ page: String(page + 1) })}
            onRowsPerPageChange={(event) => setUrl({ pageSize: event.target.value, page: '1' })}
            labelRowsPerPage={isDesktop ? 'Rows per page' : 'Rows'}
          />
        )}
      </Paper>
      {actions.dialog}
    </>
  );
}
