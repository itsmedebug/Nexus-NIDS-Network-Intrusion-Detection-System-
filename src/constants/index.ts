// NEXUS NIDS - Constants and Mock Data

import type {
  NetworkFlow,
  TrafficDataPoint,
  ThreatDistribution,
  TopEntity,
  NetworkEvent,
  SecurityAlert,
  AlertStats,
  ModelInfo,
  ModelPerformance,
  Dataset,
  TopologyData,
  Notification,
  SearchResult,
  TimeRange,
  FlowClassification,
  Severity,
  Protocol,
  ModelType,
  AppSettings,
} from '../types';

// ===================== TIME RANGES =====================

export const TIME_RANGES: TimeRange[] = [
  { label: '1 Hour', value: '1h', hours: 1 },
  { label: '6 Hours', value: '6h', hours: 6 },
  { label: '24 Hours', value: '24h', hours: 24 },
  { label: '7 Days', value: '7d', hours: 168 },
];

// ===================== CLASSIFICATION COLORS =====================

export const CLASSIFICATION_COLORS: Record<FlowClassification, string> = {
  Benign: '#75A88A', // Success/Healthy
  DoS: '#C99B59',   // Warning
  DDoS: '#C46A6A',  // Critical
  PortScan: '#C99B59',
  BruteForce: '#8778AA',
  Botnet: '#7392AE',
  WebAttack: '#7392AE',
  Infiltration: '#C46A6A',
};

export const CLASSIFICATION_LABELS: Record<FlowClassification, string> = {
  Benign: 'Benign',
  DoS: 'DoS',
  DDoS: 'DDoS',
  PortScan: 'Port Scan',
  BruteForce: 'Brute Force',
  Botnet: 'Botnet',
  WebAttack: 'Web Attack',
  Infiltration: 'Infiltration',
};

export const SEVERITY_COLORS: Record<Severity, string> = {
  Critical: '#C46A6A',
  High: '#C99B59',
  Medium: '#AA8228',
  Low: '#75A88A',
};

export const SEVERITY_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

export const PROTOCOL_COLORS: Record<Protocol, string> = {
  TCP: '#3B82F6',
  UDP: '#22D3EE',
  ICMP: '#A78BFA',
  OTHER: '#94A3B8',
};

// ===================== MOCK NETWORK FLOWS =====================

