// NEXUS NIDS - Toast Components

import * as React from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { cn } from '../../utils';

const ToastProvider = ToastPrimitive.Provider;

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      'fixed bottom-6 right-6 z-50 flex flex-col gap-2 w-[380px] max-w-[calc(100vw-2rem)]',
      className
    )}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitive.Viewport.displayName;

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export interface ToastProps extends React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> {
  variant?: ToastVariant;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

const Toast = React.forwardRef<React.ElementRef<typeof ToastPrimitive.Root>, ToastProps>(
  ({ className, variant = 'default', title, description, action, ...props }, ref) => {
    const icons = {
      default: <Info className="h-5 w-5 text-nexus-primary" />,
      success: <CheckCircle className="h-5 w-5 text-nexus-low" />,
      error: <AlertCircle className="h-5 w-5 text-nexus-critical" />,
      warning: <AlertTriangle className="h-5 w-5 text-nexus-high" />,
      info: <Info className="h-5 w-5 text-nexus-cyan" />,
    };

    const borderColors = {
      default: 'border-l-4 border-nexus-primary',
      success: 'border-l-4 border-nexus-low',
      error: 'border-l-4 border-nexus-critical',
      warning: 'border-l-4 border-nexus-high',
      info: 'border-l-4 border-nexus-cyan',
    };

    return (
      <ToastPrimitive.Root
        ref={ref}
        className={cn(
          'group pointer-events-auto relative flex w-full items-start gap-3 rounded-lg border bg-nexus-card p-4 shadow-nexus-elevated animate-slide-in-right',
          borderColors[variant],
          className
        )}
        {...props}
      >
        <div className="flex shrink-0 mt-0.5">{icons[variant]}</div>
        <div className="flex-1 overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-nexus-textPrimary">{title}</p>
            <ToastPrimitive.Close className="flex shrink-0 rounded-md p-1 text-nexus-textMuted opacity-0 transition-opacity hover:text-nexus-textPrimary focus:opacity-100 focus:outline-none focus:ring-1 group-hover:opacity-100">
              <X className="h-4 w-4" />
            </ToastPrimitive.Close>
          </div>
          {description && (
            <p className="mt-1 text-sm text-nexus-textSecondary">{description}</p>
          )}
          {action && (
            <div className="mt-3">{action}</div>
          )}
        </div>
      </ToastPrimitive.Root>
    );
  }
);
Toast.displayName = ToastPrimitive.Root.displayName;

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title ref={ref} className={cn('text-sm font-semibold', className)} {...props} />
));
ToastTitle.displayName = ToastPrimitive.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description ref={ref} className={cn('text-sm opacity-90', className)} {...props} />
));
ToastDescription.displayName = ToastPrimitive.Description.displayName;

const ToastClose = ToastPrimitive.Close;
const ToastAction = ToastPrimitive.Action;

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
};