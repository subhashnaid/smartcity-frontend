import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface EmptyStateProps {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    to?: string;
    icon?: React.ElementType;
  } | React.ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
  actionLabel,
  actionHref,
  onAction,
  className,
}) => {
  const resolvedAction = action || (actionLabel ? {
    label: actionLabel,
    to: actionHref,
    onClick: onAction,
  } : undefined);

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-xl border border-dashed border-border/80 bg-card/40 my-4',
        className
      )}
    >
      <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4 shrink-0 shadow-sm">
        <Icon className="w-7 h-7 stroke-[1.8]" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-md mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {resolvedAction && (
        <div className="mt-1">
          {React.isValidElement(resolvedAction) ? (
            resolvedAction
          ) : typeof resolvedAction === 'object' && 'label' in resolvedAction ? (
            resolvedAction.to ? (
              <Link to={resolvedAction.to}>
                <Button className="bg-[#0E7390] hover:bg-[#0c627b] text-white font-semibold">
                  {resolvedAction.icon && <resolvedAction.icon className="w-4 h-4 mr-2" />}
                  {resolvedAction.label}
                </Button>
              </Link>
            ) : (
              <Button
                onClick={resolvedAction.onClick}
                className="bg-[#0E7390] hover:bg-[#0c627b] text-white font-semibold"
              >
                {resolvedAction.icon && <resolvedAction.icon className="w-4 h-4 mr-2" />}
                {resolvedAction.label}
              </Button>
            )
          ) : null}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