const generateMockFlows = (): NetworkFlow[] => {
  const classifications: FlowClassification[] = [
    'Benign', 'Benign', 'Benign', 'Benign', 'Benign',
    'DoS', 'DDoS', 'PortScan', 'BruteForce', 'Botnet', 'WebAttack', 'Infiltration'
  ];

  const protocols: Protocol[] = ['TCP', 'UDP', 'ICMP'];
  const severities: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

  const baseTime = Date.now() - 24 * 60 * 60 * 1000;

  return Array.from({ length: 150 }, (_, i) => {
    const classification = classifications[Math.floor(Math.random() * classifications.length)];
    const isBenign = classification === 'Benign';
    const severity = isBenign
      ? 'Low'
      : severities[Math.floor(Math.random() * severities.length)];

    const sourceIp = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
    const destIp = `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

    return {
      id: `flow-${String(i + 1).padStart(4, '0')}`,
      timestamp: new Date(baseTime + i * 1000 * 60 * 10).toISOString(),
      sourceIp,
      destinationIp: destIp,
      sourcePort: Math.floor(Math.random() * 65535),
      destinationPort: [22, 23, 80, 443, 3389, 8080, 3306, 5432, 21, 25][Math.floor(Math.random() * 10)],
      protocol: protocols[Math.floor(Math.random() * protocols.length)],
      packetCount: Math.floor(Math.random() * 10000) + 10,
      byteCount: Math.floor(Math.random() * 1000000) + 1000,
      flowDuration: Math.floor(Math.random() * 300000) + 100,
      flowBytesPerSecond: Math.floor(Math.random() * 100000) + 1000,
      flowPacketsPerSecond: Math.floor(Math.random() * 1000) + 10,
      packetLengthMean: Math.floor(Math.random() * 1000) + 100,
      packetLengthStd: Math.floor(Math.random() * 500) + 10,
      classification,
      severity,
      confidence: isBenign ? 0.95 + Math.random() * 0.05 : 0.6 + Math.random() * 0.4,
      createdAt: new Date(baseTime + i * 1000 * 60 * 10).toISOString(),
      updatedAt: new Date(baseTime + i * 1000 * 60 * 10).toISOString(),
    };
  });
};

export const MOCK_NETWORK_FLOWS = generateMockFlows();

// ===================== MOCK TRAFFIC DATA =====================

export const MOCK_TRAFFIC_DATA: TrafficDataPoint[] = Array.from({ length: 48 }, (_, i) => {
  const baseTime = Date.now() - 24 * 60 * 60 * 1000;
  const hourOffset = i * 30 * 60 * 1000;
  const isDay = i > 16 && i < 40;
  const baseTraffic = isDay ? 500 : 100;
  const variance = 0.3;

  return {
    timestamp: new Date(baseTime + hourOffset).toISOString(),
    incoming: Math.floor(baseTraffic * (1 + (Math.random() - 0.5) * variance) * (1 + Math.random() * 2)),
    outgoing: Math.floor(baseTraffic * (1 + (Math.random() - 0.5) * variance) * (1 + Math.random() * 1.5)),
    normal: Math.floor(baseTraffic * (1 + (Math.random() - 0.5) * variance) * 0.85),
    suspicious: Math.floor(baseTraffic * (1 + (Math.random() - 0.5) * variance) * 0.15),
  };
});

// ===================== MOCK THREAT DISTRIBUTION =====================

export const MOCK_THREAT_DISTRIBUTION: ThreatDistribution[] = [
  { category: 'Benign', count: 8420, percentage: 72.4 },
  { category: 'DoS', count: 890, percentage: 7.7 },
  { category: 'DDoS', count: 450, percentage: 3.9 },
  { category: 'PortScan', count: 620, percentage: 5.3 },
  { category: 'BruteForce', count: 380, percentage: 3.3 },
  { category: 'Botnet', count: 290, percentage: 2.5 },
  { category: 'WebAttack', count: 310, percentage: 2.7 },
  { category: 'Infiltration', count: 250, percentage: 2.2 },
];

// ===================== MOCK TOP ENTITIES =====================

export const MOCK_TOP_SOURCE_IPS: TopEntity[] = [
  { value: '192.168.1.45', count: 1240, percentage: 18.2 },
  { value: '10.0.0.23', count: 980, percentage: 14.4 },
  { value: '192.168.1.12', count: 760, percentage: 11.2 },
  { value: '172.16.0.45', count: 640, percentage: 9.4 },
  { value: '192.168.1.89', count: 520, percentage: 7.6 },
  { value: '10.0.0.12', count: 450, percentage: 6.6 },
  { value: '192.168.1.200', count: 380, percentage: 5.6 },
  { value: '172.16.0.12', count: 320, percentage: 4.7 },
  { value: '10.0.0.89', count: 280, percentage: 4.1 },
  { value: '192.168.1.55', count: 240, percentage: 3.5 },
];

export const MOCK_TOP_DEST_PORTS: TopEntity[] = [
  { value: '443 (HTTPS)', count: 2100, percentage: 30.8 },
  { value: '80 (HTTP)', count: 1800, percentage: 26.4 },
  { value: '22 (SSH)', count: 950, percentage: 13.9 },
  { value: '3389 (RDP)', count: 680, percentage: 10.0 },
  { value: '8080 (HTTP-Alt)', count: 450, percentage: 6.6 },
  { value: '3306 (MySQL)', count: 320, percentage: 4.7 },
  { value: '5432 (PostgreSQL)', count: 240, percentage: 3.5 },
  { value: '21 (FTP)', count: 180, percentage: 2.6 },
  { value: '25 (SMTP)', count: 100, percentage: 1.5 },
];

// ===================== MOCK NETWORK EVENTS =====================

export const MOCK_NETWORK_EVENTS: NetworkEvent[] = [
  {
    id: 'evt-001',
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    type: 'alert',
    sourceIp: '192.168.1.45',
    destinationIp: '10.0.0.10',
    description: 'Potential brute force attack detected on SSH port 22',
    severity: 'High',
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: 'evt-002',
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    type: 'anomaly',
    sourceIp: '10.0.0.23',
    destinationIp: '192.168.1.100',
    description: 'Unusual outbound traffic pattern to external IP',
    severity: 'Medium',
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'evt-003',
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    type: 'scan',
    sourceIp: '192.168.1.12',
    destinationIp: '10.0.0.0/24',
    description: 'Port scan detected across subnet',
    severity: 'Medium',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'evt-004',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    type: 'blocked',
    sourceIp: '192.168.1.89',
    destinationIp: '10.0.0.50',
    description: 'Connection blocked by firewall rule: suspicious payload',
    severity: 'High',
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'evt-005',
    timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    type: 'connection',
    sourceIp: '172.16.0.45',
    destinationIp: '10.0.0.20',
    description: 'New database connection established',
    severity: 'Low',
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
];

// ===================== MOCK SECURITY ALERTS =====================

export const MOCK_SECURITY_ALERTS: SecurityAlert[] = [
  {
    id: 'alert-001',
    alertId: 'NEX-2024-001247',
    severity: 'Critical',
    attackType: 'DDoS',
    sourceIp: '192.168.1.45',
    destinationIp: '10.0.0.10',
    sourcePort: 54321,
    destinationPort: 80,
    protocol: 'TCP',
    detectionEngine: 'AI Model',
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    status: 'New',
    confidence: 0.94,
    flowId: 'flow-0047',
    description: 'Distributed denial of service attack detected targeting web server. High volume of SYN floods from multiple sources.',
    investigationNotes: [],
    relatedAlerts: ['NEX-2024-001245', 'NEX-2024-001246'],
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-002',
    alertId: 'NEX-2024-001248',
    severity: 'High',
    attackType: 'BruteForce',
    sourceIp: '10.0.0.23',
    destinationIp: '192.168.1.100',
    sourcePort: 42156,
    destinationPort: 22,
    protocol: 'TCP',
    detectionEngine: 'Suricata',
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    status: 'Investigating',
    confidence: 0.89,
    flowId: 'flow-0052',
    description: 'SSH brute force attempt with 247 failed login attempts in 5 minutes.',
    investigationNotes: [
      {
        id: 'note-001',
        alertId: 'alert-002',
        author: 'analyst-john',
        content: 'Source IP belongs to internal workstation. Checking if compromised.',
        timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      },
    ],
    relatedAlerts: [],
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-003',
    alertId: 'NEX-2024-001249',
    severity: 'High',
    attackType: 'PortScan',
    sourceIp: '192.168.1.12',
    destinationIp: '10.0.0.0/24',
    sourcePort: 33421,
    destinationPort: 0,
    protocol: 'TCP',
    detectionEngine: 'Zeek',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    status: 'New',
    confidence: 0.92,
    flowId: 'flow-0038',
    description: 'SYN scan detected across 254 hosts in internal subnet. 1,247 ports probed.',
    investigationNotes: [],
    relatedAlerts: ['NEX-2024-001240'],
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-004',
    alertId: 'NEX-2024-001250',
    severity: 'Medium',
    attackType: 'Botnet',
    sourceIp: '172.16.0.45',
    destinationIp: '185.220.101.42',
    sourcePort: 51234,
    destinationPort: 8080,
    protocol: 'TCP',
    detectionEngine: 'Hybrid',
    timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    status: 'Resolved',
    confidence: 0.87,
    flowId: 'flow-0061',
    description: 'C2 beaconing detected to known Tor exit node. Host quarantined.',
    investigationNotes: [
      {
        id: 'note-002',
        alertId: 'alert-004',
        author: 'analyst-sarah',
        content: 'Host 172.16.0.45 isolated. Malware scan initiated. False positive ruled out.',
        timestamp: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
      },
      {
        id: 'note-003',
        alertId: 'alert-004',
        author: 'analyst-mike',
        content: 'Malware confirmed: TrickBot variant. Host reimaged. Alert resolved.',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
    ],
    relatedAlerts: [],
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-005',
    alertId: 'NEX-2024-001251',
    severity: 'Medium',
    attackType: 'WebAttack',
    sourceIp: '192.168.1.89',
    destinationIp: '10.0.0.50',
    sourcePort: 49876,
    destinationPort: 443,
    protocol: 'TCP',
    detectionEngine: 'AI Model',
    timestamp: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    status: 'New',
    confidence: 0.82,
    flowId: 'flow-0029',
    description: 'SQL injection attempt detected in web application login form.',
    investigationNotes: [],
    relatedAlerts: [],
    createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-006',
    alertId: 'NEX-2024-001252',
    severity: 'Low',
    attackType: 'DoS',
    sourceIp: '10.0.0.12',
    destinationIp: '192.168.1.200',
    sourcePort: 38214,
    destinationPort: 53,
    protocol: 'UDP',
    detectionEngine: 'Suricata',
    timestamp: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    status: 'Dismissed',
    confidence: 0.76,
    flowId: 'flow-0015',
    description: 'DNS amplification attempt. Low volume, likely background noise.',
    investigationNotes: [],
    relatedAlerts: [],
    createdAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-007',
    alertId: 'NEX-2024-001253',
    severity: 'Critical',
    attackType: 'Infiltration',
    sourceIp: '192.168.1.55',
    destinationIp: '10.0.0.20',
    sourcePort: 41235,
    destinationPort: 3306,
    protocol: 'TCP',
    detectionEngine: 'Hybrid',
    timestamp: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
    status: 'Investigating',
    confidence: 0.91,
    flowId: 'flow-0072',
    description: 'Database exfiltration attempt. Unusual SELECT * queries from non-admin host.',
    investigationNotes: [
      {
        id: 'note-004',
        alertId: 'alert-007',
        author: 'analyst-john',
        content: 'Host 192.168.1.55 is a developer workstation. Verifying authorized access.',
        timestamp: new Date(Date.now() - 170 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 170 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 170 * 60 * 1000).toISOString(),
      },
    ],
    relatedAlerts: [],
    createdAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-008',
    alertId: 'NEX-2024-001254',
    severity: 'High',
    attackType: 'DDoS',
    sourceIp: '10.0.0.89',
    destinationIp: '192.168.1.10',
    sourcePort: 58234,
    destinationPort: 443,
    protocol: 'TCP',
    detectionEngine: 'AI Model',
    timestamp: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
    status: 'Resolved',
    confidence: 0.93,
    flowId: 'flow-0081',
    description: 'HTTPS flood attack mitigated by WAF. 12,000 req/sec blocked.',
    investigationNotes: [
      {
        id: 'note-005',
        alertId: 'alert-008',
        author: 'analyst-sarah',
        content: 'WAF rules updated. Attack mitigated. Monitoring for recurrence.',
        timestamp: new Date(Date.now() - 230 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 230 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 230 * 60 * 1000).toISOString(),
      },
    ],
    relatedAlerts: ['NEX-2024-001247'],
    createdAt: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
  },
];

export const MOCK_ALERT_STATS: AlertStats = {
  total: MOCK_SECURITY_ALERTS.length,
  critical: MOCK_SECURITY_ALERTS.filter(a => a.severity === 'Critical').length,
  high: MOCK_SECURITY_ALERTS.filter(a => a.severity === 'High').length,
  medium: MOCK_SECURITY_ALERTS.filter(a => a.severity === 'Medium').length,
  low: MOCK_SECURITY_ALERTS.filter(a => a.severity === 'Low').length,
  resolved: MOCK_SECURITY_ALERTS.filter(a => a.status === 'Resolved').length,
};

// ===================== MOCK MODELS =====================

export const MOCK_MODELS: ModelInfo[] = [
  {
    type: 'RandomForest',
    name: 'Random Forest Classifier',
    version: 'v2.4.1',
    status: 'Active',
    lastUpdated: '2024-11-15T10:30:00Z',
    accuracy: 0.968,
    precision: 0.952,
    recall: 0.941,
    f1Score: 0.946,
    falsePositiveRate: 0.023,
    trainingDuration: 425,
  },
  {
    type: 'XGBoost',
    name: 'XGBoost Gradient Boosting',
    version: 'v1.8.3',
    status: 'Active',
    lastUpdated: '2024-11-10T14:22:00Z',
    accuracy: 0.971,
    precision: 0.958,
    recall: 0.948,
    f1Score: 0.953,
    falsePositiveRate: 0.019,
    trainingDuration: 680,
  },
  {
    type: 'MLP',
    name: 'Deep Learning MLP',
    version: 'v3.1.0',
    status: 'Training',
    lastUpdated: '2024-11-18T08:15:00Z',
    accuracy: 0.965,
    precision: 0.945,
    recall: 0.938,
    f1Score: 0.941,
    falsePositiveRate: 0.028,
    trainingDuration: 1850,
  },
];

export const MOCK_MODEL_PERFORMANCE: Record<ModelType, ModelPerformance> = {
  RandomForest: {
    model: 'RandomForest',
    metrics: {
      accuracy: 0.968,
      precision: 0.952,
      recall: 0.941,
      f1Score: 0.946,
      falsePositiveRate: 0.023,
      trainingDuration: 425,
    },
    confusionMatrix: [
      [8420, 120, 80, 90, 60, 40, 50, 30],
      [45, 800, 25, 15, 10, 5, 8, 3],
      [20, 30, 400, 12, 8, 5, 4, 2],
      [30, 25, 18, 550, 15, 10, 8, 4],
      [15, 12, 8, 10, 330, 8, 5, 2],
      [10, 8, 5, 8, 6, 260, 4, 2],
      [12, 10, 6, 8, 5, 4, 270, 3],
      [8, 6, 4, 5, 3, 2, 3, 220],
    ],
    perClassMetrics: {
      Benign: { precision: 0.982, recall: 0.968, f1Score: 0.975, support: 8890 },
      DoS: { precision: 0.912, recall: 0.899, f1Score: 0.905, support: 911 },
      DDoS: { precision: 0.889, recall: 0.889, f1Score: 0.889, support: 499 },
      PortScan: { precision: 0.932, recall: 0.887, f1Score: 0.909, support: 660 },
      BruteForce: { precision: 0.868, recall: 0.868, f1Score: 0.868, support: 395 },
      Botnet: { precision: 0.897, recall: 0.897, f1Score: 0.897, support: 303 },
      WebAttack: { precision: 0.871, recall: 0.871, f1Score: 0.871, support: 318 },
      Infiltration: { precision: 0.880, recall: 0.880, f1Score: 0.880, support: 251 },
    },
    trainingHistory: Array.from({ length: 50 }, (_, i) => ({
      epoch: i + 1,
      loss: 0.5 * Math.exp(-i * 0.08) + 0.02 + Math.random() * 0.02,
      accuracy: 0.75 + 0.22 * (1 - Math.exp(-i * 0.1)) + Math.random() * 0.01,
      valLoss: 0.55 * Math.exp(-i * 0.07) + 0.03 + Math.random() * 0.02,
      valAccuracy: 0.73 + 0.23 * (1 - Math.exp(-i * 0.09)) + Math.random() * 0.01,
    })),
  },
  XGBoost: {
    model: 'XGBoost',
    metrics: {
      accuracy: 0.971,
      precision: 0.958,
      recall: 0.948,
      f1Score: 0.953,
      falsePositiveRate: 0.019,
      trainingDuration: 680,
    },
    confusionMatrix: [
      [8520, 80, 50, 60, 40, 30, 35, 25],
      [30, 820, 15, 10, 8, 4, 5, 2],
      [15, 20, 410, 8, 5, 3, 3, 1],
      [20, 18, 12, 570, 10, 8, 5, 3],
      [10, 8, 5, 8, 345, 5, 3, 1],
      [8, 5, 3, 5, 4, 270, 3, 1],
      [8, 6, 4, 5, 4, 3, 280, 2],
      [5, 4, 2, 3, 2, 1, 2, 232],
    ],
    perClassMetrics: {
      Benign: { precision: 0.986, recall: 0.978, f1Score: 0.982, support: 8840 },
      DoS: { precision: 0.923, recall: 0.911, f1Score: 0.917, support: 894 },
      DDoS: { precision: 0.903, recall: 0.918, f1Score: 0.910, support: 467 },
      PortScan: { precision: 0.941, recall: 0.914, f1Score: 0.927, support: 636 },
      BruteForce: { precision: 0.894, recall: 0.909, f1Score: 0.901, support: 381 },
      Botnet: { precision: 0.915, recall: 0.915, f1Score: 0.915, support: 298 },
      WebAttack: { precision: 0.897, recall: 0.897, f1Score: 0.897, support: 312 },
      Infiltration: { precision: 0.898, recall: 0.910, f1Score: 0.904, support: 250 },
    },
    trainingHistory: Array.from({ length: 100 }, (_, i) => ({
      epoch: i + 1,
      loss: 0.4 * Math.exp(-i * 0.05) + 0.015 + Math.random() * 0.015,
      accuracy: 0.8 + 0.17 * (1 - Math.exp(-i * 0.06)) + Math.random() * 0.008,
      valLoss: 0.45 * Math.exp(-i * 0.045) + 0.02 + Math.random() * 0.015,
      valAccuracy: 0.78 + 0.18 * (1 - Math.exp(-i * 0.055)) + Math.random() * 0.008,
    })),
  },
  MLP: {
    model: 'MLP',
    metrics: {
      accuracy: 0.965,
      precision: 0.945,
      recall: 0.938,
      f1Score: 0.941,
      falsePositiveRate: 0.028,
      trainingDuration: 1850,
    },
    confusionMatrix: [
      [8380, 150, 90, 100, 70, 50, 60, 40],
      [55, 780, 30, 20, 12, 8, 10, 5],
      [25, 35, 390, 15, 10, 8, 6, 3],
      [35, 28, 20, 530, 18, 12, 10, 5],
      [18, 15, 10, 12, 315, 10, 8, 3],
      [12, 10, 8, 10, 8, 250, 5, 3],
      [15, 12, 8, 10, 8, 6, 260, 4],
      [10, 8, 6, 8, 5, 4, 4, 210],
    ],
    perClassMetrics: {
      Benign: { precision: 0.975, recall: 0.962, f1Score: 0.968, support: 8940 },
      DoS: { precision: 0.886, recall: 0.867, f1Score: 0.876, support: 920 },
      DDoS: { precision: 0.867, recall: 0.867, f1Score: 0.867, support: 502 },
      PortScan: { precision: 0.902, recall: 0.855, f1Score: 0.878, support: 658 },
      BruteForce: { precision: 0.842, recall: 0.842, f1Score: 0.842, support: 398 },
      Botnet: { precision: 0.862, recall: 0.862, f1Score: 0.862, support: 308 },
      WebAttack: { precision: 0.839, recall: 0.839, f1Score: 0.839, support: 323 },
      Infiltration: { precision: 0.840, recall: 0.840, f1Score: 0.840, support: 255 },
    },
    trainingHistory: Array.from({ length: 150 }, (_, i) => ({
      epoch: i + 1,
      loss: 0.6 * Math.exp(-i * 0.03) + 0.03 + Math.random() * 0.03,
      accuracy: 0.7 + 0.26 * (1 - Math.exp(-i * 0.04)) + Math.random() * 0.015,
      valLoss: 0.65 * Math.exp(-i * 0.028) + 0.04 + Math.random() * 0.03,
      valAccuracy: 0.68 + 0.27 * (1 - Math.exp(-i * 0.035)) + Math.random() * 0.015,
    })),
  },
};

// ===================== MOCK DATASETS =====================

export const MOCK_DATASETS: Dataset[] = [
  {
    id: 'ds-001',
    name: 'CICIDS2017',
    fileName: 'CICIDS2017_Full.csv',
    fileSize: 2847563241,
    rowCount: 2830743,
    featureCount: 78,
    uploadDate: '2024-11-01T10:30:00Z',
    validationStatus: 'Valid',
    description: 'Canadian Institute for Cybersecurity Intrusion Detection System 2017 dataset. Contains benign and 14 attack types.',
    createdAt: '2024-11-01T10:30:00Z',
    updatedAt: '2024-11-01T10:30:00Z',
  },
  {
    id: 'ds-002',
    name: 'CICIDS2017 - Friday',
    fileName: 'Friday-WorkingHours.pcap_ISCX.csv',
    fileSize: 524288000,
    rowCount: 170342,
    featureCount: 78,
    uploadDate: '2024-11-05T14:22:00Z',
    validationStatus: 'Valid',
    description: 'Friday working hours subset with PortScan and DDoS attacks.',
    createdAt: '2024-11-05T14:22:00Z',
    updatedAt: '2024-11-05T14:22:00Z',
  },
  {
    id: 'ds-003',
    name: 'CICIDS2017 - Wednesday',
    fileName: 'Wednesday-workingHours.pcap_ISCX.csv',
    fileSize: 398458880,
    rowCount: 161487,
    featureCount: 78,
    uploadDate: '2024-11-10T09:15:00Z',
    validationStatus: 'Valid',
    description: 'Wednesday working hours subset with BruteForce and DoS attacks.',
    createdAt: '2024-11-10T09:15:00Z',
    updatedAt: '2024-11-10T09:15:00Z',
  },
  {
    id: 'ds-004',
    name: 'Custom Network Capture',
    fileName: 'internal_traffic_oct2024.csv',
    fileSize: 1073741824,
    rowCount: 542189,
    featureCount: 78,
    uploadDate: '2024-11-15T16:45:00Z',
    validationStatus: 'Pending',
    description: 'Internal network traffic capture from October 2024.',
    createdAt: '2024-11-15T16:45:00Z',
    updatedAt: '2024-11-15T16:45:00Z',
  },
];

// ===================== MOCK TOPOLOGY =====================

export const MOCK_TOPOLOGY: TopologyData = {
  nodes: [
    {
      id: 'gateway',
      label: 'Internet Gateway',
      type: 'gateway',
      status: 'normal',
      ip: '203.0.113.1',
      hostname: 'gateway.corp.nexus',
      trafficVolume: 12500000,
      threatCount: 0,
      lastActivity: new Date().toISOString(),
      position: { x: 400, y: 50 },
    },
    {
      id: 'router',
      label: 'Core Router',
      type: 'router',
      status: 'normal',
      ip: '10.0.0.1',
      hostname: 'router-core.corp.nexus',
      trafficVolume: 11800000,
      threatCount: 0,
      lastActivity: new Date().toISOString(),
      position: { x: 400, y: 180 },
    },
    {
      id: 'firewall',
      label: 'Next-Gen Firewall',
      type: 'firewall',
      status: 'normal',
      ip: '10.0.0.2',
      hostname: 'fw-primary.corp.nexus',
      trafficVolume: 11200000,
      threatCount: 127,
      lastActivity: new Date().toISOString(),
      position: { x: 400, y: 310 },
    },
    {
      id: 'app-server',
      label: 'Application Server',
      type: 'server',
      status: 'normal',
      ip: '10.0.1.10',
      hostname: 'app-01.corp.nexus',
      trafficVolume: 3200000,
      threatCount: 3,
      lastActivity: new Date().toISOString(),
      position: { x: 150, y: 440 },
    },
    {
      id: 'db-server',
      label: 'Database Server',
      type: 'database',
      status: 'warning',
      ip: '10.0.1.20',
      hostname: 'db-01.corp.nexus',
      trafficVolume: 2800000,
      threatCount: 8,
      lastActivity: new Date().toISOString(),
      position: { x: 400, y: 440 },
    },
    {
      id: 'dns-server',
      label: 'DNS Server',
      type: 'dns',
      status: 'normal',
      ip: '10.0.1.5',
      hostname: 'dns-01.corp.nexus',
      trafficVolume: 450000,
      threatCount: 0,
      lastActivity: new Date().toISOString(),
      position: { x: 650, y: 440 },
    },
    {
      id: 'workstation-1',
      label: 'Workstation-01',
      type: 'workstation',
      status: 'normal',
      ip: '192.168.1.45',
      hostname: 'ws-01.corp.nexus',
      trafficVolume: 850000,
      threatCount: 12,
      lastActivity: new Date().toISOString(),
      position: { x: 100, y: 580 },
    },
    {
      id: 'workstation-2',
      label: 'Workstation-02',
      type: 'workstation',
      status: 'normal',
      ip: '192.168.1.12',
      hostname: 'ws-02.corp.nexus',
      trafficVolume: 620000,
      threatCount: 5,
      lastActivity: new Date().toISOString(),
      position: { x: 300, y: 580 },
    },
    {
      id: 'workstation-3',
      label: 'Workstation-03',
      type: 'workstation',
      status: 'normal',
      ip: '192.168.1.89',
      hostname: 'ws-03.corp.nexus',
      trafficVolume: 480000,
      threatCount: 3,
      lastActivity: new Date().toISOString(),
      position: { x: 500, y: 580 },
    },
    {
      id: 'workstation-4',
      label: 'Workstation-04',
      type: 'workstation',
      status: 'suspicious',
      ip: '192.168.1.55',
      hostname: 'ws-04.corp.nexus',
      trafficVolume: 1200000,
      threatCount: 24,
      lastActivity: new Date().toISOString(),
      position: { x: 700, y: 580 },
    },
    {
      id: 'suspicious-host',
      label: 'Suspicious Host',
      type: 'suspicious',
      status: 'critical',
      ip: '172.16.0.45',
      hostname: 'unknown',
      trafficVolume: 3400000,
      threatCount: 47,
      lastActivity: new Date().toISOString(),
      position: { x: 400, y: 700 },
    },
  ],
  edges: [
    { id: 'e1', source: 'gateway', target: 'router', protocol: 'TCP', trafficVolume: 12500000, isSuspicious: false },
    { id: 'e2', source: 'router', target: 'firewall', protocol: 'TCP', trafficVolume: 11800000, isSuspicious: false },
    { id: 'e3', source: 'firewall', target: 'app-server', protocol: 'TCP', trafficVolume: 3200000, isSuspicious: false },
    { id: 'e4', source: 'firewall', target: 'db-server', protocol: 'TCP', trafficVolume: 2800000, isSuspicious: true },
    { id: 'e5', source: 'firewall', target: 'dns-server', protocol: 'UDP', trafficVolume: 450000, isSuspicious: false },
    { id: 'e6', source: 'app-server', target: 'db-server', protocol: 'TCP', trafficVolume: 1800000, isSuspicious: false },
    { id: 'e7', source: 'router', target: 'workstation-1', protocol: 'TCP', trafficVolume: 850000, isSuspicious: true },
    { id: 'e8', source: 'router', target: 'workstation-2', protocol: 'TCP', trafficVolume: 620000, isSuspicious: true },
    { id: 'e9', source: 'router', target: 'workstation-3', protocol: 'TCP', trafficVolume: 480000, isSuspicious: false },
    { id: 'e10', source: 'router', target: 'workstation-4', protocol: 'TCP', trafficVolume: 1200000, isSuspicious: true },
    { id: 'e11', source: 'firewall', target: 'suspicious-host', protocol: 'TCP', trafficVolume: 3400000, isSuspicious: true },
  ],
};

// ===================== MOCK NOTIFICATIONS =====================

export const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-001',
    type: 'warning',
    title: 'High Severity Alert',
    message: 'DDoS attack detected on web server (10.0.0.10)',
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    read: false,
    action: { label: 'View', onClick: () => {} },
  },
  {
    id: 'notif-002',
    type: 'error',
    title: 'Critical Alert',
    message: 'Database exfiltration attempt from 192.168.1.55',
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    read: false,
    action: { label: 'Investigate', onClick: () => {} },
  },
  {
    id: 'notif-003',
    type: 'info',
    title: 'Model Updated',
    message: 'Random Forest model updated to v2.4.1',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    read: true,
  },
  {
    id: 'notif-004',
    type: 'success',
    title: 'Dataset Validated',
    message: 'CICIDS2017 dataset validation completed successfully',
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    read: true,
  },
  {
    id: 'notif-005',
    type: 'warning',
    title: 'High CPU Usage',
    message: 'Detection engine CPU usage at 87%',
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    read: true,
  },
];

// ===================== MOCK SEARCH RESULTS =====================

export const MOCK_SEARCH_RESULTS: SearchResult[] = [
  { id: 'alert-001', type: 'alert', title: 'NEX-2024-001247', subtitle: 'DDoS Attack - Critical', timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(), severity: 'Critical', route: '/alerts/alert-001' },
  { id: 'alert-002', type: 'alert', title: 'NEX-2024-001248', subtitle: 'SSH Brute Force - High', timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(), severity: 'High', route: '/alerts/alert-002' },
  { id: 'flow-0047', type: 'flow', title: 'Flow #0047', subtitle: '192.168.1.45 → 10.0.0.10 (TCP/80)', timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(), severity: 'Critical', route: '/monitoring/flow-0047' },
  { id: 'host-ws04', type: 'host', title: 'ws-04.corp.nexus', subtitle: '192.168.1.55 - Suspicious', timestamp: new Date().toISOString(), severity: 'High', route: '/topology/ws-04' },
  { id: 'host-suspicious', type: 'host', title: 'unknown (172.16.0.45)', subtitle: 'Suspicious Host - Critical', timestamp: new Date().toISOString(), severity: 'Critical', route: '/topology/suspicious-host' },
  { id: 'threat-ddos', type: 'threat', title: 'DDoS Campaign', subtitle: 'Multiple sources targeting web tier', timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), severity: 'Critical', route: '/threats/ddos-campaign' },
];

// ===================== SAMPLE FLOW FOR AI DETECTION =====================

export const SAMPLE_FLOW_INPUT = {
  sourceIp: '192.168.1.45',
  destinationIp: '10.0.0.10',
  sourcePort: 54321,
  destinationPort: 80,
  protocol: 'TCP' as Protocol,
  flowDuration: 125000,
  totalPackets: 1247,
  totalBytes: 892451,
  packetLengthMean: 715.2,
  packetLengthStd: 234.8,
  flowBytesPerSecond: 7139608,
  flowPacketsPerSecond: 9976,
};

// ===================== CHART COLORS =====================
// Premium Graphite + Slate Blue palette - aligned with CSS design tokens
// Dark theme values (default), light theme handled via CSS variables

export const CHART_COLORS = {
  // Primary accent - Slate Blue
  primary: '#7392AE',       // --color-primary (dark)
  primaryLight: '#486C8A',  // --color-primary (light)

  // Semantic status colors - aligned with CLASSIFICATION_COLORS & SEVERITY_COLORS
  critical: '#C46A6A',      // --color-critical (dark)
  criticalLight: '#823734', // --color-critical (light)
  warning: '#C99B59',       // --color-warning (dark)
  warningLight: '#8C5F1E',  // --color-warning (light)
  ok: '#75A88A',            // --color-ok (dark)
  okLight: '#416E4B',       // --color-ok (light)
  info: '#7392AE',          // --color-info (dark)
  infoLight: '#486C8A',     // --color-info (light)

  // Classification-specific colors (match CLASSIFICATION_COLORS)
  benign: '#75A88A',
  dos: '#C99B59',
  ddos: '#C46A6A',
  portscan: '#C99B59',
  bruteforce: '#8778AA',
  botnet: '#7392AE',
  webattack: '#7392AE',
  infiltration: '#C46A6A',

  // Legacy aliases (for backward compatibility)
  cyan: '#7392AE',
  purple: '#8778AA',
  high: '#C99B59',
  medium: '#AA8228',
  low: '#75A88A',

  // UI colors (dark theme defaults)
  grid: '#303A45',           // --surface-border
  textPrimary: '#E8EDF2',    // --text-primary
  textSecondary: '#9BA7B4',  // --text-secondary
  textMuted: '#737E8A',      // --text-muted
  surface: '#11151A',        // --surface-base
  surfaceElevated: '#1C232B', // --surface-elevated
};

// ===================== DEMO MODE INDICATOR =====================

export const DEMO_MODE = true;
export const DEMO_MODE_LABEL = 'DEMO MODE - Simulated Data';

// ===================== DEFAULT SETTINGS =====================

export const DEFAULT_SETTINGS: AppSettings = {
  general: {
    appName: 'NEXUS NIDS',
    timeZone: 'UTC',
    dateFormat: 'YYYY-MM-DD HH:mm:ss',
    language: 'en',
  },
  appearance: {
    theme: 'dark',
    sidebarCollapsed: false,
    tableDensity: 'comfortable',
  },
  monitoring: {
    autoRefresh: true,
    refreshInterval: 5000,
    demoSimulation: true,
  },
  alerts: {
    criticalNotifications: true,
    highNotifications: true,
    mediumNotifications: true,
    lowNotifications: false,
  },
  detection: {
    defaultModel: 'RandomForest',
    showConfidence: true,
    showFeatureImportance: true,
  },
};

// ===================== APP INFO =====================

export const APP_INFO = {
  name: 'NEXUS NIDS',
  fullName: 'AI-Powered Network Intrusion Detection & Threat Analysis System',
  version: '1.0.0',
  description: 'Enterprise-grade cybersecurity platform for real-time network threat detection and analysis using machine learning.',
  techStack: [
    'React 18 + TypeScript',
    'Vite',
    'Tailwind CSS',
    'shadcn/ui (Radix UI)',
    'Recharts',
    'Framer Motion',
    'React Flow',
    'TanStack Table',
    'React Hook Form + Zod',
  ],
};