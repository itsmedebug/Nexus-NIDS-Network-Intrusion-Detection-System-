// NEXUS NIDS - Overview Page
// Restored pre-Design-Reset Graphite Edition design.
//
// Layout:
//   Row 1: Six KPI MetricCards (grid-cols-1 sm:grid-cols-2 lg:grid-cols-3)
//   Row 2: TrafficChart (col-span-2) + ThreatDistributionChart (col-span-1)
//   Row 3: Recent Security Alerts (col-span-2) + Top Source IPs + Top Dest Ports
//   Row 4: Recent Network Events (col-span-2) + System Health + Model Status
//   Row 5: Recent Activity Timeline (full width)
// Staggered motion.div animations on each section, respecting prefers-reduced-motion.

import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Server,
  Target,
  RefreshCw,
  Download,
  ChevronRight,
  ShieldAlert,
  HardDrive,
  LayoutDashboard,
  Clock,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { MetricCard } from '../components/charts/MetricCard';
import { TrafficChart } from '../components/charts/TrafficChart';
import { ThreatDistributionChart } from '../components/charts/ThreatDistributionChart';
import { ModelStatusGrid } from '../components/charts/ModelStatusCard';
import { DataTable, createColumnHelper } from '../components/ui/Table';
import { formatNumber, formatRelativeTime, formatPercentage } from '../utils';
import type { Severity, TrafficDataPoint, ThreatDistribution, TopEntity, NetworkEvent } from '../types';
import {
  MOCK_NETWORK_FLOWS,
  MOCK_TRAFFIC_DATA,
  MOCK_THREAT_DISTRIBUTION,
  MOCK_TOP_SOURCE_IPS,
  MOCK_TOP_DEST_PORTS,
  MOCK_NETWORK_EVENTS,
  MOCK_SECURITY_ALERTS,
  MOCK_MODELS,
  TIME_RANGES,
  DEMO_MODE_LABEL,
} from '../constants';

const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================================================================
// Deterministic sparkline generator — coherent trend + subtle noise
// Produces stable, professional mini-trend lines inside KPI cards.
// ============================================================================

const generateSparkline = (base: number, variance = 0.12, points = 20): number[] => {
  const trendSlope = (Math.random() - 0.5) * 0.08; // slight directional bias
  return Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    const trend = base * (1 + trendSlope * t);
    const noise = (Math.random() - 0.5) * variance * base;
    return Math.max(Math.floor(trend + noise), 1);
  });
};

// ============================================================================
// KPI Metric Card row data
// ============================================================================

interface MetricCardItem {
  title: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon: React.ReactNode;
  iconColor?: string;
  sparklineData?: number[];
  sparklineColor?: string;
  onClick?: () => void;
  variant?: 'default' | 'critical' | 'high' | 'medium' | 'low';
}

// ============================================================================
// Sub-table column helpers
// ============================================================================

const alertColumnHelper = createColumnHelper<{
  alertId: string;
  severity: Severity;
  attackType: string;
  sourceIp: string;
  destinationIp: string;
  detectionEngine: string;
  timestamp: string;
  status: string;
}>();

const alertColumns = [
  alertColumnHelper.accessor('alertId', { header: 'Alert ID' }),
  alertColumnHelper.accessor('severity', {
    header: 'Severity',
    cell: ({ row }) => (
      <Badge variant="severity" severity={row.severity as Severity} className="text-[10px]">
        {row.severity}
      </Badge>
    ),
  }),
  alertColumnHelper.accessor('attackType', { header: 'Attack Type' }),
  alertColumnHelper.accessor('sourceIp', { header: 'Source IP' }),
  alertColumnHelper.accessor('destinationIp', { header: 'Destination IP' }),
  alertColumnHelper.accessor('detectionEngine', { header: 'Engine' }),
  alertColumnHelper.display('timestamp', ({ getValue }) => formatRelativeTime(getValue()), {
    header: 'Time',
  }),
  alertColumnHelper.accessor('status', { header: 'Status' }),
];

const topIpColumnHelper = createColumnHelper<TopEntity & { rank: number }>();
const topIpColumns = [
  topIpColumnHelper.display('rank', ({ index }) => index + 1, { header: '#' }),
  topIpColumnHelper.accessor('value', { header: 'Source IP' }),
  topIpColumnHelper.accessor('count', {
    header: 'Flows',
    cell: ({ row }: { row: TopEntity & { rank: number } }) => formatNumber(row.count),
  }),
];

