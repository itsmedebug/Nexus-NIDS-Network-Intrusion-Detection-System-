// NEXUS NIDS - Threat Analysis Page

import * as React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  AlertCircle,
  Target,
  Server,
  Brain,
  Clock,
  ExternalLink,
  Download,
  CheckCircle,
  Loader2,
  ChevronLeft,
  MessageSquare,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import { Textarea } from '../components/ui/Textarea';
import { formatNumber, formatRelativeTime, getClassificationColor, getClassificationLabel, getSeverityColor, getProtocolColor } from '../utils';
import type { SecurityAlert, FlowClassification, Severity } from '../types';
import {
  MOCK_SECURITY_ALERTS,
  CLASSIFICATION_COLORS,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const mockThreatDetails: Record<string, any> = {
  'alert-001': {
    description: 'Distributed denial of service attack detected targeting web server. High volume of SYN floods from multiple sources coordinated through a botnet infrastructure.',
    attackType: 'DDoS' as FlowClassification,
    severity: 'Critical' as Severity,
    detectionEngine: 'AI Model (Random Forest v2.4.1)',
    confidence: 0.94,
    flowDetails: {
      sourceIp: '192.168.1.45',
      destinationIp: '10.0.0.10',
      sourcePort: 54321,
      destinationPort: 80,
      protocol: 'TCP',
      packetCount: 15420,
      byteCount: 12450000,
      flowDuration: 45000,
      flowBytesPerSecond: 276666,
      flowPacketsPerSecond: 342,
      packetLengthMean: 807,
      packetLengthStd: 245,
    },
    relatedAlerts: ['NEX-2024-001245', 'NEX-2024-001246'],
    affectedHost: 'web-01.corp.nexus (10.0.0.10)',
    timeline: [
      { time: '10:23:45', event: 'Initial SYN flood detected', severity: 'Medium' },
      { time: '10:24:12', event: 'Traffic volume exceeds threshold', severity: 'High' },
      { time: '10:24:45', event: 'Multiple source IPs identified', severity: 'High' },
      { time: '10:25:10', event: 'AI Model classifies as DDoS', severity: 'Critical' },
      { time: '10:25:30', event: 'Alert generated and queued', severity: 'Critical' },
    ],
    features: [
      { feature: 'Flow Duration', importance: 0.31, value: 45000 },
      { feature: 'Flow Packets/s', importance: 0.28, value: 342 },
      { feature: 'Packet Length Std', importance: 0.19, value: 245 },
      { feature: 'SYN Flag Count', importance: 0.15, value: 14890 },
      { feature: 'Flow Bytes/s', importance: 0.07, value: 276666 },
    ],
  },
  'alert-002': {
    description: 'SSH brute force attempt with 247 failed login attempts in 5 minutes from internal workstation. Possible compromised credential or insider threat.',
    attackType: 'BruteForce' as FlowClassification,
    severity: 'High' as Severity,
    detectionEngine: 'Suricata',
    confidence: 0.89,
    flowDetails: {
      sourceIp: '10.0.0.23',
      destinationIp: '192.168.1.100',
      sourcePort: 42156,
      destinationPort: 22,
      protocol: 'TCP',
      packetCount: 247,
      byteCount: 18900,
      flowDuration: 300000,
      flowBytesPerSecond: 63,
      flowPacketsPerSecond: 0.82,
      packetLengthMean: 76,
      packetLengthStd: 12,
    },
    relatedAlerts: [],
    affectedHost: 'ws-05.corp.nexus (192.168.1.100)',
    timeline: [
      { time: '10:15:22', event: 'First failed SSH login', severity: 'Low' },
      { time: '10:17:45', event: '20 failed attempts detected', severity: 'Medium' },
      { time: '10:19:30', event: '100 failed attempts - pattern recognized', severity: 'High' },
      { time: '10:20:15', event: '247 failed attempts - alert triggered', severity: 'High' },
    ],
    features: [
      { feature: 'Failed Login Count', importance: 0.42, value: 247 },
      { feature: 'Flow Duration', importance: 0.25, value: 300000 },
      { feature: 'Destination Port (22)', importance: 0.18, value: 22 },
      { feature: 'Packet Length Mean', importance: 0.15, value: 76 },
    ],
  },
  'alert-007': {
    description: 'Database exfiltration attempt. Unusual SELECT * queries from non-admin host. Large data transfer detected to external destination.',
    attackType: 'Infiltration' as FlowClassification,
    severity: 'Critical' as Severity,
    detectionEngine: 'Hybrid (AI Model + Zeek)',
    confidence: 0.91,
    flowDetails: {
      sourceIp: '192.168.1.55',
      destinationIp: '10.0.0.20',
      sourcePort: 41235,
      destinationPort: 3306,
      protocol: 'TCP',
      packetCount: 8920,
      byteCount: 45600000,
      flowDuration: 180000,
      flowBytesPerSecond: 253333,
      flowPacketsPerSecond: 49,
      packetLengthMean: 5112,
      packetLengthStd: 3421,
    },
    relatedAlerts: [],
    affectedHost: 'db-01.corp.nexus (10.0.0.20)',
    timeline: [
      { time: '07:45:12', event: 'Unusual database connection from dev workstation', severity: 'Medium' },
      { time: '07:46:30', event: 'SELECT * queries detected on sensitive tables', severity: 'High' },
      { time: '07:48:00', event: 'Large outbound data transfer initiated', severity: 'Critical' },
      { time: '07:50:15', event: '45MB transferred - exfiltration confirmed', severity: 'Critical' },
    ],
    features: [
      { feature: 'Byte Count', importance: 0.38, value: 45600000 },
      { feature: 'Packet Length Mean', importance: 0.29, value: 5112 },
      { feature: 'Packet Length Std', importance: 0.18, value: 3421 },
      { feature: 'Destination Port (3306)', importance: 0.15, value: 3306 },
    ],
  },
};

function getThreatDetail(alertId: string) {
  return mockThreatDetails[alertId] || mockThreatDetails['alert-001'];
}

export function ThreatAnalysis() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success } = useToastHelpers();

  const alert = MOCK_SECURITY_ALERTS.find(a => a.id === id) || MOCK_SECURITY_ALERTS[0];
  const detail = getThreatDetail(alert.id);

  const [activeTab, setActiveTab] = React.useState<'overview' | 'details' | 'explanation' | 'timeline'>('overview');
  const handleTabChange = (tabId: 'overview' | 'details' | 'explanation' | 'timeline') => {
    setActiveTab(tabId);
  };
  const [investigationStatus, setInvestigationStatus] = React.useState<SecurityAlert['status']>(alert.status);
  const [notes, setNotes] = React.useState(alert.investigationNotes || []);
  const [newNote, setNewNote] = React.useState('');
  const [showNoteDialog, setShowNoteDialog] = React.useState(false);

  const handleStatusChange = (status: SecurityAlert['status']) => {
    setInvestigationStatus(status);
    success('Status Updated', `Alert marked as ${status}`);
  };

  const handleAddNote = () => {
    if (newNote.trim()) {
      const note = {
        id: `note-${Date.now()}`,
        alertId: alert.id,
        author: 'Current Analyst',
        content: newNote,
        timestamp: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setNotes(prev => [note, ...prev]);
      setNewNote('');
      setShowNoteDialog(false);
      success('Note Added', 'Investigation note has been added');
    }
  };

  const handleExport = () => {
    success('Export Started', 'Threat details export initiated');
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: AlertTriangle },
    { id: 'details', label: 'Flow Details', icon: Target },
    { id: 'explanation', label: 'AI Explanation', icon: Brain },
    { id: 'timeline', label: 'Timeline', icon: Clock },
  ];

  return (
    <div className="space-y-6 min-w-0">
      {/* Page Header */}
      <div className="page-header min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1 min-w-0">
              <Badge variant="severity" severity={alert.severity} className="text-sm">
                {alert.severity}
              </Badge>
              <Badge
                variant="classification"
                classification={alert.attackType}
                className="text-sm"
                style={{ backgroundColor: getClassificationColor(alert.attackType) + '15', color: getClassificationColor(alert.attackType), borderColor: getClassificationColor(alert.attackType) + '30' }}
              >
                {getClassificationLabel(alert.attackType)}
              </Badge>
            </div>
            <h1 className="page-title whitespace-normal leading-tight">{alert.alertId}</h1>
            <p className="page-subtitle mt-1 whitespace-normal leading-tight">{detail.description}</p>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="demo-badge">{DEMO_MODE_LABEL} - Illustrative Data</span>
            <Button variant="outline" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export
            </Button>
            <Button variant="ghost" onClick={() => navigate('/alerts')}>
              <ChevronLeft className="w-4 h-4" />
              Back to Alerts
            </Button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 min-w-0">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="min-w-0">
          <Card className="metric-card min-w-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-nexus-critical/15 text-nexus-critical">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-nexus-textSecondary">Confidence Score</p>
                  <p className="text-2xl font-bold text-nexus-textPrimary whitespace-nowrap">{`${(detail.confidence * 100).toFixed(1)}%`}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="min-w-0">
          <Card className="metric-card min-w-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-nexus-primary/15 text-nexus-primary">
                  <Brain className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-nexus-textSecondary">Detection Engine</p>
                  <p className="text-sm font-medium text-nexus-textPrimary truncate max-w-[150px]">{detail.detectionEngine}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="min-w-0">
          <Card className="metric-card min-w-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-nexus-cyan/15 text-nexus-cyan">
                  <Server className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-nexus-textSecondary">Affected Host</p>
                  <p className="text-sm font-medium text-nexus-textPrimary truncate max-w-[150px]">{detail.affectedHost}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="min-w-0">
          <Card className="metric-card min-w-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-nexus-high/15 text-nexus-high">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-nexus-textSecondary">Investigation Notes</p>
                  <p className="text-sm font-medium text-nexus-textPrimary truncate">{notes.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="min-w-0">
          <Card className="metric-card min-w-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-nexus-purple/15 text-nexus-purple">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-nexus-textSecondary">Detection Time</p>
                  <p className="text-sm font-medium text-nexus-textPrimary truncate">{formatRelativeTime(alert.timestamp)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Tab Navigation */}
      <Card className="min-w-0">
        <CardContent className="p-0 min-w-0">
          <div className="flex border-b border-nexus-border min-w-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id as 'overview' | 'details' | 'explanation' | 'timeline')}
                className={cn(
                  'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors min-w-0',
                  activeTab === tab.id
                    ? 'border-nexus-primary text-nexus-primary'
                    : 'border-transparent text-nexus-textSecondary hover:text-nexus-textPrimary hover:bg-nexus-elevated/50'
                )}
              >
                <tab.icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6 min-w-0">
            {activeTab === 'overview' && (
              <div className="space-y-6 animate-in min-w-0">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
                  {/* Threat Overview */}
                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 min-w-0">
                        <AlertTriangle className="w-5 h-5 text-nexus-critical" />
                        <span className="whitespace-nowrap">Threat Overview</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 min-w-0">
                      <div className="grid grid-cols-2 gap-4 min-w-0">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Alert ID</p>
                          <p className="font-mono text-nexus-textPrimary truncate">{alert.alertId}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Status</p>
                          <Badge variant="status" status={investigationStatus}>{investigationStatus}</Badge>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Severity</p>
                          <Badge variant="severity" severity={alert.severity}>{alert.severity}</Badge>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Attack Type</p>
                          <Badge
                            variant="classification"
                            classification={alert.attackType}
                            style={{ backgroundColor: getClassificationColor(alert.attackType) + '15', color: getClassificationColor(alert.attackType), borderColor: getClassificationColor(alert.attackType) + '30' }}
                          >
                            {getClassificationLabel(alert.attackType)}
                          </Badge>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Source IP</p>
                          <p className="font-mono text-nexus-textPrimary truncate">{detail.flowDetails.sourceIp}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Destination IP</p>
                          <p className="font-mono text-nexus-textPrimary truncate">{detail.flowDetails.destinationIp}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Protocol</p>
                          <Badge
                            variant="default"
                            style={{ backgroundColor: getProtocolColor(detail.flowDetails.protocol) + '15', color: getProtocolColor(detail.flowDetails.protocol), borderColor: getProtocolColor(detail.flowDetails.protocol) + '30' }}
                          >
                            {detail.flowDetails.protocol}
                          </Badge>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">Confidence</p>
                          <p className="font-mono text-nexus-textPrimary truncate">{`${(detail.confidence * 100).toFixed(1)}%`}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action Buttons */}
                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 min-w-0">
                        <ExternalLink className="w-5 h-5 text-nexus-primary" />
                        <span className="whitespace-nowrap">Investigation Actions</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 min-w-0">
                      <div className="flex flex-wrap gap-2 min-w-0">
                        <Button
                          variant={investigationStatus === 'New' ? 'primary' : 'outline'}
                          onClick={() => handleStatusChange('New')}
                          className="flex-1 sm:flex-none min-w-0"
                        >
                          <AlertCircle className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate">Mark as New</span>
                        </Button>
                        <Button
                          variant={investigationStatus === 'Investigating' ? 'primary' : 'outline'}
                          onClick={() => handleStatusChange('Investigating')}
                          className="flex-1 sm:flex-none min-w-0"
                        >
                          <Loader2 className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate">Investigating</span>
                        </Button>
                        <Button
                          variant={investigationStatus === 'Resolved' ? 'primary' : 'outline'}
                          onClick={() => handleStatusChange('Resolved')}
                          className="flex-1 sm:flex-none min-w-0"
                        >
                          <CheckCircle className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate">Mark Resolved</span>
                        </Button>
                        <Button
                          variant={investigationStatus === 'Dismissed' ? 'primary' : 'outline'}
                          onClick={() => handleStatusChange('Dismissed')}
                          className="flex-1 sm:flex-none min-w-0"
                        >
                          <ExternalLink className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate">Dismiss</span>
                        </Button>
                      </div>
                      <Button variant="secondary" onClick={() => setShowNoteDialog(true)} className="w-full sm:w-auto min-w-0">
                        <MessageSquare className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">Add Investigation Note</span>
                      </Button>
                      <Button variant="outline" onClick={handleExport} className="w-full sm:w-auto min-w-0">
                        <Download className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">Export Threat Details</span>
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Related Alerts */}
                {detail.relatedAlerts.length > 0 && (
                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 min-w-0">
                        <AlertTriangle className="w-5 h-5 text-nexus-high" />
                        <span className="whitespace-nowrap">Related Alerts</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="min-w-0">
                      <div className="flex flex-wrap gap-2 min-w-0">
                        {detail.relatedAlerts.map((relatedId: string) => (
                          <Button key={relatedId} variant="ghost" size="sm" onClick={() => navigate(`/threats/${relatedId.toLowerCase()}`)} className="min-w-0">
                            {relatedId}
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Investigation Notes */}
                <Card className="min-w-0">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 min-w-0">
                      <MessageSquare className="w-5 h-5 text-nexus-cyan" />
                      <span className="whitespace-nowrap">Investigation Notes</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="min-w-0">
                    {notes.length === 0 ? (
                      <p className="text-nexus-textMuted text-center py-8 truncate">No investigation notes yet</p>
                    ) : (
                      <div className="space-y-4 min-w-0">
                        {notes.map(note => (
                          <div key={note.id} className="p-4 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 min-w-0">
                            <div className="flex items-start justify-between gap-4 min-w-0">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-2 min-w-0">
                                  <span className="text-sm font-medium text-nexus-textPrimary truncate">{note.author}</span>
                                  <span className="text-xs text-nexus-textMuted truncate">{formatRelativeTime(note.timestamp)}</span>
                                </div>
                                <p className="text-sm text-nexus-textSecondary truncate">{note.content}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'details' && (
              <div className="space-y-6 animate-in min-w-0">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
                  {/* Network Flow Details */}
                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 min-w-0">
                        <Target className="w-5 h-5 text-nexus-primary" />
                        <span className="whitespace-nowrap">Network Flow Details</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 min-w-0">
                      <div className="grid grid-cols-2 gap-4 min-w-0">
                        {[
                          { label: 'Source IP', value: detail.flowDetails.sourceIp },
                          { label: 'Destination IP', value: detail.flowDetails.destinationIp },
                          { label: 'Source Port', value: detail.flowDetails.sourcePort },
                          { label: 'Destination Port', value: detail.flowDetails.destinationPort },
                          { label: 'Protocol', value: detail.flowDetails.protocol },
                          { label: 'Packet Count', value: formatNumber(detail.flowDetails.packetCount) },
                          { label: 'Byte Count', value: formatNumber(detail.flowDetails.byteCount) + ' bytes' },
                          { label: 'Flow Duration', value: `${detail.flowDetails.flowDuration} ms` },
                          { label: 'Flow Bytes/sec', value: formatNumber(detail.flowDetails.flowBytesPerSecond) + '/s' },
                          { label: 'Flow Packets/sec', value: formatNumber(detail.flowDetails.flowPacketsPerSecond) + '/s' },
                          { label: 'Packet Length Mean', value: detail.flowDetails.packetLengthMean.toFixed(1) },
                          { label: 'Packet Length Std', value: detail.flowDetails.packetLengthStd.toFixed(1) },
                        ].map((item, i) => (
                          <div key={i} className="p-3 bg-nexus-elevated/30 rounded-lg min-w-0">
                            <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider truncate">{item.label}</p>
                            <p className="text-sm font-mono text-nexus-textPrimary truncate">{String(item.value)}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Feature Importance Chart */}
                  <Card className="min-w-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 min-w-0">
                        <Brain className="w-5 h-5 text-nexus-purple" />
                        <span className="whitespace-nowrap">Feature Importance</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="min-w-0">
                      <div className="h-[300px] min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={detail.features} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1E2A40" horizontal={false} />
                            <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E2A40' }} tickLine={false} />
                            <YAxis type="category" dataKey="feature" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} width={140} />
                            <Tooltip
                              content={({ active, payload }: any) => {
                                if (active && payload && payload.length) {
                                  const item = payload[0].payload;
                                  return (
                                    <div className="bg-nexus-elevated border border-nexus-border rounded-lg p-3 shadow-nexus-elevated">
                                      <p className="text-sm font-medium text-nexus-textPrimary">{item.feature}</p>
                                      <p className="text-sm text-nexus-textSecondary">Importance: {(item.importance * 100).toFixed(1)}%</p>
                                      <p className="text-sm text-nexus-textMuted">Value: {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}</p>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Bar dataKey="importance" name="Importance" radius={[0, 4, 4, 0]}>
                              {detail.features.map((_: { feature: string; importance: number; value: string | number }, index: number) => (
                                <Cell key={`cell-${index}`} fill={CLASSIFICATION_COLORS[detail.attackType as FlowClassification]} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'explanation' && (
              <div className="space-y-6 animate-in min-w-0">
                <Card className="border-nexus-purple/30 min-w-0">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 min-w-0">
                      <Brain className="w-5 h-5 text-nexus-purple" />
                      <span className="whitespace-nowrap">AI Explanation Panel</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 min-w-0">
                    <div className="p-4 bg-nexus-purple/10 border border-nexus-purple/30 rounded-lg min-w-0">
                      <div className="flex items-start gap-3 min-w-0">
                        <AlertTriangle className="w-5 h-5 text-nexus-purple mt-0.5 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-nexus-purple truncate max-w-md">Illustrative Demo Data</p>
                          <p className="text-xs text-nexus-textMuted mt-1 truncate max-w-md">
                            The following explanation is generated for demonstration purposes only.
                            It does not represent actual SHAP values or real model interpretability output.
                            In production, this would be generated by the actual ML model's explanation framework.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm font-medium text-nexus-textPrimary mb-3 flex items-center gap-2 whitespace-nowrap">
                        <AlertTriangle className="w-4 h-4 text-nexus-high" />
                        Why This Event Was Flagged
                      </h4>
                      <div className="p-4 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 min-w-0">
                        <p className="text-sm text-nexus-textSecondary whitespace-pre-line truncate max-w-lg">
{detail.attackType === 'DDoS' && `The flow exhibits classic DDoS characteristics: extremely high packet rate (${detail.flowDetails.flowPacketsPerSecond.toFixed(0)}/s), short duration (${(detail.flowDetails.flowDuration/1000).toFixed(0)}s), and uniform packet sizes indicating automated traffic generation. The SYN flag ratio is 96%, consistent with SYN flood attacks.`}
{detail.attackType === 'BruteForce' && `Repeated authentication failures to SSH port 22 from a single source. 247 failed attempts in 5 minutes (0.82 attempts/second) with minimal packet sizes indicates automated credential stuffing or password spraying.`}
{detail.attackType === 'Infiltration' && `Unusual database access pattern from a non-admin workstation. Large data transfer (45.6MB) over 3 minutes with SELECT * queries on sensitive tables. Packet length mean (5,112 bytes) and high variance (3,421) indicate bulk data exfiltration.`}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-nexus-textPrimary mb-3 flex items-center gap-2 whitespace-nowrap">
                        <Brain className="w-4 h-4 text-nexus-purple" />
                        Contributing Features
                      </h4>
                      <div className="space-y-3">
                        {detail.features.map((feature: { feature: string; importance: number; value: string | number }, i: number) => (
                          <div key={i} className="p-4 bg-nexus-elevated/30 rounded-lg border border-nexus-border/50 min-w-0">
                            <div className="flex items-center justify-between mb-2 min-w-0">
                              <span className="text-sm font-medium text-nexus-textPrimary truncate">{feature.feature}</span>
                              <span className="text-sm font-mono text-nexus-textSecondary truncate">{(feature.importance * 100).toFixed(1)}% importance</span>
                            </div>
                            <div className="h-2 bg-nexus-border rounded-full overflow-hidden min-w-0">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${feature.importance * 100}%` }}
                                transition={{ delay: i * 0.1, duration: 0.6 }}
                                className="h-full rounded-full"
                                style={{ backgroundColor: CLASSIFICATION_COLORS[detail.attackType as FlowClassification] }}
                              />
                            </div>
                            <p className="text-xs text-nexus-textMuted mt-1 truncate">Observed value: {typeof feature.value === 'number' ? feature.value.toLocaleString() : feature.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-nexus-textPrimary mb-3 flex items-center gap-2 whitespace-nowrap">
                        <Target className="w-4 h-4 text-nexus-primary" />
                        Risk Assessment
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-nexus-critical/10 border border-nexus-critical/30 rounded-lg min-w-0">
                          <p className="text-xs font-medium text-nexus-critical uppercase tracking-wider truncate">Impact</p>
                          <p className="text-lg font-bold text-nexus-textPrimary mt-1 truncate">{detail.severity === 'Critical' ? 'SEVERE' : detail.severity === 'High' ? 'HIGH' : 'MODERATE'}</p>
                          <p className="text-xs text-nexus-textMuted mt-2 truncate max-w-xs">Potential data loss, service disruption, or system compromise</p>
                        </div>
                        <div className="p-4 bg-nexus-high/10 border border-nexus-high/30 rounded-lg min-w-0">
                          <p className="text-xs font-medium text-nexus-high uppercase tracking-wider truncate">Likelihood</p>
                          <p className="text-lg font-bold text-nexus-textPrimary mt-1 truncate">{`${(detail.confidence * 100).toFixed(0)}%`}</p>
                          <p className="text-xs text-nexus-textMuted mt-2 truncate max-w-xs">Model confidence in classification accuracy</p>
                        </div>
                        <div className="p-4 bg-nexus-primary/10 border border-nexus-primary/30 rounded-lg min-w-0">
                          <p className="text-xs font-medium text-nexus-primary uppercase tracking-wider truncate">Urgency</p>
                          <p className="text-lg font-bold text-nexus-textPrimary mt-1 truncate">IMMEDIATE</p>
                          <p className="text-xs text-nexus-textMuted mt-2 truncate max-w-xs">Requires immediate investigation and containment</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-4 animate-in">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5 text-nexus-cyan" />
                      Event Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="relative pl-4 border-l border-nexus-border/50">
                      {detail.timeline.map((event: { time: string; event: string; severity: Severity }, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="relative pb-6 last:pb-0"
                        >
                          <div className="absolute left-[-22px] top-0 w-4 h-4 rounded-full border-2 border-nexus-border flex-shrink-0"
                            style={{ backgroundColor: getSeverityColor(event.severity) }}
                          />
                          <div className="bg-nexus-elevated/30 rounded-lg p-4 border border-nexus-border/50">
                            <div className="flex items-center gap-3 mb-1">
                              <Badge variant="severity" severity={event.severity as Severity} className="text-xs">
                                {event.severity}
                              </Badge>
                              <span className="text-xs font-mono text-nexus-textMuted">{event.time}</span>
                            </div>
                            <p className="text-sm text-nexus-textSecondary">{event.event}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Note Dialog */}
      <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Investigation Note</DialogTitle>
            <DialogDescription>Record your findings and observations for this threat</DialogDescription>
          </DialogHeader>
          <Textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Enter your investigation note..."
            className="min-h-[120px]"
            rows={6}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNoteDialog(false)}>Cancel</Button>
            <Button onClick={handleAddNote} disabled={!newNote.trim()}>Add Note</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}