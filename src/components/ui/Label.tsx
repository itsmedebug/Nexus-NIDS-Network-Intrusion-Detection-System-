// NEXUS NIDS - Label Component

import * as React from 'react';
import { cn } from '../../utils';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn('text-sm font-medium text-nexus-textSecondary', className)}
      {...props}
    />
  )
);
Label.displayName = 'Label';