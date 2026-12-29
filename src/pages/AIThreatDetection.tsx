// NEXUS NIDS - AI Threat Detection Page

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Play,
  RefreshCw,
  Download,
  Trash2,
  AlertTriangle,
  X,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { DataTable, createColumnHelper } from '../components/ui/Table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatNumber, formatRelativeTime, getClassificationColor, getClassificationLabel } from '../utils';
import type { DetectionResult, FlowClassification, Severity } from '../types';
import {
  MOCK_MODELS,
  SAMPLE_FLOW_INPUT,
  DEMO_MODE_LABEL,
} from '../constants';
import { useToastHelpers } from '../hooks/useToast';

// Validation schema
const detectionSchema = z.object({
  sourceIp: z.string().min(7, 'Invalid IP address').regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IPv4 format'),
  destinationIp: z.string().min(7, 'Invalid IP address').regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IPv4 format'),
  sourcePort: z.coerce.number().min(1).max(65535),
  destinationPort: z.coerce.number().min(1).max(65535),
  protocol: z.enum(['TCP', 'UDP', 'ICMP', 'OTHER']),
  flowDuration: z.coerce.number().min(1),
  totalPackets: z.coerce.number().min(1),
  totalBytes: z.coerce.number().min(1),
  packetLengthMean: z.coerce.number().min(0),
  packetLengthStd: z.coerce.number().min(0),
  flowBytesPerSecond: z.coerce.number().min(1),
  flowPacketsPerSecond: z.coerce.number().min(1),
});

type DetectionFormData = z.infer<typeof detectionSchema>;

const columnHelper = createColumnHelper<DetectionResult>();

