// NEXUS NIDS - Reports Page

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  Download,
  Printer,
  X,
  ExternalLink,
  AlertTriangle,
  Server,
  Brain,
  ClipboardList,
  CheckCircle,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { DataTable, createColumnHelper } from '../components/ui/Table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
import { formatNumber, formatPercentage, formatRelativeTime, getClassificationColor, getClassificationLabel } from '../utils';
import type { SecurityAlert, FlowClassification, Severity } from '../types';
import {
  MOCK_SECURITY_ALERTS,
  MOCK_THREAT_DISTRIBUTION,
  MOCK_TRAFFIC_DATA,
  MOCK_TOP_SOURCE_IPS,
  MOCK_TOP_DEST_PORTS,
  MOCK_MODELS,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

const columnHelper = createColumnHelper<SecurityAlert>();

type ReportType = 'network' | 'threats' | 'alerts' | 'models' | 'incidents';

const reportTypes: { value: ReportType; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'network', label: 'Network Activity', icon: <Server className="w-4 h-4" />, description: 'Traffic patterns, bandwidth usage, and flow statistics' },
  { value: 'threats', label: 'Threat Detection', icon: <AlertTriangle className="w-4 h-4" />, description: 'Threat distribution, attack categories, and detection rates' },
  { value: 'alerts', label: 'Security Alerts', icon: <FileText className="w-4 h-4" />, description: 'Alert summary, severity breakdown, and resolution status' },
  { value: 'models', label: 'Model Performance', icon: <Brain className="w-4 h-4" />, description: 'ML model accuracy, precision, recall, and comparison' },
  { value: 'incidents', label: 'Incident Investigation', icon: <ClipboardList className="w-4 h-4" />, description: 'Investigation timeline, notes, and resolution details' },
];

