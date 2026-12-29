// NEXUS NIDS - Model Performance Page

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  BarChart3,
  Download,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Target,
} from 'lucide-react';
import { cn } from '../utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
import { Progress } from '../components/ui/Progress';
import { formatNumber, formatPercentage, getSeverityColor } from '../utils';
import type { ModelType, ModelPerformance, FlowClassification } from '../types';
import {
  MOCK_MODELS,
  MOCK_MODEL_PERFORMANCE,
  CHART_COLORS,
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
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';

const CLASS_NAMES = ['Benign', 'DoS', 'DDoS', 'PortScan', 'BruteForce', 'Botnet', 'WebAttack', 'Infiltration'];

export function ModelPerformance() {
  const { success, info } = useToastHelpers();
  const [selectedModel, setSelectedModel] = React.useState<string>('RandomForest');
  const [compareModels, setCompareModels] = React.useState<string[]>(['RandomForest', 'XGBoost']);
  const [activeTab, setActiveTab] = React.useState<string>('overview');

  const modelPerf = MOCK_MODEL_PERFORMANCE[selectedModel as ModelType];
  const modelInfo = MOCK_MODELS.find(m => m.type === selectedModel)!;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Brain },
    { id: 'confusion', label: 'Confusion Matrix', icon: BarChart3 },
    { id: 'per-class', label: 'Per-Class Metrics', icon: ExternalLink },
    { id: 'training', label: 'Training History', icon: TrendingUp },
  ];

  const handleExport = () => {
    success('Export Started', 'Model metrics export initiated');
  };

  // Model comparison data
  const comparisonData = MOCK_MODELS.map(model => ({
    model: model.name,
    type: model.type,
    accuracy: model.accuracy * 100,
    precision: model.precision * 100,
    recall: model.recall * 100,
    f1Score: model.f1Score * 100,
    falsePositiveRate: model.falsePositiveRate * 100,
  }));

  // Per-class metrics chart data
  const perClassData = CLASS_NAMES.map(cls => {
    const metrics = modelPerf.perClassMetrics[cls as keyof typeof modelPerf.perClassMetrics];
    return {
      class: cls,
      precision: metrics.precision * 100,
      recall: metrics.recall * 100,
      f1Score: metrics.f1Score * 100,
      support: metrics.support,
    };
  });

  // Training history chart data
  const trainingData = modelPerf.trainingHistory.map((point, i) => ({
    epoch: i + 1,
    loss: point.loss,
    accuracy: point.accuracy * 100,
    valLoss: point.valLoss,
    valAccuracy: point.valAccuracy * 100,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-nexus-elevated border border-nexus-border rounded-lg p-3 shadow-nexus-elevated">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-nexus-textSecondary">{entry.name}:</span>
              <span className="font-mono text-nexus-textPrimary">{entry.value.toFixed(2)}</span>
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
          <h1 className="page-title">Model Performance</h1>
          <p className="page-subtitle mt-1">ML model evaluation and comparison dashboard</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="demo-badge">{DEMO_MODE_LABEL} - Illustrative Metrics</span>
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Export Metrics
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { info('Refreshed', 'Model data refreshed'); }}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Model Selector & Key Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-w-0">
        {/* Model Selector */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="lg:col-span-1 min-w-0">
          <Card className="min-w-0">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-nexus-purple" />
                Select Model
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                options={MOCK_MODELS.map(m => ({ value: m.type, label: m.name }))}
                value={selectedModel}
                onValueChange={setSelectedModel}
                placeholder="Select Model"
                className="w-full"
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
                  <span className="text-sm text-nexus-textSecondary">Last Updated</span>
                  <span className="text-sm text-nexus-textMuted">{new Date(modelInfo.lastUpdated).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-nexus-textSecondary">Training Duration</span>
                  <span className="text-sm font-mono text-nexus-textPrimary">{Math.round(modelInfo.trainingDuration / 60)} min</span>
                </div>
              </div>

              {/* Compare Models */}
              <div className="pt-4 border-t border-nexus-border">
                <h4 className="text-sm font-medium text-nexus-textPrimary mb-3">Compare Models</h4>
                <div className="space-y-2">
                  {MOCK_MODELS.map(model => (
                    <label key={model.type} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={compareModels.includes(model.type)}
                        onChange={(e) => setCompareModels(prev =>
                          e.target.checked ? [...prev, model.type] : prev.filter(t => t !== model.type)
                        )}
                        className="w-4 h-4 rounded border-nexus-border text-nexus-primary focus:ring-nexus-primary"
                      />
                      <span className="text-sm text-nexus-textSecondary">{model.name}</span>
                      <Badge variant="status" status={model.status} className="text-xs ml-auto">{model.status}</Badge>
                    </label>
                  ))}
                </div>
                <Button
                  variant="outline"
                  className="w-full mt-2"
                  onClick={() => setActiveTab('overview')}
                  disabled={compareModels.length < 2}
                >
                  View Comparison
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Key Metric Cards */}
        {[
          { title: 'Accuracy', value: modelInfo.accuracy, icon: CheckCircle, color: 'nexus-low', trend: 0.8 },
          { title: 'Precision', value: modelInfo.precision, icon: Target, color: 'nexus-primary', trend: 0.5 },
          { title: 'Recall', value: modelInfo.recall, icon: AlertCircle, color: 'nexus-cyan', trend: -0.2 },
          { title: 'F1 Score', value: modelInfo.f1Score, icon: TrendingUp, color: 'nexus-purple', trend: 0.3 },
        ].map((metric, index) => (
          <motion.div key={metric.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + index * 0.05 }} className="min-w-0">
            <Card className="metric-card min-w-0">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-nexus-textSecondary whitespace-normal leading-tight">{metric.title}</p>
                    <p className="mt-2 text-2xl font-bold text-nexus-textPrimary tabular-nums whitespace-normal">{formatPercentage(metric.value * 100)}</p>
                    {metric.trend !== 0 && (
                      <div className="flex items-center gap-1 mt-1">
                        {metric.trend > 0 ? <TrendingUp className="w-4 h-4 text-nexus-low" /> : <TrendingDown className="w-4 h-4 text-nexus-critical" />}
                        <span className="text-xs font-medium" style={{ color: metric.trend > 0 ? 'var(--nexus-low)' : 'var(--nexus-critical)' }}>
                          {Math.abs(metric.trend).toFixed(1)}% vs baseline
                        </span>
                      </div>
                    )}
                  </div>
                  <div className={cn('p-3 rounded-lg', `bg-${metric.color}/15`, `text-${metric.color}`)}>
                    <metric.icon className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <Card>
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 p-1 bg-nexus-elevated/30">
              {tabs.map(tab => (
                <TabsTrigger key={tab.id} value={tab.id} className="flex items-center justify-center gap-2 px-4 py-3">
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="p-6">
              {compareModels.length >= 2 ? (
                <div className="space-y-6">
                  <h4 className="text-lg font-semibold text-nexus-textPrimary">Model Comparison</h4>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonData.filter(m => compareModels.includes(m.type))} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
                        <XAxis type="number" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} />
                        <YAxis type="category" dataKey="model" tick={{ fill: CHART_COLORS.textSecondary, fontSize: 12 }} axisLine={false} tickLine={false} width={140} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {[
                          { key: 'accuracy', name: 'Accuracy', color: CHART_COLORS.ok },
                          { key: 'precision', name: 'Precision', color: CHART_COLORS.primary },
                          { key: 'recall', name: 'Recall', color: CHART_COLORS.cyan },
                          { key: 'f1Score', name: 'F1 Score', color: CHART_COLORS.purple },
                          { key: 'falsePositiveRate', name: 'FPR', color: CHART_COLORS.warning },
                        ].map(metric => (
                          <Bar key={metric.key} dataKey={metric.key} name={metric.name} fill={metric.color} radius={[0, 4, 4, 0]} maxBarSize={30} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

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
                          <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Training Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {comparisonData.filter(m => compareModels.includes(m.type)).map(model => (
                          <tr key={model.type} className="border-b border-nexus-border/50 hover:bg-nexus-elevated/50">
                            <td className="px-4 py-3 font-medium text-nexus-textPrimary">{model.model}</td>
                            <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{model.accuracy.toFixed(1)}%</td>
                            <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{model.precision.toFixed(1)}%</td>
                            <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{model.recall.toFixed(1)}%</td>
                            <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{model.f1Score.toFixed(1)}%</td>
                            <td className="px-4 py-3 text-right font-mono text-nexus-textSecondary">{model.falsePositiveRate.toFixed(2)}%</td>
                            <td className="px-4 py-3 text-right font-mono text-nexus-textMuted">{MOCK_MODELS.find(m => m.type === model.type)?.trainingDuration}s</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[300px] text-nexus-textMuted">
                  <BarChart3 className="w-12 h-12 mb-4 opacity-50" />
                  <p>Select at least 2 models to compare</p>
                </div>
              )}

              {/* Single Model Metrics Detail */}
              {compareModels.length <= 1 && (
                <div className="space-y-6">
                  <h4 className="text-lg font-semibold text-nexus-textPrimary">{modelInfo.name} - Detailed Metrics</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle>Performance Metrics</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {[
                          { label: 'Accuracy', value: modelInfo.accuracy, color: 'nexus-low' },
                          { label: 'Precision', value: modelInfo.precision, color: 'nexus-primary' },
                          { label: 'Recall', value: modelInfo.recall, color: 'nexus-cyan' },
                          { label: 'F1 Score', value: modelInfo.f1Score, color: 'nexus-purple' },
                          { label: 'False Positive Rate', value: modelInfo.falsePositiveRate, color: 'nexus-high', invert: true },
                        ].map(metric => (
                          <div key={metric.label} className="flex items-center gap-4">
                            <div className="w-48">
                              <Progress value={Math.round(metric.value * 100)} className="h-3" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium text-nexus-textSecondary">{metric.label}</p>
                              <p className="text-lg font-bold text-nexus-textPrimary tabular-nums">{formatPercentage(metric.value * 100)}</p>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle>Classification Distribution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[300px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={perClassData} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
                              <XAxis type="number" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} />
                              <YAxis type="category" dataKey="class" tick={{ fill: CHART_COLORS.textSecondary, fontSize: 11 }} axisLine={false} tickLine={false} width={100} />
                              <Tooltip content={<CustomTooltip />} />
                              <Legend />
                              <Bar dataKey="precision" name="Precision" fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} maxBarSize={20} />
                              <Bar dataKey="recall" name="Recall" fill={CHART_COLORS.cyan} radius={[0, 4, 4, 0]} maxBarSize={20} />
                              <Bar dataKey="f1Score" name="F1 Score" fill={CHART_COLORS.ok} radius={[0, 4, 4, 0]} maxBarSize={20} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Confusion Matrix Tab */}
            <TabsContent value="confusion" className="p-6">
              <h4 className="text-lg font-semibold text-nexus-textPrimary mb-4">{modelInfo.name} - Confusion Matrix</h4>
              <p className="text-sm text-nexus-textMuted mb-6">Values show predicted vs actual classifications. Diagonal represents correct predictions.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-nexus-elevated/30">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider sticky left-0 bg-nexus-elevated/30 z-10">Actual \ Predicted</th>
                      {CLASS_NAMES.map(cls => (
                        <th key={cls} className="px-4 py-3 text-center text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">{cls}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {modelPerf.confusionMatrix.map((row, i) => (
                      <tr key={i} className="border-b border-nexus-border/50 hover:bg-nexus-elevated/50">
                        <td className="px-4 py-3 font-medium text-nexus-textPrimary sticky left-0 bg-nexus-card z-10">{CLASS_NAMES[i]}</td>
                        {row.map((val, j) => (
                          <td
                            key={j}
                            className="px-4 py-3 text-center font-mono tabular-nums"
                            style={{
                              backgroundColor: i === j
                                ? 'rgba(117, 168, 138, 0.15)'   // --color-ok subtle
                                : val > 0
                                ? 'rgba(196, 106, 106, 0.1)'     // --color-critical subtle
                                : 'transparent',
                              color: i === j
                                ? '#75A88A'                       // --color-ok
                                : val > 0
                                ? '#C46A6A'                       // --color-critical
                                : '#9BA7B4',                      // --text-secondary
                              fontWeight: i === j || val > 0 ? 600 : 400,
                            }}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 p-4 bg-nexus-elevated/30 rounded-lg">
                <p className="text-sm font-medium text-nexus-textPrimary mb-2">Key Insights</p>
                <ul className="text-sm text-nexus-textSecondary space-y-1 list-disc list-inside">
                  <li>Overall accuracy: {formatPercentage(modelInfo.accuracy * 100)}</li>
                  <li>Best performing class: Benign ({formatPercentage(modelPerf.perClassMetrics.Benign.f1Score * 100)} F1)</li>
                  <li>Most confused: DoS ↔ DDoS (similar traffic patterns)</li>
                  <li>Lowest recall: Infiltration ({formatPercentage(modelPerf.perClassMetrics.Infiltration.recall * 100)})</li>
                </ul>
              </div>
            </TabsContent>

            {/* Per-Class Metrics Tab */}
            <TabsContent value="per-class" className="p-6">
              <h4 className="text-lg font-semibold text-nexus-textPrimary mb-4">Per-Class Performance Metrics</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-nexus-border">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Class</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Precision</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Recall</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">F1 Score</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-nexus-textMuted uppercase tracking-wider">Support</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CLASS_NAMES.map(cls => {
                      const metrics = modelPerf.perClassMetrics[cls as keyof typeof modelPerf.perClassMetrics];
                      return (
                        <tr key={cls} className="border-b border-nexus-border/50 hover:bg-nexus-elevated/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="classification"
                                classification={cls as FlowClassification}
                                className="text-xs"
                                style={{ backgroundColor: getSeverityColor('Medium') + '15', color: getSeverityColor('Medium'), borderColor: getSeverityColor('Medium') + '30' }}
                              >
                                {cls}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(metrics.precision * 100)}</td>
                          <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(metrics.recall * 100)}</td>
                          <td className="px-4 py-3 text-right font-mono text-nexus-textPrimary">{formatPercentage(metrics.f1Score * 100)}</td>
                          <td className="px-4 py-3 text-right font-mono text-nexus-textSecondary">{formatNumber(metrics.support)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perClassData} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
                    <XAxis type="number" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} />
                    <YAxis type="category" dataKey="class" tick={{ fill: CHART_COLORS.textSecondary, fontSize: 11 }} axisLine={false} tickLine={false} width={100} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="precision" name="Precision" fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} maxBarSize={20} />
                    <Bar dataKey="recall" name="Recall" fill={CHART_COLORS.cyan} radius={[0, 4, 4, 0]} maxBarSize={20} />
                    <Bar dataKey="f1Score" name="F1 Score" fill={CHART_COLORS.low} radius={[0, 4, 4, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            {/* Training History Tab */}
            <TabsContent value="training" className="p-6">
              <h4 className="text-lg font-semibold text-nexus-textPrimary mb-4">{modelInfo.name} - Training History</h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Loss Curves</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trainingData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                          <XAxis dataKey="epoch" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} />
                          <YAxis tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend />
                          <Line type="monotone" dataKey="loss" stroke={CHART_COLORS.critical} strokeWidth={2} dot={false} name="Training Loss" />
                          <Line type="monotone" dataKey="valLoss" stroke={CHART_COLORS.warning} strokeWidth={2} strokeDasharray="5 5" dot={false} name="Validation Loss" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Accuracy Curves</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trainingData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                          <XAxis dataKey="epoch" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={{ stroke: CHART_COLORS.grid }} tickLine={false} />
                          <YAxis tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} width={60} tickFormatter={v => `${v.toFixed(1)}%`} />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend />
                          <Line type="monotone" dataKey="accuracy" stroke={CHART_COLORS.ok} strokeWidth={2} dot={false} name="Training Accuracy" />
                          <Line type="monotone" dataKey="valAccuracy" stroke={CHART_COLORS.cyan} strokeWidth={2} strokeDasharray="5 5" dot={false} name="Validation Accuracy" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="mt-6">
                <CardHeader className="pb-3">
                  <CardTitle>Training Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Epochs', value: modelPerf.trainingHistory.length },
                      { label: 'Final Training Loss', value: modelPerf.trainingHistory[modelPerf.trainingHistory.length - 1].loss.toFixed(4) },
                      { label: 'Final Val Loss', value: modelPerf.trainingHistory[modelPerf.trainingHistory.length - 1].valLoss.toFixed(4) },
                      { label: 'Best Val Accuracy', value: formatPercentage(Math.max(...modelPerf.trainingHistory.map(p => p.valAccuracy)) * 100) },
                    ].map((stat, i) => (
                      <div key={i} className="p-4 bg-nexus-elevated/30 rounded-lg text-center">
                        <p className="text-xs font-medium text-nexus-textMuted uppercase tracking-wider">{stat.label}</p>
                        <p className="mt-1 text-xl font-bold text-nexus-textPrimary tabular-nums">{stat.value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}