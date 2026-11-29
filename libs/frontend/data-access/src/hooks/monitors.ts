import type {
  CheckResult,
  Monitor,
  MonitorInput,
  MonitorStats,
  Paginated,
  StatsRange,
} from '@shm/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api-client.js';
import { queryKeys, type CheckListParams, type MonitorListParams } from '../query-keys.js';

const LIVE_REFRESH_MS = 30_000;

export function useMonitors(params: MonitorListParams) {
  return useQuery({
    queryKey: queryKeys.monitors.list(params),
    queryFn: ({ signal }) =>
      apiRequest<Paginated<Monitor>>('/monitors', { query: { ...params }, signal }),
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useMonitor(id: string) {
  return useQuery({
    queryKey: queryKeys.monitors.detail(id),
    queryFn: ({ signal }) => apiRequest<Monitor>(`/monitors/${id}`, { signal }),
    enabled: id !== '',
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useMonitorStats(id: string, range: StatsRange) {
  return useQuery({
    queryKey: queryKeys.monitors.stats(id, range),
    queryFn: ({ signal }) =>
      apiRequest<MonitorStats>(`/monitors/${id}/stats`, { query: { range }, signal }),
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useMonitorChecks(id: string, params: CheckListParams) {
  return useQuery({
    queryKey: queryKeys.monitors.checks(id, params),
    queryFn: ({ signal }) =>
      apiRequest<Paginated<CheckResult>>(`/monitors/${id}/checks`, {
        query: { ...params },
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

function useInvalidateMonitorData() {
  const client = useQueryClient();
  return (monitor?: Monitor) => {
    if (monitor) client.setQueryData(queryKeys.monitors.detail(monitor.id), monitor);
    void client.invalidateQueries({ queryKey: queryKeys.monitors.all });
    void client.invalidateQueries({ queryKey: queryKeys.incidents.all });
    void client.invalidateQueries({ queryKey: queryKeys.dashboard });
  };
}

export function useCreateMonitor() {
  const invalidate = useInvalidateMonitorData();
  return useMutation({
    mutationFn: (input: MonitorInput) =>
      apiRequest<Monitor>('/monitors', { method: 'POST', body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateMonitor(id: string) {
  const invalidate = useInvalidateMonitorData();
  return useMutation({
    mutationFn: (input: Partial<Omit<MonitorInput, 'enabled'>>) =>
      apiRequest<Monitor>(`/monitors/${id}`, { method: 'PATCH', body: input }),
    onSuccess: invalidate,
  });
}

export function useSetMonitorPaused() {
  const invalidate = useInvalidateMonitorData();
  return useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) =>
      apiRequest<Monitor>(`/monitors/${id}/${paused ? 'pause' : 'resume'}`, { method: 'POST' }),
    onSuccess: invalidate,
  });
}

export function useDeleteMonitor() {
  const client = useQueryClient();
  const invalidate = useInvalidateMonitorData();
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/monitors/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      client.removeQueries({ queryKey: queryKeys.monitors.detail(id) });
      invalidate();
    },
  });
}
