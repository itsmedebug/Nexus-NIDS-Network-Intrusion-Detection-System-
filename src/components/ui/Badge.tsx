// NEXUS NIDS - Badge Component

import * as React from 'react';
import { cn } from '../../utils';
import type { Severity, FlowClassification } from '../../types';
import { getSeverityBadgeClass, getStatusBadgeClass } from '../../utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'severity' | 'status' | 'classification';
  severity?: Severity;
  status?: string;
  classification?: FlowClassification;
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', severity, status, classification, children, ...props }, ref) => {
    let variantClass = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';

    switch (variant) {
      case 'severity':
        variantClass = severity ? getSeverityBadgeClass(severity) : variantClass;
        break;
      case 'status':
        variantClass = status ? getStatusBadgeClass(status) : variantClass;
        break;
      case 'classification':
        variantClass = classification ? `badge bg-${classification.toLowerCase()}/15 text-${classification.toLowerCase()} border border-${classification.toLowerCase()}/30` : variantClass;
        break;
      default:
        variantClass = 'bg-nexus-elevated text-nexus-textSecondary border border-nexus-border';
    }

    return (
      <span ref={ref} className={cn(variantClass, className)} {...props}>
        {children}
      </span>
    );
  }
);
Badge.displayName = 'Badge';

export { Badge };