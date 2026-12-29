// NEXUS NIDS - Connected Devices / SOC Devices Page
// Displays live connected device inventory from authorized network sensors

import * as React from 'react';
import {
  Smartphone,
  Laptop,
  Server,
  Wifi,
  Shield,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Activity,
  History,
  Info,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { DataTable } from '../components/ui/Table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/Dialog';
import { formatNumber, formatRelativeTime } from '../utils';
import { useToastHelpers } from '../hooks/useToast';

const API_BASE = 'http://localhost:8000/api/v1';

interface Device {
  ip: string;
  mac: string;
  hostname: string;
  firstSeen: string;
  lastSeen: string;
  sensor: string;
  packetsSent: number;
  packetsReceived: number;
  bytesSent: number;
  bytesReceived: number;
  alertCount: number;
  alerts: string[];
  isRandomMac: boolean;
  status: 'active' | 'inactive';
}

interface IPChange {
  id: string;
  timestamp: string;
  mac: string;
  oldIp: string;
  newIp: string;
  reason: string;
  provenance: string;
}

export function ConnectedDevices() {
  const { success } = useToastHelpers();
  const [devices, setDevices] = React.useState<Device[]>([]);
  const [ipHistory, setIpHistory] = React.useState<IPChange[]>([]);
  const [labEvents, setLabEvents] = React.useState<any[]>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(true);
  const [sensorStatus, setSensorStatus] = React.useState<any>(null);
  const [selectedDevice, setSelectedDevice] = React.useState<Device | null>(null);
  const [showDeviceDialog, setShowDeviceDialog] = React.useState(false);

  const fetchDevices = React.useCallback(() => {
    Promise.all([
      fetch(`${API_BASE}/soc/devices`).then(res => res.ok ? res.json() : []).catch(() => []),
      fetch(`${API_BASE}/soc/ip-history`).then(res => res.ok ? res.json() : []).catch(() => []),
      fetch(`${API_BASE}/soc/sensor-status`).then(res => res.ok ? res.json() : null).catch(() => null),
      fetch(`${API_BASE}/soc/lab-events`).then(res => res.ok ? res.json() : []).catch(() => []),
    ])
      .then(([deviceData, historyData, statusData, labData]) => {
        setDevices(Array.isArray(deviceData) ? deviceData : []);
        setIpHistory(Array.isArray(historyData) ? historyData : []);
        setSensorStatus(statusData);
        setLabEvents(Array.isArray(labData) ? labData : []);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch SOC data:', err);
        setDevices([]);
        setIpHistory([]);
        setIsLoading(false);
      });
  }, []);

  React.useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 5000);
    return () => clearInterval(interval);
  }, [fetchDevices]);

  const filteredDevices = Array.isArray(devices) ? devices.filter(d =>
    (d.ip || '').includes(searchQuery) ||
    (d.mac || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.hostname || '').toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];

  const deviceColumns = [
    {
      header: '',
      cell: ({ row }: { row: Device }) => {
        const ip = row.ip;
        if (ip.endsWith('.1')) return <Server className="w-4 h-4 text-nexus-primary" />;
        if (row.hostname.includes('phone') || row.hostname.includes('android') || row.hostname.includes('ios'))
          return <Smartphone className="w-4 h-4 text-nexus-cyan" />;
        return <Laptop className="w-4 h-4 text-nexus-textSecondary" />;
      },
    },
    {
      accessorKey: 'hostname' as keyof Device,
      header: 'Device Name',
      cell: ({ row, getValue }: { row: Device; getValue: () => any }) => (
        <div className="flex flex-col">
          <span className="font-medium text-nexus-textPrimary">{getValue()}</span>
          <span className="text-[10px] text-nexus-textMuted uppercase tracking-wider">{row.sensor}</span>
        </div>
      ),
    },
    {
      accessorKey: 'ip' as keyof Device,
      header: 'IP Address',
      cell: ({ getValue }: { getValue: () => any }) => <span className="font-mono text-nexus-textPrimary">{getValue()}</span>,
    },
    {
      accessorKey: 'mac' as keyof Device,
      header: 'MAC Address',
      cell: ({ row, getValue }: { row: Device; getValue: () => any }) => (
        <div className="flex flex-col">
          <span className="font-mono text-nexus-textSecondary">{getValue()}</span>
          {row.isRandomMac && (
            <span className="text-[9px] text-nexus-warning/80">Randomized MAC</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'lastSeen' as keyof Device,
      header: 'Last Active',
      cell: ({ getValue }: { getValue: () => any }) => formatRelativeTime(getValue()),
    },
    {
      header: 'Traffic (Total)',
      cell: ({ row }: { row: Device }) => (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-[11px]">
            <ArrowUpRight className="w-3 h-3 text-nexus-cyan" />
            <span>{formatNumber(row.bytesSent)} B</span>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <ArrowDownLeft className="w-3 h-3 text-nexus-primary" />
            <span>{formatNumber(row.bytesReceived)} B</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'alertCount' as keyof Device,
      header: 'Alerts',
      cell: ({ getValue }: { getValue: () => any }) => (
        getValue() > 0 ? (
          <Badge variant="severity" severity="High" className="gap-1">
            <ShieldAlert className="w-3 h-3" />
            {getValue()}
          </Badge>
        ) : (
          <Badge variant="default" className="text-nexus-textMuted border-nexus-border">0</Badge>
        )
      ),
    },
    {
      header: 'Actions',
      cell: ({ row }: { row: Device }) => (
        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setSelectedDevice(row); setShowDeviceDialog(true); }}>
          Analyze
        </Button>
      ),
    },
  ];

  // Derive overall sensor connectivity from real backend state (never assume "active")
  const sensors = Array.isArray(sensorStatus?.sensors) ? sensorStatus.sensors : [];
  const anySensorOnline = sensors.some((s: any) => s.status === 'online');
  const sensorsKnown = sensors.length > 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">SOC Connected Devices</h1>
          <p className="page-subtitle mt-1">Real-time inventory of observed network participants</p>
        </div>
        <div className="flex items-center gap-3">
          {anySensorOnline ? (
            <Badge variant="default" className="bg-nexus-primary/5 text-nexus-primary border-nexus-primary/20 gap-2 px-3 py-1">
              <div className="w-2 h-2 rounded-full bg-nexus-primary animate-pulse" />
              SOC SENSOR ACTIVE
            </Badge>
          ) : (
            <Badge variant="default" className="bg-nexus-high/5 text-nexus-high border-nexus-high/20 gap-2 px-3 py-1">
              <div className="w-2 h-2 rounded-full bg-nexus-high" />
              {sensorsKnown ? 'SENSOR DISCONNECTED' : 'SENSOR DATA UNAVAILABLE'}
            </Badge>
          )}
          <Button variant="ghost" size="sm" onClick={() => fetchDevices()}>
            <Activity className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Sensor Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sensors.map((sensor: any) => (
          <Card key={sensor.id} className="border-nexus-border/40">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  sensor.status === 'online' ? 'bg-nexus-low/10 text-nexus-low' : 'bg-nexus-textMuted/10 text-nexus-textMuted'
                )}>
                  {sensor.type.includes('Suricata') ? <Shield className="w-5 h-5" /> : sensor.type.includes('Zeek') ? <Zap className="w-5 h-5" /> : <Wifi className="w-5 h-5" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-nexus-textPrimary">{sensor.name}</p>
                  <p className="text-xs text-nexus-textMuted">{sensor.type}</p>
                </div>
              </div>
              <Badge variant={sensor.status === 'online' ? 'default' : 'default'} className={cn(
                'text-[10px] px-2 py-0',
                sensor.status === 'online' ? 'bg-nexus-low/20 text-nexus-low border-nexus-low/30' : 'text-nexus-textMuted'
              )}>
                {String(sensor.status ?? 'unknown').toUpperCase()}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Device List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-nexus-primary" />
            Connected Inventory ({filteredDevices.length})
          </CardTitle>
          <div className="relative w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-textMuted" />
            <Input
              placeholder="Search by IP, MAC, or Hostname..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={deviceColumns}
            data={filteredDevices}
            pagination={true}
            pageSize={10}
            emptyMessage={isLoading ? "Initializing sensors..." : "No devices observed on the authorized network segments"}
          />
        </CardContent>
      </Card>

      {labEvents.length > 0 && (
        <Card className="border-nexus-cyan/30">
          <CardHeader className="flex flex-row items-center justify-between py-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-nexus-cyan" />
              Authorized Lab Web Traffic ({labEvents.length})
            </CardTitle>
            <Badge variant="default" className="bg-nexus-cyan/10 text-nexus-cyan border-nexus-cyan/20">
              LAB WEB TRAFFIC
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[360px] overflow-y-auto">
              {labEvents.slice().reverse().map((ev: any) => {
                const key = ev?.id ?? JSON.stringify(ev);
                return (
                  <div key={key} className="flex items-center justify-between px-4 py-2 border-b border-nexus-border/40 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-nexus-textPrimary whitespace-nowrap">{ev?.sourceIp}</span>
                      <span className="text-nexus-textMuted">&rarr;</span>
                      <span className="font-mono text-nexus-textSecondary whitespace-nowrap">{ev?.destinationIp}</span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-mono text-nexus-secondary truncate max-w-[160px]">{ev?.path}</span>
                      <span className="text-[10px] text-nexus-textMuted whitespace-nowrap">{formatRelativeTime(String(ev?.timestamp ?? new Date().toISOString()))}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* IP Assignment History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="w-5 h-5 text-nexus-cyan" />
              IP Change Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ipHistory.length === 0 ? (
              <div className="h-[200px] flex flex-col items-center justify-center text-nexus-textMuted">
                <Clock className="w-8 h-8 mb-2 opacity-20" />
                <p className="text-sm italic">No IP reassignments captured in current session</p>
              </div>
            ) : (
              <div className="space-y-3">
                {ipHistory.map((event) => (
                  <div key={event.id} className="relative pl-6 pb-4 border-l border-nexus-border last:pb-0">
                    <div className="absolute left-[-5px] top-1 w-2 h-2 rounded-full bg-nexus-cyan" />
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-nexus-textPrimary">{formatRelativeTime(event.timestamp)}</span>
                        <Badge variant="default" className="text-[10px] px-1.5 py-0 border-nexus-border/50 text-nexus-textMuted">
                          {event.provenance}
                        </Badge>
                      </div>
                      <p className="text-sm text-nexus-textSecondary">
                        Device <span className="font-mono text-nexus-textPrimary">{event.mac}</span> changed from
                        <span className="font-mono text-nexus-textPrimary mx-1">{event.oldIp}</span> to
                        <span className="font-mono text-nexus-textPrimary mx-1">{event.newIp}</span>
                      </p>
                      <p className="text-[11px] text-nexus-cyan/80 italic">Reason: {event.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Network Limitations Notice */}
        <Card className="bg-nexus-elevated/20 border-nexus-border/40">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-nexus-textSecondary">
              <Info className="w-5 h-5" />
              Sensor Limitations & Privacy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-nexus-textSecondary leading-relaxed">
            <p>
              The SOC Device Inventory relies on evidence-backed telemetry from authorized campus sensors and lab mirrors.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-nexus-textPrimary">MAC Addresses:</strong> MAC visibility is limited to the local Layer 2 segment. Devices reaching the sensor via a router will show the gateway MAC or be listed as "Unknown (L3/NAT)".
              </li>
              <li>
                <strong className="text-nexus-textPrimary">Privacy Features:</strong> Modern mobile devices often use <span className="text-nexus-warning">randomized MAC addresses</span>. The inventory flags these when detected to assist in correlation.
              </li>
              <li>
                <strong className="text-nexus-textPrimary">VPN Usage:</strong> Encrypted tunnels hide the payload and original internal source IP. The inventory displays only the observable tunnel endpoint.
              </li>
              <li>
                <strong className="text-nexus-textPrimary">Authorization:</strong> This platform only monitors consented student devices on the explicitly approved college lab network. Unauthorized traffic interception is strictly prohibited.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Device Detail Dialog */}
      <Dialog open={showDeviceDialog} onOpenChange={setShowDeviceDialog}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Device Investigation — {selectedDevice?.ip ?? ''}</DialogTitle>
            <DialogDescription>Evidence observed for this device across authorized sensors</DialogDescription>
          </DialogHeader>
          {selectedDevice && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 text-sm">
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Hostname / Alias</p>
                  <p className="text-nexus-textPrimary truncate">{selectedDevice.hostname}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">IP Address</p>
                  <p className="font-mono text-nexus-textPrimary">{selectedDevice.ip}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">MAC</p>
                  <p className="font-mono text-nexus-textSecondary truncate">{selectedDevice.mac}</p>
                  {selectedDevice.isRandomMac && (
                    <span className="text-[10px] text-nexus-warning/80">Randomized MAC</span>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Data Source</p>
                  <p className="text-xs text-nexus-textSecondary truncate">{selectedDevice.sensor}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">First Seen</p>
                  <p className="text-xs text-nexus-textSecondary">{formatRelativeTime(selectedDevice.firstSeen)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">Last Seen</p>
                  <p className="text-xs text-nexus-textSecondary">{formatRelativeTime(selectedDevice.lastSeen)}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider mb-2">Traffic Volume</p>
                <div className="flex items-center gap-4 p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 text-sm">
                  <div className="flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3 text-nexus-cyan" />
                    <span>{formatNumber(selectedDevice.bytesSent)} B sent</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ArrowDownLeft className="w-3 h-3 text-nexus-primary" />
                    <span>{formatNumber(selectedDevice.bytesReceived)} B recv</span>
                  </div>
                  <Badge variant="default" className="ml-auto bg-nexus-high/10 text-nexus-high border-nexus-high/20">
                    <ShieldAlert className="w-3 h-3 mr-1" />
                    {selectedDevice.alertCount} alerts
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider mb-2">Observed Lab Web Traffic</p>
                {labEvents.filter((e: any) => e?.sourceIp === selectedDevice.ip || e?.destinationIp === selectedDevice.ip).length === 0 ? (
                  <div className="p-3 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 text-sm text-nexus-textMuted">
                    No lab web traffic observed for this device. Encrypted / unavailable sources show only None.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto">
                    {labEvents
                      .filter((e: any) => e?.sourceIp === selectedDevice.ip || e?.destinationIp === selectedDevice.ip)
                      .slice()
                      .reverse()
                      .map((ev: any, i: number) => (
                        <div key={`${ev?.id ?? i}-${i}`} className="p-2 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 text-sm flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-mono text-nexus-textPrimary truncate">{ev?.path}</p>
                            <p className="text-[10px] text-nexus-textMuted truncate">
                              {ev?.sourceIp} &rarr; {ev?.destinationIp}:{ev?.destinationPort} · {ev?.protocol}
                            </p>
                          </div>
                          <span className="text-[10px] text-nexus-textMuted whitespace-nowrap">{formatRelativeTime(String(ev?.timestamp ?? new Date().toISOString()))}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
              <p className="text-[11px] text-nexus-textMuted italic">
                Lab web traffic is evidence from the authorized local HTTP test server only and is not presented as full
                network-wide capture. MACs, browsing history, VPN usage and attack identities are only shown when actually observed.
              </p>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setShowDeviceDialog(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
