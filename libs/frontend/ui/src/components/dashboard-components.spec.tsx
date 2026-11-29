import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { StatusDonut } from '../charts/StatusDonut.js';
import { UptimeGauge } from '../charts/UptimeGauge.js';
import { createAppTheme } from '../theme/create-app-theme.js';
import { ActivityTimeline } from './ActivityTimeline.js';
import { KpiStrip } from './KpiStrip.js';

const theme = createAppTheme();
const renderThemed = (node: ReactNode) =>
  render(<ThemeProvider theme={theme}>{node}</ThemeProvider>);

describe('KpiStrip', () => {
  it('renders each value and links items that have a destination', () => {
    renderThemed(
      <KpiStrip
        ariaLabel="Summary"
        items={[
          {
            key: 'up',
            label: 'Up',
            value: 4,
            icon: <CheckCircleRounded />,
            tone: 'up',
            href: '/monitors?status=up',
          },
          { key: 'down', label: 'Down', value: 1, icon: <CheckCircleRounded />, tone: 'down' },
        ]}
      />,
    );
    expect(screen.getByRole('region', { name: 'Summary' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Up\s*4/ })).toHaveAttribute(
      'href',
      '/monitors?status=up',
    );
    expect(screen.getByText('Down')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Down/ })).not.toBeInTheDocument();
  });
});

describe('UptimeGauge', () => {
  it.each([
    [99.95, 'Uptime 99.95%. Meets the 99.9% target.'],
    [99.5, 'Uptime 99.5%. Below the 99.9% target.'],
    [80, 'Uptime 80%. Below 99%.'],
    [null, 'Uptime No data. No checks yet.'],
  ])('describes %s in words', (percent, label) => {
    renderThemed(<UptimeGauge percent={percent} caption="uptime" />);
    expect(screen.getByRole('figure', { name: label })).toBeInTheDocument();
  });
});

describe('StatusDonut', () => {
  it('summarises every status in text', () => {
    renderThemed(<StatusDonut counts={{ up: 3, down: 1, pending: 0, paused: 2 }} />);
    expect(
      screen.getByRole('figure', { name: '6 monitors: 3 up, 1 down, 0 pending, 2 paused.' }),
    ).toBeInTheDocument();
  });
});

describe('ActivityTimeline', () => {
  it('lists events in order with their times', () => {
    renderThemed(
      <ActivityTimeline
        ariaLabel="Activity"
        items={[
          {
            id: '1',
            icon: <CheckCircleRounded />,
            tone: 'up',
            title: 'API recovered',
            time: '2026-01-01T10:00:00Z',
            timeLabel: '5 minutes ago',
          },
          {
            id: '2',
            icon: <CheckCircleRounded />,
            tone: 'down',
            title: 'API went down',
            time: '2026-01-01T09:50:00Z',
            timeLabel: '15 minutes ago',
          },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('API recovered');
    expect(items[1]).toHaveTextContent('15 minutes ago');
  });
});
