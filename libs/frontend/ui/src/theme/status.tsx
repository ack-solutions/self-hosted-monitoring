import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorRounded from '@mui/icons-material/ErrorRounded';
import HourglassTopRounded from '@mui/icons-material/HourglassTopRounded';
import PauseCircleRounded from '@mui/icons-material/PauseCircleRounded';
import type { SvgIconComponent } from '@mui/icons-material';
import type { MonitorStatus } from '@shm/shared';

export interface StatusMeta {
  label: string;
  description: string;
  Icon: SvgIconComponent;
}

export const STATUS_META: Record<MonitorStatus, StatusMeta> = {
  up: { label: 'Up', description: 'The last check succeeded.', Icon: CheckCircleRounded },
  down: { label: 'Down', description: 'The last check failed.', Icon: ErrorRounded },
  pending: {
    label: 'Pending',
    description: 'Waiting for the first check to finish.',
    Icon: HourglassTopRounded,
  },
  paused: { label: 'Paused', description: 'Checks are paused.', Icon: PauseCircleRounded },
};

export const STATUS_DISPLAY_ORDER: MonitorStatus[] = ['up', 'down', 'pending', 'paused'];
