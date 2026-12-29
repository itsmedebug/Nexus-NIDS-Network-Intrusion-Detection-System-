// NEXUS NIDS - Textarea Component

import * as React from 'react';
import { cn } from '../../utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const textareaId = id || React.useId();

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className="label">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={cn(
            'w-full rounded-lg bg-nexus-elevated border px-4 py-2.5 text-sm text-nexus-textPrimary placeholder:text-nexus-textMuted focus:outline-none focus:ring-2 focus:ring-nexus-primary/50 focus:border-nexus-primary transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed resize-y min-h-[100px]',
            error && 'border-nexus-critical focus:border-nexus-critical focus:ring-nexus-critical/50',
            !error && 'border-nexus-border hover:border-nexus-border-hover',
            className
          )}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
          {...props}
        />
        {error && (
          <p id={`${textareaId}-error`} className="mt-1.5 text-xs text-nexus-critical" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${textareaId}-helper`} className="mt-1.5 text-xs text-nexus-textMuted">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };