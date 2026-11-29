import type { CheckStatus, MonitorStatus, StatsRange } from '@shm/shared';

export interface MonitorListParams {
  search?: string;
  status?: MonitorStatus;
  page: number;
  pageSize: number;
  sort?: 'name' | 'status' | 'createdAt' | 'lastCheckedAt';
  order?: 'asc' | 'desc';
}

export interface CheckListParams {
  status?: CheckStatus;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export interface IncidentListParams {
  status: 'open' | 'resolved' | 'all';
  monitorId?: string;
  page: number;
  pageSize: number;
}

export const queryKeys = {
  session: ['session'] as const,
  dashboard: ['dashboard'] as const,
  settings: ['settings'] as const,
  monitors: {
    all: ['monitors'] as const,
    list: (params: MonitorListParams) => ['monitors', 'list', params] as const,
    detail: (id: string) => ['monitors', 'detail', id] as const,
    checks: (id: string, params: CheckListParams) =>
      ['monitors', 'detail', id, 'checks', params] as const,
    stats: (id: string, range: StatsRange) => ['monitors', 'detail', id, 'stats', range] as const,
  },
  incidents: {
    all: ['incidents'] as const,
    list: (params: IncidentListParams) => ['incidents', 'list', params] as const,
  },
};