const topPortColumnHelper = createColumnHelper<TopEntity & { rank: number }>();
const topPortColumns = [
  topPortColumnHelper.display('rank', ({ index }) => index + 1, { header: '#' }),
  topPortColumnHelper.accessor('value', { header: 'Destination Port' }),
  topPortColumnHelper.accessor('count', {
    header: 'Flows',
    cell: ({ row }: { row: TopEntity & { rank: number } }) => formatNumber(row.count),
  }),
];

const eventColumnHelper = createColumnHelper<NetworkEvent>();
const eventColumns = [
  eventColumnHelper.accessor('type', {
    header: 'Type',
    cell: ({ row }) => {
      const icons: Record<string, React.ReactNode> = {
        connection: <Activity className="w-3 h-3 text-nexus-low" />,
        alert: <AlertCircle className="w-3 h-3 text-nexus-critical" />,
        anomaly: <AlertTriangle className="w-3 h-3 text-nexus-high" />,
        scan: <Target className="w-3 h-3 text-nexus-primary" />,
        blocked: <AlertCircle className="w-3 h-3 text-nexus-medium" />,
      };
      return (
        <span className="flex items-center gap-2">
          {icons[row.type] ?? <Activity className="w-3 h-3 text-nexus-textMuted" />}&nbsp;{row.type}
        </span>
      );
    },
  }),
  eventColumnHelper.accessor('sourceIp', { header: 'Source IP' }),
  eventColumnHelper.accessor('destinationIp', { header: 'Destination IP' }),
  eventColumnHelper.accessor('description', { header: 'Description' }),
  eventColumnHelper.accessor('severity', {
    header: 'Severity',
    cell: ({ row }) => (
      <Badge variant="severity" severity={row.severity as Severity} className="text-[10px]">
        {row.severity}
      </Badge>
    ),
  }),
  eventColumnHelper.display('timestamp', ({ getValue }) => formatRelativeTime(getValue()), {
    header: 'Time',
  }),
];

// ============================================================================
// Overview Page
// ============================================================================

