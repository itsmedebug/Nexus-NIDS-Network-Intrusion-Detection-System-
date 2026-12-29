// NEXUS NIDS - Threat Distribution Chart Component
// Professional enterprise-style donut / ring chart.
// Clean ring thickness, balanced sizing, subtle segment separators,
// muted professional palette, clean legend below.

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '../../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { formatNumber, formatPercentage, getClassificationLabel } from '../../utils';
import type { ThreatDistribution } from '../../types';
import { CLASSIFICATION_COLORS, CHART_COLORS } from '../../constants';

interface ThreatDistributionChartProps {
  data: ThreatDistribution[];
  onCategoryClick?: (category: string) => void;
  className?: string;
}

function ThreatTooltip({ active, payload }: any) {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-nexus-card border border-nexus-border rounded-lg p-3 shadow-nexus-elevated min-w-[210px]">
        <div className="flex items-center gap-2 mb-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: CLASSIFICATION_COLORS[item.category as keyof typeof CLASSIFICATION_COLORS] }}
          />
          <span className="text-sm font-medium text-nexus-textPrimary">{getClassificationLabel(item.category)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-nexus-textMuted">Count:</span>
            <span className="text-nexus-textPrimary font-mono ml-1">{formatNumber(item.count)}</span>
          </div>
          <div>
            <span className="text-nexus-textMuted">Share:</span>
            <span className="text-nexus-textPrimary font-mono ml-1">{formatPercentage(item.percentage)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export function ThreatDistributionChart({ data, onCategoryClick, className }: ThreatDistributionChartProps) {
  const totalCount = data.reduce((sum, item) => sum + item.count, 0);

  if (!data || data.length === 0 || totalCount === 0) {
    return (
      <Card className={cn('h-full min-w-0', className)}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 whitespace-normal">
            Threat Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 min-w-0 flex items-center justify-center h-[300px]">
          <p className="text-nexus-textMuted text-sm">No threat data available</p>
        </CardContent>
      </Card>
    );
  }

  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.08) return null;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));

    return (
      <text
        x={x}
        y={y}
        fill={CHART_COLORS.textPrimary}
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        fontSize={10}
        fontWeight={600}
        pointerEvents="none"
        className="whitespace-normal"
      >
        {formatPercentage(percent * 100)}
      </text>
    );
  };

  return (
    <Card className={cn('h-full min-w-0', className)}>
      <CardHeader className="flex items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-nexus-critical" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <CardTitle className="text-sm font-semibold text-nexus-textPrimary whitespace-normal">Threat Distribution</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-3 min-w-0">
        <div className="flex flex-col items-center justify-center min-w-0">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={72}
                outerRadius={96}
                paddingAngle={2}
                dataKey="count"
                nameKey="category"
                label={renderLabel}
                labelLine={false}
                onMouseEnter={() => {}}
                onMouseLeave={() => {}}
                onClick={(_, index) => {
                  onCategoryClick?.(data[index].category);
                }}
              >
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={CLASSIFICATION_COLORS[data[index].category as keyof typeof CLASSIFICATION_COLORS]}
                    stroke={CHART_COLORS.surface}
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip content={<ThreatTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-6 min-w-0">
          {data.map((item) => (
            <button
              key={item.category}
              onClick={() => onCategoryClick?.(item.category)}
              className={cn(
                'flex items-center gap-2 text-xs font-medium transition-colors',
                'border border-nexus-border rounded-full px-2.5 py-1',
                'bg-nexus-card hover:bg-nexus-elevated cursor-pointer whitespace-nowrap'
              )}
              style={{
                color: CLASSIFICATION_COLORS[item.category as keyof typeof CLASSIFICATION_COLORS],
                borderColor: CLASSIFICATION_COLORS[item.category as keyof typeof CLASSIFICATION_COLORS] + '40',
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: CLASSIFICATION_COLORS[item.category as keyof typeof CLASSIFICATION_COLORS],
                }}
              />
              <span className="text-nexus-textSecondary">{getClassificationLabel(item.category)}</span>
              <span className="text-nexus-textMuted ml-1">{formatPercentage(item.percentage)}</span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
