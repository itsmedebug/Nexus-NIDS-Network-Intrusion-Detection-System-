// NEXUS NIDS - TrafficChart Component
// Professional time-series line chart.
// Incoming + Outgoing lines, Normal + Suspicious as subtle 10% area wash.
// Filters remain inside the chart header as checkbox toggles + time range Select.

import * as React from 'react';
import {
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '../../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Select } from '../ui/Select';
import { formatNumber } from '../../utils';
import type { TrafficDataPoint } from '../../types';

interface TrafficChartProps {
  data: TrafficDataPoint[];
  timeRange: string;
  onTimeRangeChange: (range: string) => void;
  className?: string;
}

// Premium Graphite + Slate Blue palette - aligned with CSS design tokens
const CHART_COLORS = {
  grid: '#303A45',      // --surface-border
  textMuted: '#737E8A',  // --text-muted
  textPrimary: '#E8EDF2', // --text-primary
  surface: '#11151A',    // --surface-base
};

const METRIC_COLORS = {
  incoming: '#7392AE',   // --color-primary (Slate Blue)
  outgoing: '#5A7A96',   // Slate Blue darker
  normal: '#75A88A',     // --color-ok (Success)
  suspicious: '#C99B59', // --color-warning (Warning)
};

const METRIC_LABELS: Record<string, string> = {
  incoming: 'Incoming',
  outgoing: 'Outgoing',
  normal: 'Normal',
  suspicious: 'Suspicious',
};

function TrafficTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-nexus-card border border-nexus-border rounded-lg p-3 shadow-nexus-elevated min-w-[210px]">
        <p className="text-[10px] font-medium text-nexus-textMuted mb-2 uppercase tracking-tighter">
          {new Date(label).toLocaleString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-nexus-textSecondary">{METRIC_LABELS[entry.name] || entry.name}:</span>
            <span className="font-mono text-nexus-textPrimary">{formatNumber(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

const formatXAxis = (value: string) => {
  const date = new Date(value);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatYAxis = (value: number) => {
  return formatNumber(value);
};

export function TrafficChart({ data, timeRange, onTimeRangeChange, className }: TrafficChartProps) {
  const [selectedMetrics, setSelectedMetrics] = React.useState<Set<string>>(new Set([
    'incoming',
    'outgoing',
    'normal',
    'suspicious',
  ]));

  const toggleMetric = (metric: string) => {
    const next = new Set(selectedMetrics);
    if (next.has(metric)) {
      next.delete(metric);
    } else {
      next.add(metric);
    }
    setSelectedMetrics(next);
  };

  return (
    <Card className={cn('h-full min-w-0', className)}>
      <CardHeader className="flex items-center justify-between gap-3 pb-3">
        <CardTitle className="flex items-center gap-2 whitespace-normal">
          Network Traffic Analysis
        </CardTitle>
        <Select
          options={[
            { value: '1h', label: '1 Hour' },
            { value: '6h', label: '6 Hours' },
            { value: '24h', label: '24 Hours' },
            { value: '7d', label: '7 Days' },
          ]}
          value={timeRange}
          onValueChange={onTimeRangeChange}
          className="w-[140px]"
        />
      </CardHeader>
      <CardContent className="p-3 min-w-0">
        <div className="flex flex-wrap items-center gap-4 mb-3 text-xs">
          {['incoming', 'outgoing', 'normal', 'suspicious'].map((metric) => (
            <label
              key={metric}
              className={cn(
                'flex items-center gap-2 cursor-pointer rounded-md p-1.5 transition-colors hover:bg-nexus-elevated/50',
                selectedMetrics.has(metric)
                  ? 'bg-nexus-primary/10 text-nexus-primary'
                  : 'text-nexus-textMuted'
              )}
            >
              <input
                type="checkbox"
                checked={selectedMetrics.has(metric)}
                onChange={() => toggleMetric(metric)}
                className={cn(
                  'w-4 h-4 rounded border-nexus-border text-nexus-primary focus:ring-nexus-primary',
                  selectedMetrics.has(metric) ? 'bg-nexus-primary border-nexus-primary' : 'bg-nexus-card'
                )}
              />
              {METRIC_LABELS[metric]}
            </label>
          ))}
        </div>
        <div className="mt-1 h-[340px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 28, left: 0, bottom: 8 }}>
              <CartesianGrid strokeWidth={1} stroke={CHART_COLORS.grid} vertical={false} />
              <XAxis
                dataKey="timestamp"
                tick={{ fill: CHART_COLORS.textMuted, fontSize: 10 }}
                axisLine={{ stroke: CHART_COLORS.grid }}
                tickLine={false}
                interval="preserveStartEnd"
                tickFormatter={formatXAxis}
              />
              <YAxis
                tick={{ fill: CHART_COLORS.textMuted, fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatYAxis}
                width={48}
              />
              <Tooltip content={<TrafficTooltip />} />
              {selectedMetrics.has('incoming') && (
                <Line
                  type="linear"
                  dataKey="incoming"
                  stroke={METRIC_COLORS.incoming}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  name="Incoming"
                  animationDuration={300}
                />
              )}
              {selectedMetrics.has('outgoing') && (
                <Line
                  type="linear"
                  dataKey="outgoing"
                  stroke={METRIC_COLORS.outgoing}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  name="Outgoing"
                  animationDuration={300}
                />
              )}
              {selectedMetrics.has('normal') && (
                <Area
                  type="linear"
                  dataKey="normal"
                  stroke={METRIC_COLORS.normal}
                  strokeWidth={1.5}
                  fill={METRIC_COLORS.normal}
                  fillOpacity={0.10}
                  dot={false}
                  activeDot={{ r: 4 }}
                  name="Normal"
                  animationDuration={300}
                />
              )}
              {selectedMetrics.has('suspicious') && (
                <Area
                  type="linear"
                  dataKey="suspicious"
                  stroke={METRIC_COLORS.suspicious}
                  strokeWidth={1.5}
                  fill={METRIC_COLORS.suspicious}
                  fillOpacity={0.10}
                  dot={false}
                  activeDot={{ r: 4 }}
                  name="Suspicious"
                  animationDuration={300}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
