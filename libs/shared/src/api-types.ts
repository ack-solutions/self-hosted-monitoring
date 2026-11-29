import type {
  CheckStatus,
  ErrorCategory,
  HttpMethod,
  IncidentResolution,
  MonitorStatus,
  StatsRange,
  ThemePreference,
} from './domain.js';

export type IsoDateString = string;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  details?: string[];
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  themePreference: ThemePreference;
  createdAt: IsoDateString;
}

export interface SessionInfo {
  user: UserProfile;
  expiresAt: IsoDateString;
}

export interface AppSettings {
  defaultIntervalSeconds: number;
  defaultTimeoutMs: number;
  defaultExpectedStatus: number;
  updatedAt: IsoDateString;
}

export interface Monitor {
  id: string;
  name: string;
  url: string;
  method: HttpMethod;
  expectedStatus: number;
  intervalSeconds: number;
  timeoutMs: number;
  description: string | null;
  enabled: boolean;
  status: MonitorStatus;
  statusChangedAt: IsoDateString;
  lastCheckedAt: IsoDateString | null;
  lastResponseTimeMs: number | null;
  lastStatusCode: number | null;
  lastErrorCategory: ErrorCategory | null;
  lastErrorMessage: string | null;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface MonitorInput {
  name: string;
  url: string;
  method: HttpMethod;
  expectedStatus: number;
  intervalSeconds: number;
  timeoutMs: number;
  description?: string | null;
  enabled: boolean;
}

export interface CheckResult {
  id: string;
  monitorId: string;
  checkedAt: IsoDateString;
  status: CheckStatus;
  statusCode: number | null;
  responseTimeMs: number | null;
  errorCategory: ErrorCategory | null;
  errorMessage: string | null;
}

export interface Incident {
  id: string;
  monitorId: string;
  monitorName: string;
  startedAt: IsoDateString;
  resolvedAt: IsoDateString | null;
  resolution: IncidentResolution | null;
  durationMs: number;
  causeCategory: ErrorCategory | null;
  causeMessage: string | null;
}

export interface UptimeSummary {
  upChecks: number;
  downChecks: number;
  uptimePercent: number | null;
}

export interface MonitorStatsBucket {
  bucketStart: IsoDateString;
  avgResponseTimeMs: number | null;
  maxResponseTimeMs: number | null;
  upChecks: number;
  downChecks: number;
}

export interface MonitorStats {
  range: StatsRange;
  from: IsoDateString;
  to: IsoDateString;
  bucketSeconds: number;
  uptime: UptimeSummary;
  avgResponseTimeMs: number | null;
  buckets: MonitorStatsBucket[];
}

export interface ActivityEvent {
  type: 'incident_opened' | 'incident_resolved';
  at: IsoDateString;
  incidentId: string;
  monitorId: string;
  monitorName: string;
  resolution: IncidentResolution | null;
  causeCategory: ErrorCategory | null;
}

export interface DashboardSummary {
  generatedAt: IsoDateString;
  counts: Record<MonitorStatus, number> & { total: number };
  uptime24h: UptimeSummary;
  activeIncidents: Incident[];
  recentActivity: ActivityEvent[];
  responseTimeTrend: {
    bucketSeconds: number;
    buckets: {
      bucketStart: IsoDateString;
      avgResponseTimeMs: number | null;
      upChecks: number;
      downChecks: number;
    }[];
  };
}
