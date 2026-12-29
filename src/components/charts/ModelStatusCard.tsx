// NEXUS NIDS - Model Status Card Component

import { Brain, CheckCircle, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import { cn } from '../../utils';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { formatPercentage } from '../../utils';
import type { ModelInfo } from '../../types';
import { MOCK_MODELS } from '../../constants';

interface ModelStatusCardProps {
  model: ModelInfo;
  onClick?: () => void;
}

export function ModelStatusCard({ model, onClick }: ModelStatusCardProps) {
  const statusConfig = {
    Active: { icon: CheckCircle, color: 'nexus-low', label: 'Active' },
    Training: { icon: Loader2, color: 'nexus-primary', label: 'Training' },
    Inactive: { icon: AlertCircle, color: 'nexus-textMuted', label: 'Inactive' },
    Error: { icon: AlertCircle, color: 'nexus-critical', label: 'Error' },
  };

  const config = statusConfig[model.status];
  const StatusIcon = config.icon;

  return (
    <Card className="metric-card cursor-pointer hover:shadow-nexus-elevated transition-all duration-300 min-w-0" onClick={onClick}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={cn('p-2 rounded-lg bg-nexus-primary/15 text-nexus-primary')}>
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-nexus-textSecondary whitespace-normal">{model.name}</p>
              <p className="text-xs text-nexus-textMuted whitespace-normal">v{model.version}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="status" status={model.status} className="text-xs">
              <StatusIcon className="w-3 h-3 mr-1" style={model.status === 'Training' ? { animation: 'spin 1s linear infinite' } : {}} />
              {config.label}
            </Badge>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] text-nexus-textMuted uppercase tracking-wider">Accuracy</p>
            <p className="text-xl font-bold text-nexus-textPrimary tabular-nums">{formatPercentage(model.accuracy * 100)}</p>
          </div>
          <div>
            <p className="text-[11px] text-nexus-textMuted uppercase tracking-wider">F1 Score</p>
            <p className="text-xl font-bold text-nexus-textPrimary tabular-nums">{formatPercentage(model.f1Score * 100)}</p>
          </div>
          <div>
            <p className="text-[11px] text-nexus-textMuted uppercase tracking-wider">Precision</p>
            <p className="text-sm font-medium text-nexus-textPrimary">{formatPercentage(model.precision * 100)}</p>
          </div>
          <div>
            <p className="text-[11px] text-nexus-textMuted uppercase tracking-wider">Recall</p>
            <p className="text-sm font-medium text-nexus-textPrimary">{formatPercentage(model.recall * 100)}</p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-nexus-border/50 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-nexus-textMuted">
            <span>Updated:</span>
            <span className="text-nexus-textSecondary font-mono">{new Date(model.lastUpdated).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-nexus-textMuted">{Math.round(model.trainingDuration / 60)}m training</span>
            {onClick && <ExternalLink className="w-4 h-4 text-nexus-textMuted hover:text-nexus-textPrimary" />}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ModelStatusGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
      {MOCK_MODELS.map(model => (
        <ModelStatusCard key={model.type} model={model} />
      ))}
    </div>
  );
}