import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const statusBadgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 app-metadata-text font-bold uppercase tracking-wide leading-none',
  {
    variants: {
      status: {
        online: 'bg-metric-online text-success-foreground',
        warning: 'bg-metric-warning text-warning-foreground',
        info: 'bg-metric-info text-primary-foreground',
        offline: 'bg-metric-offline text-destructive-foreground',
      },
    },
    defaultVariants: {
      status: 'info',
    },
  }
);

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusBadgeVariants> {}

const StatusBadge = React.forwardRef<HTMLSpanElement, StatusBadgeProps>(
  ({ className, status, ...props }, ref) => (
    <span ref={ref} className={cn(statusBadgeVariants({ status }), className)} {...props} />
  )
);
StatusBadge.displayName = 'StatusBadge';

export { StatusBadge, statusBadgeVariants };
