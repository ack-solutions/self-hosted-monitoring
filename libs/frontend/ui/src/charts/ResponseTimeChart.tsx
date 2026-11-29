import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { LineChart } from '@mui/x-charts/LineChart';
import ShowChartRounded from '@mui/icons-material/ShowChartRounded';
import { EmptyState } from '../components/states.js';
import { formatResponseTime } from '../format/format.js';

export interface ResponseTimePoint {
  time: string;
  value: number | null;
}

export interface ResponseTimeChartProps {
  points: ResponseTimePoint[];
  showDate?: boolean;
  height?: number;
  label?: string;
}

const timeLabel = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const fullLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function ResponseTimeChart({
  points,
  showDate = false,
  height = 240,
  label = 'Average response time',
}: ResponseTimeChartProps) {
  const theme = useTheme();
  const values = points.map((p) => p.value).filter((v): v is number => v !== null);

  if (values.length === 0) {
    return (
      <EmptyState
        compact
        icon={<ShowChartRounded />}
        title="No response times yet"
        description="Response times appear here after successful checks."
      />
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const summary = `${label}: lowest ${formatResponseTime(min)}, highest ${formatResponseTime(max)}, average ${formatResponseTime(avg)}.`;

  return (
    <Box component="figure" sx={{ m: 0 }} aria-label={summary}>
      <Box sx={{ width: '100%', height }} aria-hidden>
        <LineChart
          height={height}
          margin={{ top: 12, right: 12, bottom: 4, left: 4 }}
          grid={{ horizontal: true }}
          hideLegend
          skipAnimation
          xAxis={[
            {
              scaleType: 'time',
              data: points.map((p) => new Date(p.time)),
              valueFormatter: (value: Date, context) =>
                context.location === 'tooltip'
                  ? fullLabel.format(value)
                  : (showDate ? dateLabel : timeLabel).format(value),
              tickNumber: 6,
            },
          ]}
          yAxis={[{ valueFormatter: (value: number) => `${value} ms`, width: 60, min: 0 }]}
          series={[
            {
              data: points.map((p) => p.value),
              label,
              color: theme.palette.primary.main,
              showMark: ({ index }) =>
                points[index]?.value != null &&
                points[index - 1]?.value == null &&
                points[index + 1]?.value == null,
              area: true,
              connectNulls: false,
              valueFormatter: (value) =>
                value === null ? 'No successful checks' : formatResponseTime(value),
            },
          ]}
          sx={{
            '& .MuiLineChart-area': { fillOpacity: 0.12 },
            '& .MuiLineChart-line': { strokeWidth: 2.25 },
          }}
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
