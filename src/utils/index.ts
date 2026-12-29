// NEXUS NIDS - Utility Functions

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { FlowClassification, Severity, Protocol, ModelType } from '../types';
import { CLASSIFICATION_COLORS, SEVERITY_COLORS, PROTOCOL_COLORS, CLASSIFICATION_LABELS } from '../constants';

// ===================== CLASSNAME UTILITY =====================

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ===================== FORMATTING UTILITIES =====================

export function formatNumber(num: number, decimals = 0): string {
  // Guard against undefined/null/NaN from API payloads so a bad field can never crash a render.
  if (num === null || num === undefined || typeof num !== 'number' || Number.isNaN(num)) {
    return '—';
  }
  if (num >= 1_000_000_000) {
    return (num / 1_000_000_000).toFixed(decimals) + 'B';
  }
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(decimals) + 'M';
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(decimals) + 'K';
  }
  return num.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + ' ' + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
  return `${(ms / 3600000).toFixed(1)}h`;
}

export function formatTimestamp(timestamp: string, options?: Intl.DateTimeFormatOptions): string {
  const date = new Date(timestamp);
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  };
  return date.toLocaleString(undefined, options || defaultOptions);
}

export function formatRelativeTime(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();

  // Handle invalid or missing timestamps
  if (!timestamp || isNaN(then)) {
    return '—';
  }

  const diff = now - then;

  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return formatTimestamp(timestamp, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatPercentage(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatConfidence(confidence: number): string {
  return `${(confidence * 100).toFixed(1)}%`;
}

// ===================== COLOR UTILITIES =====================

export function getClassificationColor(classification: FlowClassification): string {
  return CLASSIFICATION_COLORS[classification] || '#94A3B8';
}

export function getSeverityColor(severity: Severity): string {
  return SEVERITY_COLORS[severity] || '#94A3B8';
}

export function getProtocolColor(protocol: Protocol): string {
  return PROTOCOL_COLORS[protocol] || '#94A3B8';
}

export function getClassificationLabel(classification: FlowClassification): string {
  return CLASSIFICATION_LABELS[classification] || classification;
}

// ===================== SEVERITY UTILITIES =====================

export function getSeverityBadgeClass(severity: Severity): string {
  const base = 'badge ';
  switch (severity) {
    case 'Critical': return base + 'badge-critical';
    case 'High': return base + 'badge-high';
    case 'Medium': return base + 'badge-medium';
    case 'Low': return base + 'badge-low';
  }
}

export function getStatusBadgeClass(status: string): string {
  const base = 'badge ';
  switch (status) {
    case 'New': return base + 'badge-critical';
    case 'Investigating': return base + 'badge-investigating';
    case 'Resolved': return base + 'badge-resolved';
    case 'Dismissed': return base + 'badge-medium';
    case 'Active': return base + 'badge-active';
    case 'Pending': return base + 'badge-medium';
    case 'Valid': return base + 'badge-low';
    case 'Invalid': return base + 'badge-critical';
    case 'Processing': return base + 'badge-high';
    default: return base + 'badge-medium';
  }
}

export function compareSeverity(a: Severity, b: Severity): number {
  const order: Record<Severity, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
  return order[b] - order[a];
}

// ===================== VALIDATION UTILITIES =====================

export function isValidIPv4(ip: string): boolean {
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipv4Regex.test(ip)) return false;
  return ip.split('.').every(octet => parseInt(octet, 10) <= 255);
}

export function isValidPort(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isValidProtocol(protocol: string): protocol is Protocol {
  return ['TCP', 'UDP', 'ICMP', 'OTHER'].includes(protocol);
}

export function isValidClassification(classification: string): classification is FlowClassification {
  return ['Benign', 'DoS', 'DDoS', 'PortScan', 'BruteForce', 'Botnet', 'WebAttack', 'Infiltration'].includes(classification);
}

// ===================== ARRAY/Object UTILITIES =====================

export function groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
  return array.reduce((acc, item) => {
    const groupKey = String(item[key]);
    if (!acc[groupKey]) acc[groupKey] = [];
    acc[groupKey].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

export function sortBy<T>(array: T[], key: keyof T, order: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });
}

export function uniqueBy<T>(array: T[], key: keyof T): T[] {
  const seen = new Set();
  return array.filter(item => {
    const val = item[key];
    if (seen.has(val)) return false;
    seen.add(val);
    return true;
  });
}

export function paginate<T>(array: T[], page: number, pageSize: number): { data: T[]; total: number; totalPages: number } {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    data: array.slice(start, end),
    total: array.length,
    totalPages: Math.ceil(array.length / pageSize),
  };
}

export function filterAndSort<T>(
  data: T[],
  filter: { search?: string; searchFields?: (keyof T)[] },
  sort?: { key: keyof T; order: 'asc' | 'desc' }
): T[] {
  let result = [...data];

  if (filter.search && filter.searchFields) {
    const searchLower = filter.search.toLowerCase();
    result = result.filter(item =>
      filter.searchFields!.some(field =>
        String(item[field]).toLowerCase().includes(searchLower)
      )
    );
  }

  if (sort) {
    result = sortBy(result, sort.key, sort.order);
  }

  return result;
}

// ===================== DEBOUNCE/THROTTLE =====================

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// ===================== ID GENERATION =====================

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function generateAlertId(): string {
  const now = new Date();
  const year = now.getFullYear();
  const seq = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  return `NEX-${year}-${seq}`;
}

// ===================== LOCALSTORAGE =====================

export function getStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function setStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

// ===================== CSV UTILITIES =====================

export function parseCSV(csvText: string): { headers: string[]; rows: string[][] } {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map(line => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.map(r => r.replace(/^"|"$/g, ''));
  });
  return { headers, rows };
}

export function csvToObjects(csvText: string): Record<string, unknown>[] {
  const { headers, rows } = parseCSV(csvText);
  return rows.map(row => {
    const obj: Record<string, unknown> = {};
    headers.forEach((header, i) => {
      obj[header] = row[i] || '';
    });
    return obj;
  });
}

export function objectsToCSV(objects: Record<string, unknown>[], headers?: string[]): string {
  if (objects.length === 0) return '';
  const keys = headers || Object.keys(objects[0]);
  const headerRow = keys.join(',');
  const rows = objects.map(obj => keys.map(key => {
    const val = obj[key];
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }).join(','));
  return [headerRow, ...rows].join('\n');
}

// ===================== RANDOM DATA GENERATION =====================

export function randomChoice<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

export function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ===================== CHART UTILITIES =====================

export function getChartColors(count: number): string[] {
  const colors = [
    '#3B82F6', '#22D3EE', '#A78BFA', '#EF4444', '#F97316',
    '#EAB308', '#22C55E', '#EC4899', '#14B8A6', '#8B5CF6',
  ];
  return colors.slice(0, count);
}

export function generateTimeSeriesData(points: number, baseValue: number, variance = 0.3): number[] {
  return Array.from({ length: points }, () =>
    Math.floor(baseValue * (1 + (Math.random() - 0.5) * variance))
  );
}

// ===================== MODEL TYPE UTILITIES =====================

export function getModelDisplayName(type: ModelType): string {
  const names: Record<ModelType, string> = {
    RandomForest: 'Random Forest',
    XGBoost: 'XGBoost',
    MLP: 'Deep Learning MLP',
  };
  return names[type];
}

export function getModelIcon(type: ModelType): string {
  const icons: Record<ModelType, string> = {
    RandomForest: '🌳',
    XGBoost: '🚀',
    MLP: '🧠',
  };
  return icons[type];
}