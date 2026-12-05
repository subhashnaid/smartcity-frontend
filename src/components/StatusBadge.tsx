import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const statusBadgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 app-metadata-text font-bold uppercase tracking-wide leading-none',
  {
    variants: {
      status: {
        online:
          'bg-emerald-100 text-emerald-800 border border-emerald-300/80 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40',
        warning:
          'bg-amber-100 text-amber-800 border border-amber-300/80 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40',
        info:
          'bg-sky-100 text-sky-800 border border-sky-300/80 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40',
        offline:
          'bg-red-100 text-red-800 border border-red-300/80 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/40',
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
