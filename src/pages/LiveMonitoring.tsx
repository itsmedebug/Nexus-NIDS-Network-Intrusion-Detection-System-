// NEXUS NIDS - Live Monitoring Page
// Supports both Demo Mode (simulated) and Real Network Mode (live packet capture via FastAPI backend)

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  RefreshCw,
  Download,
  Search,
  X,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Activity,
  Square,
  Wifi,
  ShieldAlert,
  Globe,
  Lock,
  WifiOff,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { DataTable, createColumnHelper } from '../components/ui/Table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/Dialog';
import { formatNumber, formatRelativeTime, formatDuration, getClassificationColor, getClassificationLabel, getProtocolColor } from '../utils';
import type { NetworkFlow, TrafficDataPoint, CaptureStatus, NetworkInterface } from '../types';
import {
  MOCK_NETWORK_FLOWS,
  MOCK_TRAFFIC_DATA,
  TIME_RANGES,
  CHART_COLORS,
  CLASSIFICATION_COLORS,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';
import {
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const API_BASE = 'http://localhost:8000/api/v1';

// The backend returns capture data in snake_case. Normalise it to the frontend
// NetworkFlow shape so the table/detail dialogs never receive missing fields.
const normalizeFlow = (f: any): NetworkFlow => ({
  id: String(f?.id ?? ''),
  createdAt: String(f?.timestamp ?? ''),
  updatedAt: String(f?.timestamp ?? ''),
  timestamp: String(f?.timestamp ?? ''),
  sourceIp: String(f?.source_ip ?? f?.sourceIp ?? ''),
  destinationIp: String(f?.destination_ip ?? f?.destinationIp ?? ''),
  sourcePort: Number(f?.source_port ?? f?.sourcePort ?? 0),
  destinationPort: Number(f?.destination_port ?? f?.destinationPort ?? 0),
  protocol: (f?.protocol ?? 'OTHER') as NetworkFlow['protocol'],
  packetCount: Number(f?.packet_count ?? f?.packetCount ?? 0),
  byteCount: Number(f?.byte_count ?? f?.byteCount ?? 0),
  flowDuration: Number(f?.flow_duration ?? f?.flowDuration ?? 0),
  flowBytesPerSecond: Number(f?.flow_bytes_per_second ?? f?.flowBytesPerSecond ?? 0),
  flowPacketsPerSecond: Number(f?.flow_packets_per_second ?? f?.flowPacketsPerSecond ?? 0),
  packetLengthMean: Number(f?.packet_length_mean ?? f?.packetLengthMean ?? 0),
  packetLengthStd: Number(f?.packet_length_std ?? f?.packetLengthStd ?? 0),
  classification: (f?.classification ?? 'Benign') as NetworkFlow['classification'],
  severity: (f?.severity ?? 'Low') as NetworkFlow['severity'],
  confidence: Number(f?.confidence ?? 0),
});

const normalizeStatus = (s: any): CaptureStatus => ({
  isCapturing: Boolean(s?.is_capturing ?? s?.isCapturing),
  activeInterface: s?.active_interface ?? s?.activeInterface ?? null,
  packetCount: Number(s?.packet_count ?? s?.packetCount ?? 0),
  byteCount: Number(s?.byte_count ?? s?.byteCount ?? 0),
  flowCount: Number(s?.flow_count ?? s?.flowCount ?? 0),
  durationSeconds: Number(s?.duration_seconds ?? s?.durationSeconds ?? 0),
  scapyAvailable: Boolean(s?.scapy_available ?? s?.scapyAvailable),
});

const columnHelper = createColumnHelper<NetworkFlow>();

export function LiveMonitoring() {
  const { success, info, error } = useToastHelpers();
  const [timeRange, setTimeRange] = React.useState('24h');
  const [mode, setMode] = React.useState<'demo' | 'real'>('demo');
  const [simulationStatus, setSimulationStatus] = React.useState<'idle' | 'running' | 'paused'>('idle');
  const [captureStatus, setCaptureStatus] = React.useState<CaptureStatus | null>(null);
  const [interfaces, setInterfaces] = React.useState<NetworkInterface[]>([]);
  const [selectedInterface, setSelectedInterface] = React.useState<string | null>(null);
  const [connectionError, setConnectionError] = React.useState<string | null>(null);
  const [liveData, setLiveData] = React.useState<TrafficDataPoint[]>(MOCK_TRAFFIC_DATA);
  const [capturedFlows, setCapturedFlows] = React.useState<NetworkFlow[]>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [protocolFilter, setProtocolFilter] = React.useState('');
  const [classificationFilter, setClassificationFilter] = React.useState('');
  const [severityFilter, setSeverityFilter] = React.useState('');
  const [selectedFlow, setSelectedFlow] = React.useState<NetworkFlow | null>(null);
  const [showDetails, setShowDetails] = React.useState(false);
  const [showInvestigate, setShowInvestigate] = React.useState(false);
  const [investigateFlow, setInvestigateFlow] = React.useState<NetworkFlow | null>(null);

  // Fetch available interfaces from backend
  React.useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/capture/interfaces`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: NetworkInterface[]) => {
        if (!cancelled && Array.isArray(data)) setInterfaces(data);
      })
      .catch((err) => {
        console.warn('Could not fetch interfaces from backend:', err.message);
        setConnectionError(`Backend not reachable at ${API_BASE}. Real monitoring requires the FastAPI backend running on port 8000.`);
      });

    return () => { cancelled = true; };
  }, []);

  // Poll capture status when real mode is active
  React.useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (mode === 'real' && captureStatus?.isCapturing) {
      intervalId = setInterval(() => {
        fetch(`${API_BASE}/capture/status`)
          .then(async (res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data: CaptureStatus) => {
            setCaptureStatus(normalizeStatus(data));
          })
          .catch((err) => {
            console.warn('Status poll failed:', err.message);
            setConnectionError('Lost connection to capture backend.');
            setCaptureStatus({ ...captureStatus!, isCapturing: false } as CaptureStatus);
          });
      }, 2000);
    }
    return () => clearInterval(intervalId);
  }, [mode, captureStatus?.isCapturing]);

  // Poll captured flows when real mode is active
  React.useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (mode === 'real' && captureStatus?.isCapturing) {
      intervalId = setInterval(() => {
        fetch(`${API_BASE}/capture/flows?limit=100`)
          .then(async (res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data: any[]) => {
            setCapturedFlows(Array.isArray(data) ? data.map(normalizeFlow) : []);
          })
          .catch((err) => {
            console.warn('Flows poll failed:', err.message);
          });
      }, 1500);
    }
    return () => clearInterval(intervalId);
  }, [mode, captureStatus?.isCapturing]);

  // Simulation interval (demo mode)
  React.useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (mode === 'demo' && simulationStatus === 'running') {
      intervalId = setInterval(() => {
        setLiveData(prev => {
          const newPoint: TrafficDataPoint = {
            timestamp: new Date().toISOString(),
            incoming: Math.floor(Math.random() * 2000) + 500,
            outgoing: Math.floor(Math.random() * 1500) + 300,
            normal: Math.floor(Math.random() * 1800) + 400,
            suspicious: Math.floor(Math.random() * 300) + 50,
          };
          return [...prev.slice(-47), newPoint];
        });
      }, 2000);
    }
    return () => clearInterval(intervalId);
  }, [mode, simulationStatus]);

  const handleStartDemo = () => {
    setSimulationStatus('running');
    setConnectionError(null);
    info('Monitoring Started', 'Live traffic simulation is now running');
  };

  const handlePause = () => {
    setSimulationStatus('paused');
    info('Monitoring Paused', 'Live traffic simulation paused');
  };

  const handleStopDemo = () => {
    setSimulationStatus('idle');
    setLiveData(MOCK_TRAFFIC_DATA);
    info('Monitoring Stopped', 'Live traffic simulation stopped and reset');
  };

  const handleStartRealCapture = async () => {
    if (!selectedInterface) {
      error('No Interface Selected', 'Please select a network interface before starting capture.');
      return;
    }
    setConnectionError(null);
    try {
      const res = await fetch(`${API_BASE}/capture/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interface: selectedInterface }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.json();
      setCaptureStatus({
        isCapturing: true,
        activeInterface: selectedInterface,
        packetCount: 0,
        byteCount: 0,
        flowCount: 0,
        durationSeconds: 0,
        scapyAvailable: true,
      } as CaptureStatus);
      success('Real Capture Started', `Live packet capture started on ${selectedInterface}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      error('Capture Start Failed', msg);
      setConnectionError(`Failed to start capture: ${msg}`);
    }
  };

  const handleStopRealCapture = async () => {
    try {
      const res = await fetch(`${API_BASE}/capture/stop`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setCaptureStatus({
        isCapturing: false,
        activeInterface: selectedInterface,
        packetCount: data.packet_count || 0,
        byteCount: data.byte_count || 0,
        flowCount: data.flow_count || 0,
        durationSeconds: data.duration_seconds || 0,
        scapyAvailable: true,
      } as CaptureStatus);
      setCapturedFlows([]);
      success('Capture Stopped', `Real-time monitoring stopped. ${data.flow_count || 0} flows captured.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      error('Capture Stop Failed', msg);
      setConnectionError(`Failed to stop capture: ${msg}`);
    }
  };

  const handleSwitchMode = (newMode: 'demo' | 'real') => {
    // Stop any active real capture before switching
    if (mode === 'real' && captureStatus?.isCapturing) {
      handleStopRealCapture();
    }
    setMode(newMode);
    setConnectionError(null);
    info('Mode Switched', `Switched to ${newMode === 'demo' ? 'Demo Mode' : 'Real Network Mode'}`);
  };

  const handleRefresh = () => {
    success('Data Refreshed', 'Latest network flow data loaded');
  };

  const handleExport = () => {
    success('Export Started', 'Network flow data export initiated');
  };

  const getActiveFlows = () => {
    if (mode === 'real') return capturedFlows;
    return MOCK_NETWORK_FLOWS.filter(flow => {
      if (searchQuery && !flow.sourceIp.includes(searchQuery) && !flow.destinationIp.includes(searchQuery)) {
        return false;
      }
      if (protocolFilter && flow.protocol !== protocolFilter) return false;
      if (classificationFilter && flow.classification !== classificationFilter) return false;
      if (severityFilter && flow.severity !== severityFilter) return false;
      return true;
    });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setProtocolFilter('');
    setClassificationFilter('');
    setSeverityFilter('');
  };

  const hasActiveFilters = searchQuery || protocolFilter || classificationFilter || severityFilter;

  const activeFlows = getActiveFlows();

  // Chart data for live traffic
  const chartData = mode === 'real' ? [] : liveData.slice(-30);

  // Real-time metric values based on capture status or demo data
  const metricCards = [
    {
      title: 'Incoming Traffic',
      value: mode === 'real'
        ? formatNumber(captureStatus?.packetCount || 0)
        : formatNumber(liveData[liveData.length - 1]?.incoming || 0) + ' pps',
      trend: 12.5,
      icon: Play,
      iconColor: 'nexus-primary',
      color: CHART_COLORS.primary,
    },
    {
      title: 'Outgoing Traffic',
      value: mode === 'real'
        ? formatNumber(captureStatus?.byteCount || 0) + ' B'
        : formatNumber(liveData[liveData.length - 1]?.outgoing || 0) + ' pps',
      trend: -3.2,
      icon: Pause,
      iconColor: 'nexus-cyan',
      color: CHART_COLORS.cyan,
    },
    {
      title: 'Total Network Flows',
      value: activeFlows.length.toString(),
      trend: 5.1,
      icon: AlertTriangle,
      iconColor: 'nexus-critical',
      color: CLASSIFICATION_COLORS.DDoS,
    },
    {
      title: 'Suspicious Flows',
      value: activeFlows.filter(f => f.classification !== 'Benign').length.toString(),
      trend: -1.2,
      icon: AlertTriangle,
      iconColor: 'nexus-high',
      color: CLASSIFICATION_COLORS.DoS,
    },
    {
      title: 'Active Hosts',
      value: new Set(activeFlows.map(f => f.sourceIp)).size.toString(),
      trend: 2.3,
      icon: Activity,
      iconColor: 'nexus-low',
      color: CLASSIFICATION_COLORS.Benign,
    },
  ];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-nexus-elevated border border-nexus-border rounded-lg p-3 shadow-nexus-elevated">
          <p className="text-xs font-medium text-nexus-textPrimary mb-2">{new Date(label).toLocaleTimeString()}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-nexus-textSecondary">{entry.name}:</span>
              <span className="font-mono text-nexus-textPrimary">{formatNumber(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const formatXAxis = (value: string) => {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatYAxis = (value: number) => formatNumber(value);

  // Table columns
  const flowColumns = [
    columnHelper.accessor('timestamp', {
      id: 'timestamp',
      header: 'Timestamp',
      cell: (info) => formatRelativeTime(info.getValue()),
    }),
    columnHelper.accessor('sourceIp', {
      id: 'sourceIp',
      header: 'Source IP',
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor('destinationIp', {
      id: 'destinationIp',
      header: 'Destination IP',
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor('sourcePort', {
      id: 'sourcePort',
      header: 'Src Port',
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor('destinationPort', {
      id: 'destinationPort',
      header: 'Dst Port',
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor('protocol', {
      id: 'protocol',
      header: 'Protocol',
      cell: ({ getValue }) => (
        <Badge
          variant="default"
          className="px-2 py-0.5"
          style={{ backgroundColor: getProtocolColor(getValue()) + '15', color: getProtocolColor(getValue()), borderColor: getProtocolColor(getValue()) + '30' }}
        >
          {getValue()}
        </Badge>
      ),
    }),
    columnHelper.accessor('packetCount', {
      id: 'packetCount',
      header: 'Packets',
      cell: (info) => formatNumber(info.getValue()),
    }),
    columnHelper.accessor('classification', {
      id: 'classification',
      header: 'Classification',
      cell: ({ getValue }) => (
        <Badge
          variant="classification"
          classification={getValue()}
          style={{ backgroundColor: getClassificationColor(getValue()) + '15', color: getClassificationColor(getValue()), borderColor: getClassificationColor(getValue()) + '30' }}
        >
          {getClassificationLabel(getValue())}
        </Badge>
      ),
    }),
    columnHelper.accessor('severity', {
      id: 'severity',
      header: 'Severity',
      cell: ({ getValue }) => <Badge variant="severity" severity={getValue()}>{getValue()}</Badge>,
    }),
    columnHelper.display('actions', ({ row }) => (
      <div className="flex items-center gap-1">
        <button
          className="btn-ghost px-2 py-1 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedFlow(row);
            setShowDetails(true);
          }}
        >
          View
        </button>
        <button
          className="btn-ghost px-2 py-1 text-xs text-nexus-primary"
          onClick={(e) => {
            e.stopPropagation();
            setInvestigateFlow(row);
            setShowInvestigate(true);
          }}
        >
          Investigate
        </button>
      </div>
    ), { id: 'actions', header: 'Actions' }),
  ];

  // IP Investigation panel logic
  const investigateSourceIp = investigateFlow?.sourceIp || '—';
  const investigateDestIp = investigateFlow?.destinationIp || '—';
  const investigateTimestamp = investigateFlow?.timestamp || '—';
  const investigateSrcPort = investigateFlow?.sourcePort || '—';
  const investigateDstPort = investigateFlow?.destinationPort || '—';
  const investigateProtocol = investigateFlow?.protocol || '—';
  const investigateClassification = investigateFlow?.classification || '—';
  const investigateSeverity = investigateFlow?.severity || '—';

  // Determine if an IP looks private
  const isPrivateIP = (ip: string) => {
    if (!ip || ip === '—') return null;
    return (
      ip.startsWith('10.') ||
      ip.startsWith('172.16.') || ip.startsWith('172.17.') || ip.startsWith('172.18.') ||
      ip.startsWith('172.19.') || ip.startsWith('172.20.') || ip.startsWith('172.21.') ||
      ip.startsWith('172.22.') || ip.startsWith('172.23.') || ip.startsWith('172.24.') ||
      ip.startsWith('172.25.') || ip.startsWith('172.26.') || ip.startsWith('172.27.') ||
      ip.startsWith('172.28.') || ip.startsWith('172.29.') || ip.startsWith('172.30.') ||
      ip.startsWith('172.31.') ||
      ip.startsWith('192.168.')
    );
  };

const investigateSrcPrivate = isPrivateIP(investigateSourceIp);

  return (
    <div className="space-y-6">
      {/* Connection Error Banner */}
      {connectionError && (
        <div className="rounded-lg border border-nexus-critical/30 bg-nexus-critical/5 p-4 text-nexus-critical text-sm">
          <ShieldAlert className="w-4 h-4 mr-2" />
          <strong>Connection Error:</strong> {connectionError}
        </div>
      )}

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Network Monitoring</h1>
          <p className="page-subtitle mt-1">Real-time network traffic analysis and threat detection</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="demo-badge">{mode === 'demo' ? DEMO_MODE_LABEL : 'REAL MODE - Live Packet Capture'}</span>
          <Button variant="ghost" size="sm" onClick={handleRefresh}>
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Mode Selector */}
      <Card className="min-w-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 whitespace-normal">
            <Globe className="w-4 h-4" />
            Capture Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleSwitchMode('demo')}>
              <div className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center border transition-colors',
                mode === 'demo'
                  ? 'bg-nexus-primary border-nexus-primary text-white'
                  : 'bg-transparent border-nexus-border text-nexus-textSecondary'
              )}>
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-nexus-textPrimary">{mode === 'demo' ? 'Active Mode' : 'Demo Mode'}</p>
                <p className="text-xs text-nexus-textMuted">Simulated network traffic for testing</p>
              </div>
            </div>
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleSwitchMode('real')}>
              <div className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center border transition-colors',
                mode === 'real'
                  ? 'bg-nexus-primary border-nexus-primary text-white'
                  : 'bg-transparent border-nexus-border text-nexus-textSecondary'
              )}>
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-nexus-textPrimary">{mode === 'real' ? 'Active Mode' : 'Real Mode'}</p>
                <p className="text-xs text-nexus-textMuted">Live packet capture via authorized interface</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Real Mode Controls */}
      {mode === 'real' && (
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-normal">
              <ShieldAlert className="w-4 h-4" />
              Real Network Capture
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-nexus-textSecondary">Interface</label>
                  <Select
                    value={selectedInterface || ''}
                    onValueChange={val => setSelectedInterface(val || null)}
                    options={interfaces.map(iface => {
                      let labelName = iface.name;
                      if (iface.description && iface.description !== `Network Interface: ${iface.name}`) {
                        labelName = iface.description;
                      } else if (iface.name.includes('NPF_')) {
                        // Create readable alias for Windows NPF adapters
                        const shortId = iface.name.split('{')[1]?.slice(0, 8) || iface.name;
                        labelName = `Adapter (${shortId}...)`;
                      }
                      return {
                        value: iface.name,
                        label: `${labelName} [${iface.ip || 'Dynamic'}]`,
                      };
                    })}
                    placeholder="Select interface..."
                    className="w-[320px]"
                    disabled={captureStatus?.isCapturing}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-3 h-3 rounded-full flex-shrink-0',
                    captureStatus?.isCapturing && 'bg-nexus-low animate-pulse',
                    !captureStatus?.isCapturing && connectionError && 'bg-nexus-critical',
                    !captureStatus?.isCapturing && !connectionError && 'bg-nexus-textMuted'
                  )} />
                  <span className="text-sm font-medium text-nexus-textPrimary">
                    {captureStatus?.isCapturing ? 'CAPTURING' : connectionError ? 'DISCONNECTED' : 'STOPPED'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleStartRealCapture}
                  disabled={captureStatus?.isCapturing || !selectedInterface || !!connectionError}
                >
                  <Play className="w-4 h-4" />
                  Start Real Monitoring
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleStopRealCapture}
                  disabled={!captureStatus?.isCapturing}
                >
                  <Square className="w-4 h-4" />
                  Stop
                </Button>
              </div>
            </div>

            {captureStatus?.isCapturing && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                  <p className="text-xs text-nexus-textMuted uppercase tracking-wider">Packets</p>
                  <p className="text-xl font-mono text-nexus-textPrimary">{formatNumber(captureStatus.packetCount)}</p>
                </div>
                <div className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                  <p className="text-xs text-nexus-textMuted uppercase tracking-wider">Bytes</p>
                  <p className="text-xl font-mono text-nexus-textPrimary">{formatNumber(captureStatus.byteCount)}</p>
                </div>
                <div className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                  <p className="text-xs text-nexus-textMuted uppercase tracking-wider">Flows</p>
                  <p className="text-xl font-mono text-nexus-textPrimary">{formatNumber(captureStatus.flowCount)}</p>
                </div>
                <div className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                  <p className="text-xs text-nexus-textMuted uppercase tracking-wider">Interface</p>
                  <p className="text-sm font-mono text-nexus-textPrimary truncate">{captureStatus.activeInterface || '—'}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Simulation Controls (Demo Mode Only) */}
      {mode === 'demo' && (
        <Card className="border-nexus-primary/30 min-w-0">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-3 h-3 rounded-full flex-shrink-0',
                  simulationStatus === 'running' && 'bg-nexus-low animate-pulse',
                  simulationStatus === 'paused' && 'bg-nexus-high',
                  simulationStatus === 'idle' && 'bg-nexus-textMuted'
                )} />
                <span className="text-sm font-medium text-nexus-textPrimary">
                  {simulationStatus === 'running' ? 'LIVE' : simulationStatus === 'paused' ? 'PAUSED' : 'STOPPED'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={simulationStatus !== 'running' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={handleStartDemo}
                  disabled={simulationStatus === 'running'}
                >
                  <Play className="w-4 h-4" />
                  Start
                </Button>
                <Button
                  variant={simulationStatus === 'running' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={handlePause}
                  disabled={simulationStatus !== 'running'}
                >
                  <Pause className="w-4 h-4" />
                  Pause
                </Button>
                <Button
                  variant={simulationStatus !== 'idle' ? 'danger' : 'ghost'}
                  size="sm"
                  onClick={handleStopDemo}
                  disabled={simulationStatus === 'idle'}
                >
                  <Square className="w-4 h-4" />
                  Stop
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {metricCards.map((metric, index) => (
          <motion.div key={metric.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
            <Card className="metric-card">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-nexus-textSecondary truncate">{metric.title}</p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-nexus-textPrimary tabular-nums">{metric.value}</span>
                      {metric.trend !== undefined && metric.trend !== 0 && (
                        <span className={cn('flex items-center gap-1 text-xs font-medium', metric.trend > 0 ? 'text-nexus-low' : 'text-nexus-critical')}>
                          {metric.trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {Math.abs(metric.trend).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={cn('flex-shrink-0 p-2 rounded-lg', `bg-${metric.iconColor}/15`, `text-${metric.iconColor}`)}>
                    <metric.icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Live Traffic Chart */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between py-4">
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-nexus-primary" />
              {mode === 'real' ? 'Live Packet Stream' : 'Live Traffic Feed'}
            </CardTitle>
            {mode === 'demo' && (
              <Select
                options={TIME_RANGES.map(r => ({ value: r.value, label: r.label }))}
                value={timeRange}
                onValueChange={setTimeRange}
                className="w-[140px]"
              />
            )}
            {mode === 'real' && captureStatus?.isCapturing && (
              <span className="px-3 py-1 rounded-md text-xs font-medium bg-nexus-low/10 text-nexus-low border border-nexus-low/20">
                LIVE CAPTURE
              </span>
            )}
          </CardHeader>
          <CardContent className="p-0 pb-4">
            <div className="h-[350px] w-full p-4 flex items-center justify-center">
              {mode === 'real' && !captureStatus?.isCapturing && (
                <div className="text-center text-nexus-textMuted">
                  <WifiOff className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm">Start Real Monitoring to view live packet stream</p>
                </div>
              )}
              {mode === 'real' && captureStatus?.isCapturing && (
                <div className="h-full w-full p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={[]} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                      <XAxis dataKey="timestamp" tick={{ fill: CHART_COLORS.textMuted, fontSize: 10 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} />
                      <YAxis tick={{ fill: CHART_COLORS.textMuted, fontSize: 10 }} axisLine={false} tickLine={false} width={48} tickFormatter={formatYAxis} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line type="linear" dataKey="incoming" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} name="Incoming" />
                      <Line type="linear" dataKey="outgoing" stroke={CHART_COLORS.cyan} strokeWidth={2} dot={false} name="Outgoing" />
                      <Area type="linear" dataKey="normal" stroke={CHART_COLORS.ok} strokeWidth={1.5} fill={CHART_COLORS.ok} fillOpacity={0.10} dot={false} name="Normal" />
                      <Area type="linear" dataKey="suspicious" stroke={CHART_COLORS.warning} strokeWidth={1.5} fill={CHART_COLORS.warning} fillOpacity={0.10} dot={false} name="Suspicious" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              {mode === 'demo' && (
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 12, right: 28, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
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
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line type="monotone" dataKey="incoming" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} activeDot={{ r: 6 }} name="Incoming" animationDuration={300} />
                      <Line type="monotone" dataKey="outgoing" stroke={CHART_COLORS.cyan} strokeWidth={2} dot={false} activeDot={{ r: 6 }} name="Outgoing" animationDuration={300} />
                      <Area type="monotone" dataKey="normal" stroke={CHART_COLORS.ok} strokeWidth={1.5} fill={CHART_COLORS.ok} fillOpacity={0.10} dot={false} activeDot={{ r: 6 }} name="Normal" animationDuration={300} />
                      <Area type="monotone" dataKey="suspicious" stroke={CHART_COLORS.warning} strokeWidth={1.5} fill={CHART_COLORS.warning} fillOpacity={0.10} dot={false} activeDot={{ r: 6 }} name="Suspicious" animationDuration={300} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Network Flow Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between py-4">
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-nexus-primary" />
              Network Flow Table
            </CardTitle>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                  <X className="w-4 h-4" />
                  Clear Filters
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0 pb-4">
            {/* Filters */}
            <div className="p-4 border-b border-nexus-border bg-nexus-elevated/30">
              <div className="flex flex-wrap gap-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-textMuted" />
                  <Input
                    placeholder="Search by IP..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select
                  options={[
                    { value: '', label: 'All Protocols' },
                    { value: 'TCP', label: 'TCP' },
                    { value: 'UDP', label: 'UDP' },
                    { value: 'ICMP', label: 'ICMP' },
                  ]}
                  value={protocolFilter}
                  onValueChange={setProtocolFilter}
                  placeholder="Protocol"
                  className="w-[160px]"
                />
                <Select
                  options={[
                    { value: '', label: 'All Classifications' },
                    { value: 'Benign', label: 'Benign' },
                    { value: 'DoS', label: 'DoS' },
                    { value: 'DDoS', label: 'DDoS' },
                    { value: 'PortScan', label: 'Port Scan' },
                    { value: 'BruteForce', label: 'Brute Force' },
                    { value: 'Botnet', label: 'Botnet' },
                    { value: 'WebAttack', label: 'Web Attack' },
                    { value: 'Infiltration', label: 'Infiltration' },
                  ]}
                  value={classificationFilter}
                  onValueChange={setClassificationFilter}
                  placeholder="Classification"
                  className="w-[180px]"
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
                  className="w-[160px]"
                />
              </div>
            </div>

            {/* Table */}
            <DataTable
              columns={flowColumns}
              data={activeFlows}
              searchable={false}
              pagination={true}
              pageSize={15}
              selectable={false}
              onRowClick={(row) => {
                setSelectedFlow(row);
                setShowDetails(true);
              }}
              emptyMessage={
                mode === 'real' && !captureStatus?.isCapturing
                  ? 'No live capture data. Start Real Monitoring on an authorized interface.'
                  : 'No network flows match the current filters'
              }
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Flow Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Flow Details</DialogTitle>
            <DialogDescription>Detailed information for the selected network flow</DialogDescription>
          </DialogHeader>
          {selectedFlow && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Flow ID</p>
                  <p className="text-sm font-mono text-nexus-textPrimary">{selectedFlow.id}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Timestamp</p>
                  <p className="text-sm text-nexus-textPrimary">{new Date(selectedFlow.timestamp).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Source IP</p>
                  <p className="text-sm text-nexus-textPrimary">{selectedFlow.sourceIp}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Destination IP</p>
                  <p className="text-sm text-nexus-textPrimary">{selectedFlow.destinationIp}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Source Port</p>
                  <p className="text-sm text-nexus-textPrimary">{selectedFlow.sourcePort}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Destination Port</p>
                  <p className="text-sm text-nexus-textPrimary">{selectedFlow.destinationPort}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Protocol</p>
                  <Badge
                    variant="default"
                    style={{ backgroundColor: getProtocolColor(selectedFlow.protocol) + '15', color: getProtocolColor(selectedFlow.protocol), borderColor: getProtocolColor(selectedFlow.protocol) + '30' }}
                  >
                    {selectedFlow.protocol}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Classification</p>
                  <Badge
                    variant="classification"
                    classification={selectedFlow.classification}
                    style={{ backgroundColor: getClassificationColor(selectedFlow.classification) + '15', color: getClassificationColor(selectedFlow.classification), borderColor: getClassificationColor(selectedFlow.classification) + '30' }}
                  >
                    {getClassificationLabel(selectedFlow.classification)}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Severity</p>
                  <Badge variant="severity" severity={selectedFlow.severity}>{selectedFlow.severity}</Badge>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Packet Count</p>
                  <p className="text-sm text-nexus-textPrimary">{formatNumber(selectedFlow.packetCount)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Byte Count</p>
                  <p className="text-sm text-nexus-textPrimary">{formatNumber(selectedFlow.byteCount)} bytes</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Flow Duration</p>
                  <p className="text-sm text-nexus-textPrimary">{formatDuration(selectedFlow.flowDuration)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Flow Bytes/sec</p>
                  <p className="text-sm text-nexus-textPrimary">{formatNumber(selectedFlow.flowBytesPerSecond)}/s</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Flow Packets/sec</p>
                  <p className="text-sm text-nexus-textPrimary">{formatNumber(selectedFlow.flowPacketsPerSecond)}/s</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Packet Length Mean</p>
                  <p className="text-sm text-nexus-textPrimary">{selectedFlow.packetLengthMean.toFixed(1)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Packet Length Std Dev</p>
                  <p className="text-sm text-nexus-textPrimary">{selectedFlow.packetLengthStd.toFixed(1)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Confidence</p>
                  <p className="text-sm text-nexus-textPrimary">{(selectedFlow.confidence * 100).toFixed(1)}%</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* IP Investigation Dialog */}
      <Dialog open={showInvestigate} onOpenChange={setShowInvestigate}>
        <DialogContent className="max-w-lg max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>IP Investigation</DialogTitle>
            <DialogDescription>Observed network flow details for source IP investigation</DialogDescription>
          </DialogHeader>
          <div className="p-4 space-y-4">
            <div className="mb-4">
              <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Source IP Classification</p>
              <div className="flex items-center gap-2">
                <span className={cn('w-3 h-3 rounded-full', investigateSrcPrivate === true ? 'bg-nexus-low' : investigateSrcPrivate === false ? 'bg-nexus-critical' : 'bg-nexus-textMuted')} />
                {investigateSrcPrivate === true ? 'Private / Internal IP' : investigateSrcPrivate === false ? 'Public / External IP' : 'Unknown'}
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-4 p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Source IP</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateSourceIp}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Destination IP</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateDestIp}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Source Port</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateSrcPort}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Destination Port</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateDstPort}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Protocol</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateProtocol}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Classification</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateClassification}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Severity</p>
                  <p className="font-mono text-nexus-textPrimary">{investigateSeverity}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">First Observed</p>
                  <p className="font-mono text-nexus-textPrimary">{new Date(investigateTimestamp).toLocaleString()}</p>
                </div>
              </div>
              <div className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50">
                <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider mb-2">VPN / Proxy Indicator</p>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  <span className="text-nexus-textMuted">
                    {investigateSrcPrivate === false
                      ? 'Public IP detected — VPN/proxy usage cannot be confirmed from packet headers alone. Original IP: Unknown.'
                      : investigateSrcPrivate === true
                      ? 'Private/internal IP — no VPN indicator applicable.'
                      : 'Unable to determine IP classification.'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setShowInvestigate(false)}>
              Close
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setShowInvestigate(false); setShowDetails(true); }}>
              View Flow Details
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
