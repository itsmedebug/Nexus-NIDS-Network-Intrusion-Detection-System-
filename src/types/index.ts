// NEXUS NIDS - Core Type Definitions

// ===================== COMMON TYPES =====================

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface FilterState {
  search?: string;
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TimeRange {
  label: string;
  value: string;
  hours: number;
}

export const TIME_RANGES: TimeRange[] = [
  { label: '1 Hour', value: '1h', hours: 1 },
  { label: '6 Hours', value: '6h', hours: 6 },
  { label: '24 Hours', value: '24h', hours: 24 },
  { label: '7 Days', value: '7d', hours: 168 },
];

// ===================== NETWORK TYPES =====================

export type Protocol = 'TCP' | 'UDP' | 'ICMP' | 'OTHER';
export type FlowClassification = 'Benign' | 'DoS' | 'DDoS' | 'PortScan' | 'BruteForce' | 'Botnet' | 'WebAttack' | 'Infiltration';
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type AlertStatus = 'New' | 'Investigating' | 'Resolved' | 'Dismissed';

export interface NetworkFlow extends BaseEntity {
  timestamp: string;
  sourceIp: string;
  destinationIp: string;
  sourcePort: number;
  destinationPort: number;
  protocol: Protocol;
  packetCount: number;
  byteCount: number;
  flowDuration: number;
  flowBytesPerSecond: number;
  flowPacketsPerSecond: number;
  packetLengthMean: number;
  packetLengthStd: number;
  classification: FlowClassification;
  severity: Severity;
  confidence: number;
}

export interface TrafficDataPoint {
  timestamp: string;
  incoming: number;
  outgoing: number;
  normal: number;
  suspicious: number;
}

export interface ThreatDistribution {
  category: FlowClassification;
  count: number;
  percentage: number;
}

export interface TopEntity {
  value: string;
  count: number;
  percentage: number;
}

export interface NetworkEvent extends BaseEntity {
  timestamp: string;
  type: 'connection' | 'alert' | 'anomaly' | 'scan' | 'blocked';
  sourceIp: string;
  destinationIp: string;
  description: string;
  severity: Severity;
}

// ===================== ALERT TYPES =====================

export interface SecurityAlert extends BaseEntity {
  alertId: string;
  severity: Severity;
  attackType: FlowClassification;
  sourceIp: string;
  destinationIp: string;
  sourcePort: number;
  destinationPort: number;
  protocol: Protocol;
  detectionEngine: 'AI Model' | 'Suricata' | 'Zeek' | 'Hybrid';
  timestamp: string;
  status: AlertStatus;
  confidence: number;
  flowId?: string;
  description: string;
  investigationNotes?: InvestigationNote[];
  relatedAlerts?: string[];
}

export interface InvestigationNote extends BaseEntity {
  alertId: string;
  author: string;
  content: string;
  timestamp: string;
}

export interface AlertStats {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  resolved: number;
}

// ===================== MODEL TYPES =====================

export type ModelType = 'RandomForest' | 'XGBoost' | 'MLP';

export interface ModelInfo {
  type: ModelType;
  name: string;
  version: string;
  status: 'Active' | 'Training' | 'Inactive' | 'Error';
  lastUpdated: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  trainingDuration: number;
}

export interface ModelPerformance {
  model: ModelType;
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    falsePositiveRate: number;
    trainingDuration: number;
  };
  confusionMatrix: number[][];
  perClassMetrics: Record<FlowClassification, {
    precision: number;
    recall: number;
    f1Score: number;
    support: number;
  }>;
  trainingHistory: TrainingHistoryPoint[];
}

export interface TrainingHistoryPoint {
  epoch: number;
  loss: number;
  accuracy: number;
  valLoss: number;
  valAccuracy: number;
}

export interface DetectionResult {
  id: string;
  timestamp: string;
  model: ModelType;
  flow: Partial<NetworkFlow>;
  prediction: FlowClassification;
  confidence: number;
  severity: Severity;
  features: FeatureImportance[];
  isDemo: boolean;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
  value: number;
}

// ===================== DATASET TYPES =====================

export interface Dataset extends BaseEntity {
  name: string;
  fileName: string;
  fileSize: number;
  rowCount: number;
  featureCount: number;
  uploadDate: string;
  validationStatus: 'Valid' | 'Invalid' | 'Pending' | 'Processing';
  validationErrors?: string[];
  description?: string;
}

export interface DatasetPreview {
  columns: string[];
  sampleRows: Record<string, unknown>[];
  rowCount: number;
  missingValues: Record<string, number>;
  featureSummary: Record<string, {
    type: 'numeric' | 'categorical';
    uniqueCount?: number;
    min?: number;
    max?: number;
    mean?: number;
    std?: number;
  }>;
}

// ===================== TOPOLOGY TYPES =====================

export type NodeType = 'gateway' | 'router' | 'firewall' | 'server' | 'database' | 'dns' | 'workstation' | 'suspicious';
export type NodeStatus = 'normal' | 'warning' | 'suspicious' | 'critical';

export interface NetworkNode {
  id: string;
  label: string;
  type: NodeType;
  status: NodeStatus;
  ip: string;
  hostname: string;
  trafficVolume: number;
  threatCount: number;
  lastActivity: string;
  position?: { x: number; y: number };
}

export interface NetworkEdge {
  id: string;
  source: string;
  target: string;
  protocol: Protocol;
  trafficVolume: number;
  isSuspicious: boolean;
  label?: string;
}

export interface TopologyData {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}

// ===================== REPORT TYPES =====================

export type ReportType =
  | 'NetworkActivity'
  | 'ThreatDetection'
  | 'SecurityAlerts'
  | 'ModelPerformance'
  | 'IncidentInvestigation';

export interface ReportConfig {
  type: ReportType;
  dateRange: { start: string; end: string };
  severity?: Severity[];
  attackCategory?: FlowClassification[];
}

export interface ReportData {
  summary: {
    totalFlows: number;
    totalThreats: number;
    criticalIncidents: number;
    resolvedIncidents: number;
  };
  threatDistribution: ThreatDistribution[];
  trafficSummary: TrafficDataPoint[];
  modelPerformanceSummary: ModelInfo[];
  alerts: SecurityAlert[];
  generatedAt: string;
}

// ===================== SETTINGS TYPES =====================

export interface AppSettings {
  general: {
    appName: string;
    timeZone: string;
    dateFormat: string;
    language: string;
  };
  appearance: {
    theme: 'dark' | 'light' | 'system';
    sidebarCollapsed: boolean;
    tableDensity: 'compact' | 'comfortable' | 'spacious';
  };
  monitoring: {
    autoRefresh: boolean;
    refreshInterval: number;
    demoSimulation: boolean;
  };
  alerts: {
    criticalNotifications: boolean;
    highNotifications: boolean;
    mediumNotifications: boolean;
    lowNotifications: boolean;
  };
  detection: {
    defaultModel: ModelType;
    showConfidence: boolean;
    showFeatureImportance: boolean;
  };
}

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

export interface CaptureStatus {
  isCapturing: boolean;
  activeInterface: string | null;
  packetCount: number;
  byteCount: number;
  flowCount: number;
  durationSeconds: number;
  scapyAvailable: boolean;
}

export interface NetworkInterface {
  name: string;
  description: string;
  status: 'up' | 'down';
  ip: string;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface SearchResult {
  id: string;
  type: 'alert' | 'flow' | 'host' | 'threat';
  title: string;
  subtitle: string;
  timestamp: string;
  severity?: Severity;
  route: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}