import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createAppTheme } from '../theme/create-app-theme.js';
import { StatusBadge } from './StatusBadge.js';
import { UptimeBar } from './UptimeBar.js';

const theme = createAppTheme();

describe('StatusBadge', () => {
  it.each([
    ['up', 'Up'],
    ['down', 'Down'],
    ['pending', 'Pending'],
    ['paused', 'Paused'],
  ] as const)('shows a text label for the %s status', (status, label) => {
    render(
      <ThemeProvider theme={theme}>
        <StatusBadge status={status} />
      </ThemeProvider>,
    );
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe('UptimeBar', () => {
  it('exposes a text summary to assistive technology', () => {
    render(
      <ThemeProvider theme={theme}>
        <UptimeBar
          summary="50% uptime in the last 24 hours"
          buckets={[
            {
              bucketStart: '2026-01-01T00:00:00Z',
              avgResponseTimeMs: 10,
              maxResponseTimeMs: 10,
              upChecks: 1,
              downChecks: 0,
            },
            {
              bucketStart: '2026-01-01T00:15:00Z',
              avgResponseTimeMs: null,
              maxResponseTimeMs: null,
              upChecks: 0,
              downChecks: 1,
            },
          ]}
        />
      </ThemeProvider>,
    );
    expect(
      screen.getByRole('img', { name: '50% uptime in the last 24 hours' }),
    ).toBeInTheDocument();
  });
});
