import ShowChartRounded from '@mui/icons-material/ShowChartRounded';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { BarChart } from '@mui/x-charts/BarChart';
import { EmptyState } from '../components/states.js';

export interface ChecksBucket {
  bucketStart: string;
  upChecks: number;
  downChecks: number;
}

const timeLabel = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const fullLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function ChecksBarChart({
  buckets,
  height = 220,
}: {
  buckets: ChecksBucket[];
  height?: number;
}) {
  const theme = useTheme();
  const up = buckets.reduce((sum, b) => sum + b.upChecks, 0);
  const down = buckets.reduce((sum, b) => sum + b.downChecks, 0);

  if (up + down === 0) {
    return (
      <EmptyState
        compact
        icon={<ShowChartRounded />}
        title="No checks yet"
        description="Completed checks appear here."
      />
    );
  }

  const summary = `${up.toLocaleString()} successful and ${down.toLocaleString()} failed checks.`;
  return (
    <Box component="figure" sx={{ m: 0 }} aria-label={summary}>
      <Box sx={{ display: 'flex', gap: 2, mb: 1 }} aria-hidden>
        {[
          { label: 'Up', color: theme.palette.status.up.solid },
          { label: 'Down', color: theme.palette.status.down.solid },
        ].map((item) => (
          <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: item.color }} />
            <Typography variant="caption" color="text.secondary">
              {item.label}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box aria-hidden>
        <BarChart
          height={height}
          margin={{ top: 8, right: 20, bottom: 4, left: 4 }}
          grid={{ horizontal: true }}
          hideLegend
          skipAnimation
          borderRadius={4}
          xAxis={[
            {
              scaleType: 'band',
              data: buckets.map((b) => new Date(b.bucketStart)),
              valueFormatter: (value: Date, context) =>
                context.location === 'tooltip' ? fullLabel.format(value) : timeLabel.format(value),
              tickLabelInterval: (_value, index) => index % 4 === 0,
              categoryGapRatio: 0.35,
            },
          ]}
          yAxis={[{ width: 40, tickMinStep: 1 }]}
          series={[
            {
              data: buckets.map((b) => b.upChecks),
              label: 'Up',
              stack: 'checks',
              color: theme.palette.status.up.solid,
            },
            {
              data: buckets.map((b) => b.downChecks),
              label: 'Down',
              stack: 'checks',
              color: theme.palette.status.down.solid,
            },
          ]}
        />
      </Box>
      <Typography
        component="figcaption"
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mt: 1 }}
      >
        {summary}
      </Typography>
    </Box>
  );
}
