import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const iconContainerVariants = cva(
  'grid place-items-center rounded-xl shadow-sm',
  {
    variants: {
      tone: {
        blue: 'bg-metric-info/15 text-metric-info',
        orange: 'bg-metric-warning/15 text-metric-warning',
        purple: 'bg-metric-purple/15 text-metric-purple',
        green: 'bg-metric-online/15 text-metric-online',
        red: 'bg-destructive/15 text-destructive',
        slate: 'bg-muted text-muted-foreground',
      },
      size: {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
      },
    },
    defaultVariants: {
      tone: 'blue',
      size: 'md',
    },
  }
);

const iconSizeMap = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
} as const;

export interface IconContainerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof iconContainerVariants> {
  icon: LucideIcon;
}

const IconContainer = React.forwardRef<HTMLDivElement, IconContainerProps>(
  ({ className, tone, size, icon: Icon, ...props }, ref) => (
    <div ref={ref} className={cn(iconContainerVariants({ tone, size }), className)} {...props}>
      <Icon className={cn(iconSizeMap[size ?? 'md'])} />
    </div>
  )
);
IconContainer.displayName = 'IconContainer';

export { IconContainer, iconContainerVariants };
