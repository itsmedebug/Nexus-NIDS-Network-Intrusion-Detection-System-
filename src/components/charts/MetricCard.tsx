// NEXUS NIDS - Metric Card Component
// Premium sparkline rendering: clean single-line trend sparklines
// inside KPI cards. No decorative fills, no broken polygon artifacts.

import * as React from 'react';
import { TrendingUp, TrendingDown, Minus, ExternalLink } from 'lucide-react';
import { cn } from '../../utils';
import { Card, CardContent } from '../ui/Card';
import { Tooltip, TooltipTrigger, TooltipContent } from '../ui/Tooltip';
import { formatNumber } from '../../utils';

interface MetricCardProps {
  title: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon: React.ReactNode;
  iconColor?: string;
  sparklineData?: number[];
  sparklineColor?: string;
  onClick?: () => void;
  tooltip?: string;
  variant?: 'default' | 'critical' | 'high' | 'medium' | 'low';
}

export function MetricCard({
  title,
  value,
  trend,
  trendLabel = 'vs last period',
  icon,
  iconColor = 'nexus-primary',
  sparklineData,
  sparklineColor = 'nexus-primary',
  onClick,
  tooltip,
  variant = 'default',
}: MetricCardProps) {
  const trendDirection = trend ? (trend > 0 ? 'up' : trend < 0 ? 'down' : 'neutral') : 'neutral';
  const trendColor = trendDirection === 'up' ? 'nexus-low' : trendDirection === 'down' ? 'nexus-critical' : 'nexus-textMuted';
  const TrendIcon = trendDirection === 'up' ? TrendingUp : trendDirection === 'down' ? TrendingDown : Minus;

  const variantStyles = {
    default: 'border-nexus-border hover:border-nexus-border-hover',
    critical: 'border-nexus-critical/30 hover:border-nexus-critical/50',
    high: 'border-nexus-high/30 hover:border-nexus-high/50',
    medium: 'border-nexus-medium/30 hover:border-nexus-medium/50',
    low: 'border-nexus-low/30 hover:border-nexus-low/50',
  };

  return (
    <Tooltip disableHoverableContent={!!onClick}>
      <TooltipTrigger asChild>
        <Card
          className={cn(
            'metric-card cursor-pointer relative overflow-hidden min-w-0',
            variantStyles[variant],
            onClick && 'hover:shadow-nexus-elevated'
          )}
          onClick={onClick}
        >
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-nexus-textSecondary whitespace-normal leading-tight">{title}</p>
                <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl font-bold text-nexus-textPrimary tabular-nums whitespace-nowrap">
                    {typeof value === 'number' ? formatNumber(value) : value}
                  </span>
                  {trend !== undefined && trend !== 0 && (
                    <span className={cn('flex items-center gap-1 text-xs font-medium whitespace-nowrap', `text-${trendColor}`)}>
                      <TrendIcon className="w-3 h-3 flex-shrink-0" />
                      {Math.abs(trend).toFixed(1)}%
                    </span>
                  )}
                </div>
                {trend !== undefined && (
                  <p className="mt-1 text-xs text-nexus-textMuted">{trendLabel}</p>
                )}
              </div>
              <div className={cn('flex-shrink-0 p-2 rounded-lg', `bg-${iconColor}/15`, `text-${iconColor}`)}>
                {icon}
              </div>
            </div>

            {sparklineData && sparklineData.length > 1 && (
              <div className="mt-4 h-12" aria-hidden="true">
                <svg
                  viewBox={`0 0 ${sparklineData.length * 4} 48`}
                  preserveAspectRatio="none"
                  className="w-full h-full"
                >
                  <path
                    d={generateSparklinePath(sparklineData)}
                    stroke={sparklineColor === 'nexus-primary' ? '#7798B6' : sparklineColor === 'nexus-critical' ? '#A84440' : sparklineColor === 'nexus-low' ? '#548C60' : sparklineColor === 'nexus-cyan' ? '#7798B6' : sparklineColor === 'nexus-purple' ? '#8778AA' : sparklineColor}
                    strokeWidth="1.5"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}

            {onClick && (
              <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <ExternalLink className="w-4 h-4 text-nexus-textMuted" />
              </div>
            )}
          </CardContent>
        </Card>
      </TooltipTrigger>
      {tooltip && (
        <TooltipContent side="top" align="center" className="bg-nexus-elevated border border-nexus-border text-nexus-textPrimary max-w-xs">
          {tooltip}
        </TooltipContent>
      )}
    </Tooltip>
  );
}

function generateSparklinePath(data: number[]): string {
  if (data.length < 2) return '';
  const stepX = 4;
  const height = 48;
  const padding = 6;
  const maxAmplitude = height - 2 * padding;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  return data
    .map((value, i) => {
      const x = i * stepX;
      const y = height - padding - ((value - min) / range) * maxAmplitude;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');
}
