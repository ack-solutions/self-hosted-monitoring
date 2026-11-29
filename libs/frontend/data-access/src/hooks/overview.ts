import type { AppSettings, DashboardSummary, Incident, Paginated } from '@shm/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api-client.js';
import { queryKeys, type IncidentListParams } from '../query-keys.js';

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => apiRequest<DashboardSummary>('/dashboard/summary', { signal }),
    refetchInterval: 30_000,
  });
}

export function useIncidents(params: IncidentListParams) {
  return useQuery({
    queryKey: queryKeys.incidents.list(params),
    queryFn: ({ signal }) =>
      apiRequest<Paginated<Incident>>('/incidents', { query: { ...params }, signal }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: ({ signal }) => apiRequest<AppSettings>('/settings', { signal }),
    staleTime: 5 * 60_000,
  });
}

export function useUpdateSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<AppSettings, 'updatedAt'>) =>
      apiRequest<AppSettings>('/settings', { method: 'PUT', body: input }),
    onSuccess: (settings) => client.setQueryData(queryKeys.settings, settings),
  });
}