export function Overview() {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = React.useState('24h');

  // ===== KPI Metrics =====
  const totalFlows = MOCK_NETWORK_FLOWS.length;
  const threatsDetected = MOCK_NETWORK_FLOWS.filter((f) => f.classification !== 'Benign').length;
  const criticalAlerts = MOCK_SECURITY_ALERTS.filter((a) => a.severity === 'Critical').length;
  const detectionAccuracy = MOCK_MODELS[0].accuracy;
  const activeHosts = new Set(MOCK_NETWORK_FLOWS.map((f) => f.sourceIp)).size;
  const activeModels = MOCK_MODELS.filter((m) => m.status === 'Active').length;

  const kpiCards: MetricCardItem[] = [
    {
      title: 'Network Flows',
      value: totalFlows,
      trend: 12.4,
      trendLabel: 'vs last period',
      icon: <Activity className="w-5 h-5" />,
      iconColor: 'nexus-primary',
      sparklineData: generateSparkline(totalFlows / 20),
      sparklineColor: 'nexus-primary',
      variant: 'default',
      onClick: () => navigate('/monitoring'),
    },
    {
      title: 'Threats Detected',
      value: threatsDetected,
      trend: -8.2,
      trendLabel: 'vs last period',
      icon: <AlertCircle className="w-5 h-5" />,
      iconColor: 'nexus-critical',
      sparklineData: generateSparkline(threatsDetected / 5 || 10),
      sparklineColor: 'nexus-critical',
      variant: threatsDetected > 0 ? 'high' : 'low',
      onClick: () => navigate('/alerts'),
    },
    {
      title: 'Critical Alerts',
      value: criticalAlerts,
      trend: criticalAlerts > 0 ? 24.0 : 0,
      trendLabel: 'vs last period',
      icon: <ShieldAlert className="w-5 h-5" />,
      iconColor: 'nexus-critical',
      sparklineData: generateSparkline(criticalAlerts || 5),
      sparklineColor: 'nexus-critical',
      variant: criticalAlerts > 0 ? 'critical' : 'low',
      onClick: () => navigate('/alerts?severity=Critical'),
    },
    {
      title: 'Detection Accuracy',
      value: formatPercentage(detectionAccuracy * 100),
      trend: 1.2,
      trendLabel: 'vs last period',
      icon: <Target className="w-5 h-5" />,
      iconColor: 'nexus-low',
      sparklineData: generateSparkline(95, 0.05),
      sparklineColor: 'nexus-low',
      variant: 'low',
      onClick: () => navigate('/models'),
    },
    {
      title: 'Active Hosts',
      value: activeHosts,
      trend: 5.3,
      trendLabel: 'vs last period',
      icon: <HardDrive className="w-5 h-5" />,
      iconColor: 'nexus-cyan',
      sparklineData: generateSparkline(activeHosts / 3 || 10),
      sparklineColor: 'nexus-cyan',
      variant: 'default',
      onClick: () => navigate('/topology'),
    },
    {
      title: 'Models Active',
      value: `${activeModels}/${MOCK_MODELS.length}`,
      trend: 0,
      trendLabel: 'vs last period',
      icon: <LayoutDashboard className="w-5 h-5" />,
      iconColor: 'nexus-purple',
      sparklineData: generateSparkline(activeModels || 1, 0.1),
      sparklineColor: 'nexus-purple',
      variant: activeModels === MOCK_MODELS.length ? 'low' : 'medium',
      onClick: () => navigate('/models'),
    },
  ];

  const handleTimeRangeChange = (range: string) => {
    setTimeRange(range);
  };

  const handleRefresh = () => {
    // Data is mock-based; refresh is a no-op beyond re-render
  };

  const handleExport = () => {
    // Export is demo-only
  };

  const topSourceIPs = MOCK_TOP_SOURCE_IPS.slice(0, 5).map((ip, index) => ({ ...ip, rank: index + 1 }));
  const topDestPorts = MOCK_TOP_DEST_PORTS.slice(0, 5).map((port, index) => ({ ...port, rank: index + 1 }));

  const pageContent = (
    <div className="space-y-5" role="main">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-xl font-semibold text-nexus-textPrimary whitespace-normal">Security Command Center</h1>
          <p className="text-xs text-nexus-textMuted mt-1">
            Unified visibility into network activity, threats, and AI detection
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            options={TIME_RANGES.map((r) => ({ value: r.value, label: r.label }))}
            value={timeRange}
            onValueChange={handleTimeRangeChange}
            className="w-[150px]"
          />
          <Button variant="ghost" size="sm" onClick={handleRefresh} className="hidden sm:flex">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </motion.div>

      {/* Row 1: Six KPI Metric Cards */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15, delay: 0.05 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 min-w-0"
      >
        {kpiCards.map((card) => (
          <MetricCard
            key={card.title}
            title={card.title}
            value={card.value}
            trend={card.trend}
            trendLabel={card.trendLabel}
            icon={card.icon}
            iconColor={card.iconColor}
            sparklineData={card.sparklineData}
            sparklineColor={card.sparklineColor}
            onClick={card.onClick}
            variant={card.variant}
          />
        ))}
      </motion.div>

      {/* Row 2: Main Charts */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15, delay: 0.1 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-w-0"
      >
        <div className="lg:col-span-2 min-w-0">
          <TrafficChart
            data={MOCK_TRAFFIC_DATA as TrafficDataPoint[]}
            timeRange={timeRange}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>
        <div className="min-w-0">
          <ThreatDistributionChart
            data={MOCK_THREAT_DISTRIBUTION as ThreatDistribution[]}
            onCategoryClick={(category) => {
              navigate(`/alerts?attackType=${category}`);
            }}
          />
        </div>
      </motion.div>

      {/* Row 3: Secondary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15, delay: 0.15 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-w-0"
      >
        <Card className="lg:col-span-2 h-full min-w-0">
          <CardHeader className="flex items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-nexus-critical" />
              <CardTitle className="text-sm font-semibold text-nexus-textPrimary">
                Recent Security Alerts
              </CardTitle>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/alerts')}
              className="hidden sm:inline-flex"
            >
              View All <ChevronRight className="w-3 h-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="p-0 min-w-0">
            <DataTable
              columns={alertColumns}
              data={MOCK_SECURITY_ALERTS.map((a) => ({
                alertId: a.alertId,
                severity: a.severity,
                attackType: a.attackType,
                sourceIp: a.sourceIp,
                destinationIp: a.destinationIp,
                detectionEngine: a.detectionEngine,
                timestamp: a.timestamp,
                status: a.status,
              }))}
              searchable={false}
              filterable={false}
              sortable={false}
              pagination={false}
              selectable={false}
              emptyMessage="No recent alerts"
              loading={false}
            />
          </CardContent>
        </Card>
        <Card className="h-full min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 whitespace-normal">
              <Server className="w-4 h-4 text-nexus-cyan" />
              Top Source IPs
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 min-w-0">
            <DataTable
              columns={topIpColumns}
              data={topSourceIPs}
              searchable={false}
              filterable={false}
              sortable={false}
              pagination={false}
              selectable={false}
              emptyMessage="No data"
            />
          </CardContent>
        </Card>
        <Card className="h-full min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 whitespace-normal">
              <Target className="w-4 h-4 text-nexus-primary" />
              Top Dest Ports
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 min-w-0">
            <DataTable
              columns={topPortColumns}
              data={topDestPorts}
              searchable={false}
              filterable={false}
              sortable={false}
              pagination={false}
              selectable={false}
              emptyMessage="No data"
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Row 4: Events + System Health + Model Status */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15, delay: 0.2 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-w-0"
      >
        <Card className="lg:col-span-2 h-full min-w-0">
          <CardHeader className="flex items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-nexus-textMuted" />
              <CardTitle className="text-sm font-semibold text-nexus-textPrimary">
                Recent Network Events
              </CardTitle>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/monitoring')}>
              View All
            </Button>
          </CardHeader>
          <CardContent className="p-0 min-w-0">
            <DataTable
              columns={eventColumns}
              data={MOCK_NETWORK_EVENTS}
              searchable={false}
              filterable={false}
              sortable={false}
              pagination={false}
              selectable={false}
              emptyMessage="No recent events"
              loading={false}
            />
          </CardContent>
        </Card>
        <Card className="h-full min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Server className="w-4 h-4 text-nexus-textMuted" />
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
              <div className="rounded-md border border-nexus-border bg-nexus-elevated p-2">
                <p className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-tighter leading-none">API Server</p>
                <p className="text-sm font-semibold text-nexus-low whitespace-nowrap leading-none">Healthy</p>
              </div>
              <div className="rounded-md border border-nexus-border bg-nexus-elevated p-2">
                <p className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-tighter leading-none">Data Pipeline</p>
                <p className="text-sm font-semibold text-nexus-low whitespace-nowrap leading-none">Processing</p>
              </div>
              <div className="rounded-md border border-nexus-border bg-nexus-elevated p-2">
                <p className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-tighter leading-none">Models Active</p>
                <p className="text-sm font-semibold text-nexus-textPrimary whitespace-nowrap leading-none">
                  {activeModels}/{MOCK_MODELS.length}
                </p>
              </div>
              <div className="rounded-md border border-nexus-border bg-nexus-elevated p-2">
                <p className="text-[10px] font-medium text-nexus-textMuted uppercase tracking-tighter leading-none">Detection Engine</p>
                <p className="text-sm font-semibold text-nexus-textPrimary whitespace-nowrap leading-none">Running</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3 h-full min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4 text-nexus-textMuted" />
              Model Status
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 min-w-0">
            <ModelStatusGrid />
          </CardContent>
        </Card>
      </motion.div>

      {/* Row 5: Recent Activity Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15, delay: 0.25 }}
        className="min-w-0"
      >
        <Card className="h-full min-w-0">
          <CardHeader className="flex items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-nexus-textMuted" />
              <CardTitle className="text-sm font-semibold text-nexus-textPrimary">
                Recent Activity Timeline
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-3 min-w-0">
            <div className="space-y-3">
              {MOCK_SECURITY_ALERTS.slice(0, 6).map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-start gap-3 border-l-2 border-nexus-border pl-4 py-2"
                >
                  <div className="flex items-center gap-1">
                    <Badge variant="severity" severity={alert.severity as Severity} className="text-[10px] px-2 py-0.5">
                      {alert.severity}
                    </Badge>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-nexus-textPrimary leading-tight">
                      {alert.description}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-nexus-textMuted font-mono">{alert.sourceIp}</span>
                      <span className="text-[10px] text-nexus-textMuted">→</span>
                      <span className="text-[10px] text-nexus-textMuted font-mono">{alert.destinationIp}</span>
                      <span className="text-[10px] text-nexus-textMuted">{formatRelativeTime(alert.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Demo mode indicator */}
      <div className="demo-badge mt-3 inline-flex">
        <AlertTriangle className="w-3 h-3" />
        {DEMO_MODE_LABEL}
      </div>
    </div>
  );

  if (prefersReducedMotion) {
    return pageContent;
  }

  return (
    <div className="animate-in" style={{ animationDuration: '0.15s' }}>
      {pageContent}
    </div>
  );
}
