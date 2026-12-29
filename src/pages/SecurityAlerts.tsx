// NEXUS NIDS - Security Alerts Page

import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Search,
  X,
  Download,
  RefreshCw,
  ChevronDown,
  CheckCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { DataTable, createColumnHelper } from '../components/ui/Table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/Dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '../components/ui/DropdownMenu';
import { formatRelativeTime, getClassificationColor, getClassificationLabel, getProtocolColor } from '../utils';
import type { SecurityAlert, AlertStats as AlertStatsType } from '../types';
import {
  MOCK_SECURITY_ALERTS,
  MOCK_ALERT_STATS,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';

const API_BASE = 'http://localhost:8000/api/v1';

const VALID_CLASSIFICATIONS = ['Benign', 'DoS', 'DDoS', 'PortScan', 'BruteForce', 'Botnet', 'WebAttack', 'Infiltration'];

// Map a Suricata/SOC alert record (snake/camel tolerant) into the frontend SecurityAlert shape.
// Unknown Suricata categories are surfaced through the description; the attack-type badge falls
// back to a neutral value instead of crashing.
function mapSocAlert(a: any, index: number): SecurityAlert {
  const rawType = String(a?.attackType ?? a?.attack_type ?? 'Benign');
  const attackType = (VALID_CLASSIFICATIONS.includes(rawType) ? rawType : 'Benign') as SecurityAlert['attackType'];
  const ts = String(a?.timestamp ?? new Date().toISOString());
  return {
    id: String(a?.id ?? `soc-${index}`),
    createdAt: ts,
    updatedAt: ts,
    alertId: String(a?.alertId ?? a?.alert_id ?? `SOC-${index}`),
    severity: (a?.severity ?? 'Medium') as SecurityAlert['severity'],
    attackType,
    sourceIp: String(a?.sourceIp ?? a?.source_ip ?? ''),
    destinationIp: String(a?.destinationIp ?? a?.destination_ip ?? ''),
    sourcePort: Number(a?.sourcePort ?? a?.source_port ?? 0),
    destinationPort: Number(a?.destinationPort ?? a?.destination_port ?? 0),
    protocol: (String(a?.protocol ?? 'TCP').toUpperCase() === 'OTHER' ? 'OTHER' : String(a?.protocol ?? 'TCP').toUpperCase()) as SecurityAlert['protocol'],
    detectionEngine: 'Suricata',
    timestamp: ts,
    status: (a?.status ?? 'New') as SecurityAlert['status'],
    confidence: Number(a?.confidence ?? 0),
    description: `${a?.description ?? 'IDS alert'}${rawType && !VALID_CLASSIFICATIONS.includes(rawType) ? ` — category: ${rawType}` : ''}`,
  };
}

const columnHelper = createColumnHelper<SecurityAlert>();

export function SecurityAlerts() {
  const navigate = useNavigate();
  const { success, info } = useToastHelpers();
  const [mode, setMode] = React.useState<'demo' | 'real'>('demo');
  const [alerts, setAlerts] = React.useState<SecurityAlert[]>(MOCK_SECURITY_ALERTS);
  const [stats, setStats] = React.useState<AlertStatsType>(MOCK_ALERT_STATS);
  const [isLoading, setIsLoading] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [severityFilter, setSeverityFilter] = React.useState('');
  const [attackTypeFilter, setAttackTypeFilter] = React.useState('');
  const [engineFilter, setEngineFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [dateRange, setDateRange] = React.useState('24h');
  const [selectedAlert, setSelectedAlert] = React.useState<SecurityAlert | null>(null);
  const [showDetails, setShowDetails] = React.useState(false);
  const [selectedRows, setSelectedRows] = React.useState<Set<string>>(new Set());

  // Load real Suricata/SOC alerts. Demo data is never presented as live:
  // the badge stays "DEMO MODE" unless at least one real alert was received.
  const fetchAlerts = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/soc/suricata-alerts`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map(mapSocAlert);
        setAlerts(mapped);
        setMode('real');
        setStats({
          total: mapped.length,
          critical: mapped.filter(a => a.severity === 'Critical').length,
          high: mapped.filter(a => a.severity === 'High').length,
          medium: mapped.filter(a => a.severity === 'Medium').length,
          low: mapped.filter(a => a.severity === 'Low').length,
          resolved: mapped.filter(a => a.status === 'Resolved').length,
        });
      } else {
        // No live alerts have arrived — keep demo data but label it clearly.
        setMode('demo');
        setAlerts(MOCK_SECURITY_ALERTS);
        setStats(MOCK_ALERT_STATS);
      }
    } catch (err) {
      console.warn('Real alert sync unavailable; showing labelled demo data.', err);
      setMode('demo');
      setAlerts(MOCK_SECURITY_ALERTS);
      setStats(MOCK_ALERT_STATS);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const filteredAlerts = alerts.filter(alert => {
    if (searchQuery && !alert.alertId.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !alert.sourceIp.includes(searchQuery) && !alert.destinationIp.includes(searchQuery)) {
      return false;
    }
    if (severityFilter && alert.severity !== severityFilter) return false;
    if (attackTypeFilter && alert.attackType !== attackTypeFilter) return false;
    if (engineFilter && alert.detectionEngine !== engineFilter) return false;
    if (statusFilter && alert.status !== statusFilter) return false;
    return true;
  });

  const hasActiveFilters = searchQuery || severityFilter || attackTypeFilter || engineFilter || statusFilter;

  const handleClearFilters = () => {
    setSearchQuery('');
    setSeverityFilter('');
    setAttackTypeFilter('');
    setEngineFilter('');
    setStatusFilter('');
  };

  const handleRowSelectionChange = (selection: Record<string, boolean>) => {
    const newSelection = new Set<string>();
    Object.entries(selection).forEach(([key, value]) => {
      if (value) newSelection.add(key);
    });
    setSelectedRows(newSelection);
  };

  const handleBulkAction = (action: 'resolve' | 'investigate' | 'dismiss') => {
    if (selectedRows.size === 0) return;
    // In a real app, this would update the alerts
    const actionLabels = { resolve: 'Resolved', investigate: 'Investigating', dismiss: 'Dismissed' };
    success('Bulk Action', `${selectedRows.size} alerts marked as ${actionLabels[action]}`);
    setSelectedRows(new Set());
  };

  const handleExport = () => {
    success('Export Started', 'Security alerts export initiated');
  };

  // Table columns
  const alertColumns = [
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
    columnHelper.display('detectionEngine', ({ getValue }) => (
      <Badge variant="default" className="bg-nexus-primary/15 text-nexus-primary border-nexus-primary/30 text-xs">
        {getValue()}
      </Badge>
    ), { header: 'Engine' }),
    columnHelper.display('timestamp', ({ getValue }) => formatRelativeTime(getValue()), { header: 'Timestamp' }),
    columnHelper.display('status', ({ row }) => <Badge variant="status" status={row.status}>{row.status}</Badge>, { header: 'Status' }),
    columnHelper.display('actions', ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <ChevronDown className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedAlert(row); setShowDetails(true); }}>
            View Details
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/threats/${row.id}`); }}>
            Investigate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); success('Status Updated', 'Alert marked as Resolved'); }}>
            Mark Resolved
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); success('Status Updated', 'Alert marked as Investigating'); }}>
            Mark Investigating
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ), { header: 'Actions' }),
  ];

  const attackTypes = [...new Set(alerts.map(a => a.attackType))];
  const engines = [...new Set(alerts.map(a => a.detectionEngine))];

  return (
    <div className="space-y-6 min-w-0">
      {/* Page Header */}
      <div className="page-header min-w-0">
        <div className="min-w-0">
          <h1 className="page-title whitespace-normal leading-tight">Security Alerts</h1>
          <p className="page-subtitle mt-1 whitespace-normal leading-tight">Manage and investigate security incidents</p>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn("demo-badge", mode === 'real' && "bg-nexus-low/10 text-nexus-low border-nexus-low/20")}>
            {mode === 'demo' ? DEMO_MODE_LABEL : 'SOC SENSOR FEED'}
          </span>
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { fetchAlerts(); info('Refreshed', 'Alert data refreshed'); }} disabled={isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
        {[
          { title: 'Total Alerts', value: stats.total, icon: AlertCircle, color: 'nexus-primary' },
          { title: 'Critical', value: stats.critical, icon: AlertTriangle, color: 'nexus-critical' },
          { title: 'High', value: stats.high, icon: AlertTriangle, color: 'nexus-high' },
          { title: 'Medium', value: stats.medium, icon: AlertTriangle, color: 'nexus-medium' },
          { title: 'Low', value: stats.low, icon: AlertTriangle, color: 'nexus-low' },
          { title: 'Resolved', value: stats.resolved, icon: CheckCircle, color: 'nexus-cyan' },
        ].map((stat, index) => (
          <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="min-w-0">
            <Card className="metric-card min-w-0">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-nexus-textSecondary whitespace-normal leading-tight">{stat.title}</p>
                    <p className="mt-2 text-2xl font-bold text-nexus-textPrimary whitespace-nowrap">{stat.value}</p>
                  </div>
                  <div className={cn('p-2 rounded-lg', `bg-${stat.color}/15`, `text-${stat.color}`)}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <Card className="min-w-0">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px] max-w-md min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-textMuted" />
            <Input
              placeholder="Search alerts, IPs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 min-w-0"
            />
          </div>

          <div className="min-w-0">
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
              className="w-[140px] min-w-0"
            />
          </div>

          <div className="min-w-0">
            <Select
              options={[
                { value: '', label: 'All Attack Types' },
                ...attackTypes.map(t => ({ value: t, label: getClassificationLabel(t) })),
              ]}
              value={attackTypeFilter}
              onValueChange={setAttackTypeFilter}
              placeholder="Attack Type"
              className="w-[180px] min-w-0"
            />
          </div>

          <div className="min-w-0">
            <Select
              options={[
                { value: '', label: 'All Engines' },
                ...engines.map(e => ({ value: e, label: e })),
              ]}
              value={engineFilter}
              onValueChange={setEngineFilter}
              placeholder="Detection Engine"
              className="w-[180px] min-w-0"
            />
          </div>

          <div className="min-w-0">
            <Select
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'New', label: 'New' },
                { value: 'Investigating', label: 'Investigating' },
                { value: 'Resolved', label: 'Resolved' },
                { value: 'Dismissed', label: 'Dismissed' },
              ]}
              value={statusFilter}
              onValueChange={setStatusFilter}
              placeholder="Status"
              className="w-[160px] min-w-0"
            />
          </div>

          <div className="min-w-0">
            <Select
              options={[
                { value: '24h', label: 'Last 24 Hours' },
                { value: '7d', label: 'Last 7 Days' },
                { value: '30d', label: 'Last 30 Days' },
                { value: 'all', label: 'All Time' },
              ]}
              value={dateRange}
              onValueChange={setDateRange}
              placeholder="Date Range"
              className="w-[160px] min-w-0"
            />
          </div>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                <X className="w-4 h-4" />
                Clear Filters
              </Button>
            )}

            {selectedRows.size > 0 && (
              <div className="flex items-center gap-2 ml-auto border-l border-nexus-border pl-4">
                <span className="text-sm text-nexus-textSecondary">
                  {selectedRows.size} selected
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="sm">
                      <ChevronDown className="w-4 h-4" />
                      Bulk Actions
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleBulkAction('resolve')}>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Mark Resolved
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkAction('investigate')}>
                      <Loader2 className="w-4 h-4 mr-2" />
                      Mark Investigating
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkAction('dismiss')}>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Dismiss
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Alerts Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="min-w-0">
        <Card className="min-w-0">
          <CardContent className="p-0 min-w-0">
            <DataTable
              columns={alertColumns}
              data={filteredAlerts}
              searchable={false}
              pagination={true}
              pageSize={15}
              selectable={true}
              onRowClick={(row) => {
                setSelectedAlert(row);
                setShowDetails(true);
              }}
              onSelectionChange={handleRowSelectionChange}
              emptyMessage="No alerts match the current filters"
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Alert Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-3xl max-h-[80vh] min-w-0">
          <DialogHeader>
            <DialogTitle className="truncate">{selectedAlert?.alertId}</DialogTitle>
            <DialogDescription className="truncate">Alert details and investigation options</DialogDescription>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <Badge variant="severity" severity={selectedAlert.severity} className="text-lg px-3 py-1">
                  {selectedAlert.severity}
                </Badge>
                <Badge
                  variant="classification"
                  classification={selectedAlert.attackType}
                  className="text-lg px-3 py-1 min-w-0"
                  style={{ backgroundColor: getClassificationColor(selectedAlert.attackType) + '15', color: getClassificationColor(selectedAlert.attackType), borderColor: getClassificationColor(selectedAlert.attackType) + '30' }}
                >
                  {getClassificationLabel(selectedAlert.attackType)}
                </Badge>
                <Badge variant="status" status={selectedAlert.status} className="text-lg px-3 py-1 min-w-0">
                  {selectedAlert.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4 min-w-0">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Alert ID</p>
                  <p className="font-mono text-nexus-textPrimary truncate max-w-[200px]">{selectedAlert.alertId}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Detection Engine</p>
                  <p className="text-sm text-nexus-textPrimary truncate">{selectedAlert.detectionEngine}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Source IP</p>
                  <p className="font-mono text-nexus-textPrimary truncate">{selectedAlert.sourceIp}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Destination IP</p>
                  <p className="font-mono text-nexus-textPrimary truncate">{selectedAlert.destinationIp}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Source Port</p>
                  <p className="text-sm text-nexus-textPrimary truncate">{selectedAlert.sourcePort}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Destination Port</p>
                  <p className="text-sm text-nexus-textPrimary truncate">{selectedAlert.destinationPort}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Protocol</p>
                  <Badge
                    variant="default"
                    style={{ backgroundColor: getProtocolColor(selectedAlert.protocol) + '15', color: getProtocolColor(selectedAlert.protocol), borderColor: getProtocolColor(selectedAlert.protocol) + '30' }}
                  >
                    {selectedAlert.protocol}
                  </Badge>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Confidence</p>
                  <p className="font-mono text-nexus-textPrimary truncate">{(selectedAlert.confidence * 100).toFixed(1)}%</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Detection Time</p>
                  <p className="text-sm text-nexus-textPrimary truncate">{formatRelativeTime(selectedAlert.timestamp)}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Flow ID</p>
                  <p className="font-mono text-nexus-textPrimary truncate">{selectedAlert.flowId || 'N/A'}</p>
                </div>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider mb-2 truncate">Description</p>
                <p className="text-sm text-nexus-textSecondary truncate max-w-xs">{selectedAlert.description}</p>
              </div>

              {selectedAlert.investigationNotes && selectedAlert.investigationNotes.length > 0 && (
                <div className="min-w-0">
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider mb-2 truncate">Investigation Notes</p>
                  <div className="space-y-2">
                    {selectedAlert.investigationNotes.map(note => (
                      <div key={note.id} className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 min-w-0">
                        <div className="flex items-center gap-2 mb-1 min-w-0">
                          <span className="text-sm font-medium text-nexus-textPrimary truncate">{note.author}</span>
                          <span className="text-xs text-nexus-textMuted truncate">{formatRelativeTime(note.timestamp)}</span>
                        </div>
                        <p className="text-sm text-nexus-textSecondary truncate">{note.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4 border-t border-nexus-border min-w-0">
                <Button onClick={() => { navigate(`/threats/${selectedAlert.id}`); setShowDetails(false); }}>
                  <ExternalLink className="w-4 h-4" />
                  Investigate
                </Button>
                <Button variant="secondary" onClick={() => { success('Status Updated', 'Marked as Resolved'); setShowDetails(false); }}>
                  <CheckCircle className="w-4 h-4" />
                  Resolve
                </Button>
                <Button variant="outline" onClick={() => { success('Status Updated', 'Marked as Investigating'); setShowDetails(false); }}>
                  <Loader2 className="w-4 h-4" />
                  Investigate
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}