export function AIThreatDetection() {
  const { success, error, info, warning } = useToastHelpers();
  const [selectedModel, setSelectedModel] = React.useState<string>('RandomForest');
  const [detectionHistory, setDetectionHistory] = React.useState<DetectionResult[]>([]);
  const [showResult, setShowResult] = React.useState<DetectionResult | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const modelInfo = MOCK_MODELS.find(m => m.type === selectedModel)!;

  // React Hook Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DetectionFormData>({
    resolver: zodResolver(detectionSchema) as any,
    defaultValues: {
      sourceIp: '',
      destinationIp: '',
      sourcePort: 0,
      destinationPort: 0,
      protocol: 'TCP',
      flowDuration: 0,
      totalPackets: 0,
      totalBytes: 0,
      packetLengthMean: 0,
      packetLengthStd: 0,
      flowBytesPerSecond: 0,
      flowPacketsPerSecond: 0,
    },
  });

  // Mock prediction logic
  const runDetection = (data: DetectionFormData): DetectionResult => {
    // Simple heuristic based on input values
    let prediction: FlowClassification = 'Benign';
    let confidence = 0.95;
    let severity: Severity = 'Low';

    const packetRate = data.totalPackets / (data.flowDuration / 1000);
    const port = data.destinationPort;

    if (packetRate > 10000 && data.totalPackets > 5000) {
      prediction = 'DDoS';
      confidence = 0.92;
      severity = 'Critical';
    } else if (packetRate > 5000 && data.flowDuration < 10000) {
      prediction = 'DoS';
      confidence = 0.89;
      severity = 'High';
    } else if (port === 22 && data.totalPackets > 100 && data.flowDuration > 60000) {
      prediction = 'BruteForce';
      confidence = 0.87;
      severity = 'High';
    } else if (data.totalPackets < 50 && data.flowDuration < 5000 && port !== 80 && port !== 443) {
      prediction = 'PortScan';
      confidence = 0.85;
      severity = 'Medium';
    } else if (data.packetLengthStd > 500 && data.flowBytesPerSecond > 1000000) {
      prediction = 'Infiltration';
      confidence = 0.83;
      severity = 'Critical';
    } else if (data.destinationPort === 80 || data.destinationPort === 443) {
      if (data.packetLengthMean > 1000) {
        prediction = 'WebAttack';
        confidence = 0.81;
        severity = 'High';
      }
    }

    // Feature importance (mock)
    const features = [
      { feature: 'Flow Duration', importance: 0.23, value: data.flowDuration },
      { feature: 'Total Packets', importance: 0.19, value: data.totalPackets },
      { feature: 'Flow Bytes/s', importance: 0.17, value: data.flowBytesPerSecond },
      { feature: 'Packet Length Std', importance: 0.14, value: data.packetLengthStd },
      { feature: 'Destination Port', importance: 0.11, value: data.destinationPort },
      { feature: 'Flow Packets/s', importance: 0.09, value: data.flowPacketsPerSecond },
      { feature: 'Packet Length Mean', importance: 0.07, value: data.packetLengthMean },
    ].sort((a, b) => b.importance - a.importance);

    return {
      id: `det-${Date.now()}`,
      timestamp: new Date().toISOString(),
      model: selectedModel as any,
      flow: data,
      prediction,
      confidence,
      severity,
      features,
      isDemo: true,
    };
  };

  const onSubmit = async (data: DetectionFormData): Promise<void> => {
    setIsProcessing(true);
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const result = runDetection(data);
    setDetectionHistory(prev => [result, ...prev].slice(0, 50));
    setShowResult(result);
    setIsProcessing(false);

    if (result.prediction !== 'Benign') {
      warning('Threat Detected', `${result.prediction} detected with ${(result.confidence * 100).toFixed(1)}% confidence`);
    } else {
      success('Analysis Complete', 'No threats detected in this flow');
    }
  };

  const loadSample = () => {
    reset(SAMPLE_FLOW_INPUT);
    info('Sample Loaded', 'Sample flow data populated');
  };

  const clearHistory = () => {
    if (confirm('Clear all detection history?')) {
      setDetectionHistory([]);
      success('History Cleared', 'Detection history has been cleared');
    }
  };

  const exportResults = () => {
    if (detectionHistory.length === 0) {
      error('No Data', 'No detection results to export');
      return;
    }
    success('Export Started', 'Detection results export initiated');
  };

  // Table columns for history
  const historyColumns = [
    columnHelper.accessor('timestamp', {
      id: 'timestamp',
      header: 'Time',
      cell: (info) => formatRelativeTime(info.getValue()),
    }),
    columnHelper.accessor('model', {
      id: 'model',
      header: 'Model',
      cell: (info) => (
        <Badge variant="default" className="bg-nexus-primary/15 text-nexus-primary border-nexus-primary/30">
          {info.getValue()}
        </Badge>
      ),
    }),
    columnHelper.accessor('prediction', {
      id: 'prediction',
      header: 'Prediction',
      cell: ({ getValue }) => {
        const prediction = getValue();
        return (
          <Badge
            variant="classification"
            classification={prediction}
            style={{ backgroundColor: getClassificationColor(prediction) + '15', color: getClassificationColor(prediction), borderColor: getClassificationColor(prediction) + '30' }}
          >
            {getClassificationLabel(prediction)}
          </Badge>
        );
      },
    }),
    columnHelper.accessor('confidence', {
      id: 'confidence',
      header: 'Confidence',
      cell: (info) => `${(info.getValue() * 100).toFixed(1)}%`,
    }),
    columnHelper.accessor('severity', {
      id: 'severity',
      header: 'Severity',
      cell: ({ getValue }) => <Badge variant="severity" severity={getValue()}>{getValue()}</Badge>,
    }),
    columnHelper.display('actions', ({ row }) => (
      <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setShowResult(row); }}>
        Details
      </Button>
    ), {
      id: 'actions',
      header: 'Actions',
    }),
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Threat Detection</h1>
          <p className="page-subtitle mt-1">Analyze network flows using machine learning detection models</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="demo-badge">{DEMO_MODE_LABEL} - Simulated Predictions</span>
        </div>
      </div>

      {/* Model Selection & Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Model Selection */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="lg:col-span-1">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-nexus-purple" />
                Detection Model
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                options={MOCK_MODELS.map(m => ({ value: m.type, label: m.name }))}
                value={selectedModel}
                onValueChange={setSelectedModel}
                placeholder="Select Model"
              />
              <div className="space-y-3 p-4 bg-nexus-elevated/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">Status</span>
                  <Badge variant="status" status={modelInfo.status}>{modelInfo.status}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">Version</span>
                  <span className="text-sm font-mono text-nexus-textPrimary">{modelInfo.version}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">Accuracy</span>
                  <span className="text-sm font-mono text-nexus-textPrimary">{(modelInfo.accuracy * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">F1 Score</span>
                  <span className="text-sm font-mono text-nexus-textPrimary">{(modelInfo.f1Score * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">False Positive Rate</span>
                  <span className="text-sm font-mono text-nexus-textPrimary">{(modelInfo.falsePositiveRate * 100).toFixed(2)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">Last Updated</span>
                  <span className="text-sm text-nexus-textMuted">{new Date(modelInfo.lastUpdated).toLocaleDateString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Comparison */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-nexus-cyan" />
                Quick Comparison
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {MOCK_MODELS.map(model => (
                <div key={model.type} className={cn(
                  'p-3 rounded-lg border transition-colors cursor-pointer',
                  selectedModel === model.type
                    ? 'border-nexus-primary bg-nexus-primary/5'
                    : 'border-nexus-border hover:border-nexus-border-hover'
                )} onClick={() => setSelectedModel(model.type as string)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={cn('w-2 h-2 rounded-full', model.status === 'Active' ? 'bg-nexus-low' : model.status === 'Training' ? 'bg-nexus-primary' : 'bg-nexus-textMuted')} />
                      <span className="text-sm font-medium text-nexus-textPrimary">{model.name}</span>
                    </div>
                    <Badge variant="status" status={model.status} className="text-xs">{model.status}</Badge>
                  </div>
                  <div className="mt-2 flex gap-4 text-xs text-nexus-textMuted">
                    <span>Acc: {(model.accuracy * 100).toFixed(1)}%</span>
                    <span>F1: {(model.f1Score * 100).toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        {/* Manual Flow Analysis Form */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 min-w-0">
          <Card className="min-w-0">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Play className="w-5 h-5 text-nexus-primary" />
                Manual Flow Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="min-w-0"><Input label="Source IP" placeholder="192.168.1.100" error={errors.sourceIp?.message} {...register('sourceIp')} /></div>
                  <div className="min-w-0"><Input label="Destination IP" placeholder="10.0.0.50" error={errors.destinationIp?.message} {...register('destinationIp')} /></div>
                  <div className="min-w-0"><Input label="Source Port" type="number" placeholder="54321" error={errors.sourcePort?.message} {...register('sourcePort')} /></div>
                  <div className="min-w-0"><Input label="Destination Port" type="number" placeholder="80" error={errors.destinationPort?.message} {...register('destinationPort')} /></div>
                  <div className="min-w-0"><Select
                    label="Protocol"
                    options={[
                      { value: 'TCP', label: 'TCP' },
                      { value: 'UDP', label: 'UDP' },
                      { value: 'ICMP', label: 'ICMP' },
                      { value: 'OTHER', label: 'Other' },
                    ]}
                    error={errors.protocol?.message}
                    {...register('protocol')}
                  /></div>
                  <div className="min-w-0"><Input label="Flow Duration (ms)" type="number" placeholder="125000" error={errors.flowDuration?.message} {...register('flowDuration')} /></div>
                  <div className="min-w-0"><Input label="Total Packets" type="number" placeholder="1247" error={errors.totalPackets?.message} {...register('totalPackets')} /></div>
                  <div className="min-w-0"><Input label="Total Bytes" type="number" placeholder="892451" error={errors.totalBytes?.message} {...register('totalBytes')} /></div>
                  <div className="min-w-0"><Input label="Packet Length Mean" type="number" step="0.1" placeholder="715.2" error={errors.packetLengthMean?.message} {...register('packetLengthMean')} /></div>
                  <div className="min-w-0"><Input label="Packet Length Std Dev" type="number" step="0.1" placeholder="234.8" error={errors.packetLengthStd?.message} {...register('packetLengthStd')} /></div>
                  <div className="min-w-0"><Input label="Flow Bytes/sec" type="number" placeholder="7139608" error={errors.flowBytesPerSecond?.message} {...register('flowBytesPerSecond')} /></div>
                  <div className="min-w-0"><Input label="Flow Packets/sec" type="number" placeholder="9976" error={errors.flowPacketsPerSecond?.message} {...register('flowPacketsPerSecond')} /></div>
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-nexus-border">
                  <Button type="submit" disabled={isProcessing || isSubmitting} className="flex-1 sm:flex-none">
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        Run Detection
                      </>
                    )}
                  </Button>
                  <Button type="button" variant="secondary" onClick={loadSample}>
                    <RefreshCw className="w-4 h-4" />
                    Load Sample
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => reset()}>
                    <X className="w-4 h-4" />
                    Reset Form
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Detection Result */}
      {showResult && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setShowResult(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-nexus-card border border-nexus-border rounded-xl shadow-nexus-elevated max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b border-nexus-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn('p-3 rounded-lg', showResult.prediction === 'Benign' ? 'bg-nexus-primary/15 text-nexus-primary' : 'bg-nexus-critical/15 text-nexus-critical')}>
                  <Brain className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-nexus-textPrimary">Detection Result</h3>
                  <p className="text-sm text-nexus-textMuted">Model: {showResult.model} • {formatRelativeTime(showResult.timestamp)}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowResult(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-6 space-y-6">
              {/* Main Result */}
              <div className={cn('p-6 rounded-lg text-center', showResult.prediction === 'Benign' ? 'bg-nexus-low/10 border border-nexus-low/30' : 'bg-nexus-critical/10 border border-nexus-critical/30')}>
                <div className="flex items-center justify-center gap-3 mb-4">
                  <Badge
                    variant="classification"
                    classification={showResult.prediction}
                    className="text-lg px-4 py-2"
                    style={{ backgroundColor: getClassificationColor(showResult.prediction) + '15', color: getClassificationColor(showResult.prediction), borderColor: getClassificationColor(showResult.prediction) + '30' }}
                  >
                    {getClassificationLabel(showResult.prediction)}
                  </Badge>
                  <Badge variant="severity" severity={showResult.severity} className="text-lg px-4 py-2">
                    {showResult.severity}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <p className="text-3xl font-bold text-nexus-textPrimary">{(showResult.confidence * 100).toFixed(1)}%</p>
                    <p className="text-sm text-nexus-textMuted">Confidence</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-nexus-textPrimary">{showResult.model}</p>
                    <p className="text-sm text-nexus-textMuted">Model Used</p>
                  </div>
                </div>
              </div>

              {/* Flow Details */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Source IP', value: (showResult.flow as any).sourceIp },
                  { label: 'Destination IP', value: (showResult.flow as any).destinationIp },
                  { label: 'Source Port', value: (showResult.flow as any).sourcePort },
                  { label: 'Destination Port', value: (showResult.flow as any).destinationPort },
                  { label: 'Protocol', value: (showResult.flow as any).protocol },
                  { label: 'Flow Duration', value: `${(showResult.flow as any).flowDuration} ms` },
                  { label: 'Total Packets', value: formatNumber((showResult.flow as any).totalPackets) },
                  { label: 'Total Bytes', value: formatNumber((showResult.flow as any).totalBytes) },
                ].map((item, i) => (
                  <div key={i} className="p-3 bg-nexus-elevated/30 rounded-lg">
                    <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">{item.label}</p>
                    <p className="text-sm font-mono text-nexus-textPrimary">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Feature Importance */}
              <div>
                <h4 className="text-sm font-medium text-nexus-textPrimary mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-nexus-high" />
                  Feature Importance (SHAP-style)
                </h4>
                <p className="text-xs text-nexus-textMuted mb-3">Illustrative demo data - not actual SHAP values</p>
                <div className="space-y-2">
                  {showResult.features.map((feature, i) => (
                    <div key={i} className="p-3 bg-nexus-elevated/30 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-nexus-textPrimary">{feature.feature}</span>
                        <span className="text-sm font-mono text-nexus-textSecondary">{(feature.importance * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2 bg-nexus-border rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${feature.importance * 100}%` }}
                          transition={{ delay: i * 0.05, duration: 0.5 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: getClassificationColor(showResult.prediction) }}
                        />
                      </div>
                      <p className="text-xs text-nexus-textMuted mt-1">Value: {typeof feature.value === 'number' ? feature.value.toLocaleString() : feature.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disclaimer */}
              <div className="p-4 bg-nexus-purple/10 border border-nexus-purple/30 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-nexus-purple mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-nexus-purple">Demo Mode - Simulated Prediction</p>
                    <p className="text-xs text-nexus-textMuted mt-1">
                      This result is generated by a deterministic mock algorithm for demonstration purposes.
                      It does not represent actual machine learning inference. Connect a real model backend for production use.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Prediction History */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between py-4">
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-nexus-purple" />
              Detection History
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportResults} disabled={detectionHistory.length === 0}>
                <Download className="w-4 h-4" />
                Export
              </Button>
              <Button variant="ghost" size="sm" onClick={clearHistory} disabled={detectionHistory.length === 0}>
                <Trash2 className="w-4 h-4" />
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {detectionHistory.length === 0 ? (
              <div className="p-12 text-center">
                <Brain className="w-12 h-12 text-nexus-textMuted mx-auto mb-4" />
                <p className="text-nexus-textSecondary">No detection history yet</p>
                <p className="text-sm text-nexus-textMuted mt-1">Run a detection to see results here</p>
              </div>
            ) : (
              <DataTable
                columns={historyColumns}
                data={detectionHistory}
                searchable={false}
                pagination={true}
                pageSize={10}
                selectable={false}
                onRowClick={(row) => setShowResult(row)}
                emptyMessage="No detection history"
              />
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}