export function Reports() {
  const { success } = useToastHelpers();
  const [reportType, setReportType] = React.useState<ReportType>('network');
  const [dateRange, setDateRange] = React.useState('24h');
  const [severityFilter, setSeverityFilter] = React.useState('');
  const [attackCategoryFilter, setAttackCategoryFilter] = React.useState('');
  const [showPreview, setShowPreview] = React.useState(false);

  const hasActiveFilters = severityFilter || attackCategoryFilter;

  const handleGenerate = () => {
    success('Report Generated', `${reportTypes.find(r => r.value === reportType)?.label} report has been generated`);
    setShowPreview(true);
  };

  const handleExport = (format: 'csv' | 'pdf') => {
    success(`Export Started`, `Report exported as ${format.toUpperCase()}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResetFilters = () => {
    setSeverityFilter('');
    setAttackCategoryFilter('');
  };

  // Report data based on type
  const getReportData = () => {
    const criticalAlerts = MOCK_SECURITY_ALERTS.filter(a => a.severity === 'Critical');
    const resolvedAlerts = MOCK_SECURITY_ALERTS.filter(a => a.status === 'Resolved');

    return {
      summary: {
        totalFlows: MOCK_TRAFFIC_DATA.reduce((sum, d) => sum + d.incoming + d.outgoing, 0),
        totalThreats: MOCK_THREAT_DISTRIBUTION.filter(t => t.category !== 'Benign').reduce((sum, t) => sum + t.count, 0),
        criticalIncidents: criticalAlerts.length,
        resolvedIncidents: resolvedAlerts.length,
      },
      threatDistribution: MOCK_THREAT_DISTRIBUTION,
      trafficSummary: MOCK_TRAFFIC_DATA.slice(-24),
      modelPerformanceSummary: MOCK_MODELS,
      alerts: MOCK_SECURITY_ALERTS,
    };
  };

  const reportData = getReportData();

  // Chart configurations - Premium Graphite + Slate Blue palette
  const CHART_COLORS = {
    primary: '#7392AE',       // --color-primary (dark)
    primaryLight: '#486C8A',  // --color-primary (light)
    critical: '#C46A6A',      // --color-critical (dark)
    criticalLight: '#823734', // --color-critical (light)
    warning: '#C99B59',       // --color-warning (dark)
    warningLight: '#8C5F1E',  // --color-warning (light)
    ok: '#75A88A',            // --color-ok (dark)
    okLight: '#416E4B',       // --color-ok (light)
    info: '#7392AE',          // --color-info (dark)
    infoLight: '#486C8A',     // --color-info (light)
    // Legacy aliases for backward compatibility
    cyan: '#7392AE',
    purple: '#8778AA',
    high: '#C99B59',
    medium: '#AA8228',
    low: '#75A88A',
    grid: '#303A45',           // --surface-border
    textPrimary: '#E8EDF2',    // --text-primary
    textSecondary: '#9BA7B4',  // --text-secondary
    textMuted: '#737E8A',      // --text-muted
    surface: '#11151A',        // --surface-base
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-nexus-elevated border border-nexus-border rounded-lg p-3 shadow-nexus-elevated">
          <p className="text-xs font-medium text-nexus-textPrimary mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-nexus-textSecondary">{entry.name}:</span>
              <span className="font-mono text-nexus-textPrimary">{entry.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Security Reports</h1>
          <p className="page-subtitle mt-1">Generate and export comprehensive security reports</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="demo-badge">{DEMO_MODE_LABEL}</span>
        </div>
      </div>

      {/* Report Type Selector */}
      <Card className="min-w-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 whitespace-nowrap">
            <FileText className="w-5 h-5 text-nexus-primary" />
            Select Report Type
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 min-w-0">
            {reportTypes.map(type => (
              <button
                key={type.value}
                onClick={() => setReportType(type.value)}
                className={cn(
                  'p-4 rounded-lg border-2 transition-all text-left min-w-0',
                  reportType === type.value
                    ? 'border-nexus-primary bg-nexus-primary/5'
                    : 'border-nexus-border hover:border-nexus-border-hover bg-nexus-elevated/30'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn('p-2 rounded-lg', reportType === type.value ? 'bg-nexus-primary/15 text-nexus-primary' : 'bg-nexus-elevated text-nexus-textSecondary')}>
                    {type.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-nexus-textPrimary whitespace-normal leading-tight">{type.label}</p>
                    <p className="text-xs text-nexus-textMuted whitespace-normal leading-tight">{type.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters & Actions */}
      <Card className="min-w-0">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <Select
                options={[
                  { value: '1h', label: 'Last Hour' },
                  { value: '24h', label: 'Last 24 Hours' },
                  { value: '7d', label: 'Last 7 Days' },
                  { value: '30d', label: 'Last 30 Days' },
                ]}
                value={dateRange}
                onValueChange={setDateRange}
                placeholder="Date Range"
                className="w-[160px]"
              />

              <Select
                options={[
                  { value: '', label: 'All Severities' },
                  { value: 'Critical', label: 'Critical' },
                  { value: 'High', label: 'High' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Low', label: 'Low' },
                ]}
                value={severityFilter}
                onValueChange={setSeverityFilter}
                placeholder="Severity"
                className="w-[140px]"
              />

              <Select
                options={[
                  { value: '', label: 'All Categories' },
                  { value: 'Benign', label: 'Benign' },
                  { value: 'DoS', label: 'DoS' },
                  { value: 'DDoS', label: 'DDoS' },
                  { value: 'PortScan', label: 'Port Scan' },
                  { value: 'BruteForce', label: 'Brute Force' },
                  { value: 'Botnet', label: 'Botnet' },
                  { value: 'WebAttack', label: 'Web Attack' },
                  { value: 'Infiltration', label: 'Infiltration' },
                ]}
                value={attackCategoryFilter}
                onValueChange={setAttackCategoryFilter}
                placeholder="Attack Category"
                className="w-[180px]"
              />

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                  <X className="w-4 h-4" />
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => handleExport('csv')}>
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
              <Button variant="outline" onClick={() => handleExport('pdf')}>
                <FileText className="w-4 h-4" />
                Export PDF
              </Button>
              <Button variant="ghost" size="sm" onClick={handlePrint}>
                <Printer className="w-4 h-4" />
                Print
              </Button>
              <Button variant="primary" onClick={handleGenerate}>
                <ExternalLink className="w-4 h-4" />
                Generate Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Preview Tabs */}
      <Card className="min-w-0">
        <CardContent className="p-0">
          <Tabs value={reportType} onValueChange={(value: string) => setReportType(value as ReportType)} className="w-full">
            <TabsList className="grid w-full grid-cols-5 p-1 bg-nexus-elevated/30">
              {reportTypes.map(type => (
                <TabsTrigger key={type.value} value={type.value} className="flex items-center justify-center gap-1 px-3 py-2 min-w-0">
                  {type.icon}
                  <span className="hidden sm:inline truncate">{type.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Network Activity Report */}
            <TabsContent value="network" className="p-6 min-w-0">
              <div className="space-y-6 min-w-0">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
                  {[
                    { title: 'Total Network Flows', value: formatNumber(reportData.summary.totalFlows), icon: <Server className="w-5 h-5" />, color: 'nexus-primary' },
                    { title: 'Total Threats', value: formatNumber(reportData.summary.totalThreats), icon: <AlertTriangle className="w-5 h-5" />, color: 'nexus-critical' },
                    { title: 'Critical Incidents', value: reportData.summary.criticalIncidents, icon: <AlertTriangle className="w-5 h-5" />, color: 'nexus-critical' },
                    { title: 'Resolved Incidents', value: reportData.summary.resolvedIncidents, icon: <CheckCircle className="w-5 h-5" />, color: 'nexus-low' },
                  ].map((stat, index) => (
                    <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="min-w-0">
                      <Card className="metric-card min-w-0">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-nexus-textSecondary truncate max-w-[150px]">{stat.title}</p>
                              <p className="mt-2 text-2xl font-bold text-nexus-textPrimary whitespace-nowrap">{stat.value}</p>
                            </div>
                            <div className={cn('p-2 rounded-lg', `bg-${stat.color}/15`, `text-${stat.color}`)}>
                              {stat.icon}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                {/* Traffic Chart */}
                <Card className="min-w-0">
                  <CardHeader className="pb-3">
                    <CardTitle className="whitespace-nowrap">Traffic Summary (Last 24 Hours)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px] min-w-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={reportData.trafficSummary} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                          <XAxis dataKey="timestamp" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} tickFormatter={v => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} />
                          <YAxis tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} width={60} tickFormatter={v => formatNumber(v)} />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend />
                          <Line type="monotone" dataKey="incoming" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} name="Incoming" />
                          <Line type="monotone" dataKey="outgoing" stroke={CHART_COLORS.cyan} strokeWidth={2} dot={false} name="Outgoing" />
                          <Line type="monotone" dataKey="normal" stroke={CHART_COLORS.low} strokeWidth={2} dot={false} name="Normal" />
                          <Line type="monotone" dataKey="suspicious" stroke={CHART_COLORS.high} strokeWidth={2} dot={false} name="Suspicious" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Top IPs & Ports */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="whitespace-nowrap">Top Source IPs</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {MOCK_TOP_SOURCE_IPS.slice(0, 10).map((ip, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-nexus-elevated/30 rounded-lg min-w-0">
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono text-nexus-textMuted w-6">{i + 1}</span>
                              <span className="font-mono text-nexus-textPrimary truncate">{ip.value}</span>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-mono text-nexus-textPrimary truncate">{formatNumber(ip.count)}</p>
                              <p className="text-xs text-nexus-textMuted truncate">{formatNumber(ip.percentage, 1)}%</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="whitespace-nowrap">Top Destination Ports</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {MOCK_TOP_DEST_PORTS.slice(0, 10).map((port, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-nexus-elevated/30 rounded-lg min-w-0">
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono text-nexus-textMuted w-6">{i + 1}</span>
                              <span className="font-mono text-nexus-textPrimary truncate">{port.value}</span>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-mono text-nexus-textPrimary truncate">{formatNumber(port.count)}</p>
                              <p className="text-xs text-nexus-textMuted truncate">{formatNumber(port.percentage, 1)}%</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* Threat Detection Report */}
            <TabsContent value="threats" className="p-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Threat Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={reportData.threatDistribution}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={100}
                              paddingAngle={2}
                              dataKey="count"
                              nameKey="category"
                              label={({ name, percent }: { name?: string; percent?: number }) => name && percent !== undefined && percent > 0.05 ? `${name} ${(percent * 100).toFixed(1)}%` : null}
                            >
                              {reportData.threatDistribution.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={getClassificationColor(reportData.threatDistribution[index].category as FlowClassification)} stroke={CHART_COLORS.surface} strokeWidth={2} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle>Threat Categories</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {reportData.threatDistribution.map((threat, i) => (
                          <div key={i} className="flex items-center gap-4 p-3 bg-nexus-elevated/30 rounded-lg">
                            <Badge
                              variant="classification"
                              classification={threat.category}
                              className="text-sm"
                              style={{ backgroundColor: getClassificationColor(threat.category) + '15', color: getClassificationColor(threat.category), borderColor: getClassificationColor(threat.category) + '30' }}
                            >
                              {getClassificationLabel(threat.category)}
                            </Badge>
                            <div className="flex-1">
                              <div className="h-2 bg-nexus-border rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${threat.percentage}%` }}
                                  transition={{ delay: i * 0.05, duration: 0.5 }}
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: getClassificationColor(threat.category) }}
                                />
                              </div>
                            </div>
                            <div className="text-right w-24">
                              <p className="text-sm font-mono text-nexus-textPrimary">{formatNumber(threat.count)}</p>
                              <p className="text-xs text-nexus-textMuted">{formatNumber(threat.percentage, 1)}%</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Threat Details Table</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-nexus-border">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Category</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Count</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Percentage</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Severity</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.threatDistribution.filter(t => t.category !== 'Benign').map((threat, i) => (
                            <tr key={i} className="border-b border-nexus-border/50 hover:bg-nexus-elevated/50">
                              <td className="px-4 py-3">
                                <Badge
                                  variant="classification"
                                  classification={threat.category}
                                  style={{ backgroundColor: getClassificationColor(threat.category) + '15', color: getClassificationColor(threat.category), borderColor: getClassificationColor(threat.category) + '30' }}
                                >
                                  {getClassificationLabel(threat.category)}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatNumber(threat.count)}</td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textSecondary">{formatNumber(threat.percentage, 1)}%</td>
                              <td className="px-4 py-3 text-right">
                                <Badge variant="severity" severity={threat.category === 'DDoS' || threat.category === 'Infiltration' ? 'Critical' : threat.category === 'DoS' || threat.category === 'BruteForce' ? 'High' : 'Medium'}>
                                  {threat.category === 'DDoS' || threat.category === 'Infiltration' ? 'Critical' : threat.category === 'DoS' || threat.category === 'BruteForce' ? 'High' : 'Medium'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Security Alerts Report */}
            <TabsContent value="alerts" className="p-6">
              <div className="space-y-6">
                {/* Severity Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { severity: 'Critical' as Severity, count: reportData.alerts.filter(a => a.severity === 'Critical').length },
                    { severity: 'High' as Severity, count: reportData.alerts.filter(a => a.severity === 'High').length },
                    { severity: 'Medium' as Severity, count: reportData.alerts.filter(a => a.severity === 'Medium').length },
                    { severity: 'Low' as Severity, count: reportData.alerts.filter(a => a.severity === 'Low').length },
                    { severity: 'Resolved' as Severity, count: reportData.alerts.filter(a => a.status === 'Resolved').length },
                  ].map((stat, index) => (
                    <motion.div key={stat.severity} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                      <Card className="metric-card">
                        <CardContent className="p-5 text-center">
                          <Badge variant="severity" severity={stat.severity} className="text-lg px-4 py-2 mb-2">
                            {stat.severity}
                          </Badge>
                          <p className="text-3xl font-bold text-nexus-textPrimary">{stat.count}</p>
                          <p className="text-sm text-nexus-textMuted">Alerts</p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                {/* Alerts Table */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Recent Security Alerts</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <DataTable
                      columns={[
                        columnHelper.accessor('alertId', { header: 'Alert ID' }),
                        columnHelper.display('severity', ({ row }) => <Badge variant="severity" severity={row.severity}>{row.severity}</Badge>, { header: 'Severity' }),
                        columnHelper.display('attackType', ({ row }) => (
                          <Badge
                            variant="classification"
                            classification={row.attackType}
                            style={{ backgroundColor: getClassificationColor(row.attackType) + '15', color: getClassificationColor(row.attackType), borderColor: getClassificationColor(row.attackType) + '30' }}
                          >
                            {getClassificationLabel(row.attackType)}
                          </Badge>
                        ), { header: 'Attack Type' }),
                        columnHelper.accessor('sourceIp', { header: 'Source IP' }),
                        columnHelper.accessor('destinationIp', { header: 'Destination IP' }),
                        columnHelper.display('timestamp', ({ getValue }) => formatRelativeTime(getValue()), { header: 'Time' }),
                        columnHelper.display('status', ({ row }) => <Badge variant="status" status={row.status}>{row.status}</Badge>, { header: 'Status' }),
                      ]}
                      data={reportData.alerts.slice(0, 20)}
                      searchable={false}
                      pagination={true}
                      pageSize={10}
                      selectable={false}
                      emptyMessage="No alerts"
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Model Performance Report */}
            <TabsContent value="models" className="p-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {MOCK_MODELS.map(model => (
                    <Card key={model.type} className="h-full">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2">
                          <Brain className="w-5 h-5 text-nexus-purple" />
                          {model.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Badge variant="status" status={model.status}>{model.status}</Badge>
                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { label: 'Accuracy', value: model.accuracy, color: 'nexus-low' },
                            { label: 'Precision', value: model.precision, color: 'nexus-primary' },
                            { label: 'Recall', value: model.recall, color: 'nexus-cyan' },
                            { label: 'F1 Score', value: model.f1Score, color: 'nexus-purple' },
                          ].map(metric => (
                            <div key={metric.label} className="p-3 bg-nexus-elevated/30 rounded-lg">
                              <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">{metric.label}</p>
                              <p className="text-xl font-bold text-nexus-textPrimary tabular-nums">{formatPercentage(metric.value * 100)}</p>
                            </div>
                          ))}
                        </div>
                        <div className="pt-4 border-t border-nexus-border">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Training Time</p>
                          <p className="text-sm font-mono text-nexus-textPrimary">{Math.round(model.trainingDuration / 60)} min</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Model Comparison</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-nexus-border">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Model</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Accuracy</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Precision</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Recall</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">F1 Score</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">FPR</th>
                          </tr>
                        </thead>
                        <tbody>
                          {MOCK_MODELS.map(model => (
                            <tr key={model.type} className="border-b border-nexus-border/50 hover:bg-nexus-elevated/50">
                              <td className="px-4 py-3 font-medium text-nexus-textPrimary">{model.name}</td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(model.accuracy * 100)}</td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(model.precision * 100)}</td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(model.recall * 100)}</td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(model.f1Score * 100)}</td>
                              <td className="px-4 py-3 text-right font-mono text-nexus-textSecondary">{formatPercentage(model.falsePositiveRate * 100)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Incident Investigation Report */}
            <TabsContent value="incidents" className="p-6">
              <div className="space-y-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Investigation Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {[
                        { label: 'Total Investigations', value: reportData.alerts.length },
                        { label: 'Under Investigation', value: reportData.alerts.filter(a => a.status === 'Investigating').length },
                        { label: 'Resolved', value: reportData.alerts.filter(a => a.status === 'Resolved').length },
                        { label: 'Dismissed', value: reportData.alerts.filter(a => a.status === 'Dismissed').length },
                      ].map((stat, i) => (
                        <div key={i} className="p-4 bg-nexus-elevated/30 rounded-lg text-center">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">{stat.label}</p>
                          <p className="mt-1 text-2xl font-bold text-nexus-textPrimary">{stat.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-nexus-border">
                      <h4 className="text-sm font-medium text-nexus-textPrimary mb-3">Recent Investigations</h4>
                      <div className="space-y-3">
                        {reportData.alerts.filter(a => a.investigationNotes && a.investigationNotes.length > 0).slice(0, 5).map(alert => (
                          <div key={alert.id} className="p-4 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge variant="severity" severity={alert.severity}>{alert.severity}</Badge>
                                  <span className="font-mono text-nexus-textPrimary">{alert.alertId}</span>
                                  <Badge variant="status" status={alert.status}>{alert.status}</Badge>
                                </div>
                                <p className="text-sm text-nexus-textSecondary">{alert.description}</p>
                                <p className="text-xs text-nexus-textMuted mt-1">{alert.investigationNotes!.length} notes • {formatRelativeTime(alert.timestamp)}</p>
                              </div>
                              <Button variant="ghost" size="sm">View Details</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Report Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Report Preview</DialogTitle>
            <DialogDescription>{reportTypes.find(r => r.value === reportType)?.label} - {new Date().toLocaleDateString()}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto pr-2">
            <div className="p-8 bg-white text-black rounded-lg print:hidden">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2">NEXUS NIDS Security Report</h1>
                <p className="text-gray-600">{reportTypes.find(r => r.value === reportType)?.label}</p>
                <p className="text-sm text-gray-500">Generated: {new Date().toLocaleString()}</p>
              </div>
              <hr className="my-6 border-gray-200" />
              <div className="space-y-6 text-sm">
                <div>
                  <h3 className="font-semibold text-lg mb-3">Executive Summary</h3>
                  <p className="text-gray-700">
                    This report covers the period of {dateRange === '24h' ? 'last 24 hours' : dateRange === '7d' ? 'last 7 days' : 'last 30 days'}.
                    Total network flows analyzed: {formatNumber(reportData.summary.totalFlows)}.
                    Threats detected: {formatNumber(reportData.summary.totalThreats)}.
                    Critical incidents: {reportData.summary.criticalIncidents}.
                    Resolved incidents: {reportData.summary.resolvedIncidents}.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-3">Key Findings</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li>Network traffic shows normal patterns with {reportData.threatDistribution.find(t => t.category !== 'Benign')?.count || 0} malicious flows detected</li>
                    <li>Top threat category: {reportData.threatDistribution.filter(t => t.category !== 'Benign').sort((a, b) => b.count - a.count)[0]?.category || 'None'}</li>
                    <li>AI detection models operating at {MOCK_MODELS[0].accuracy * 100}% accuracy</li>
                    <li>{reportData.summary.resolvedIncidents} incidents resolved during this period</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowPreview(false)}>Close</Button>
            <Button variant="outline" onClick={handlePrint}><Printer className="w-4 h-4 mr-2" /> Print</Button>
            <Button onClick={() => handleExport('pdf')}>
              <Download className="w-4 h-4 mr-2" />
              Save as PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}