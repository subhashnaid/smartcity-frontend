import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AlertCircle, RefreshCw } from 'lucide-react';

export interface ErrorStateProps {
  title?: string;
  message: string;
  errorId?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Failed to load data',
  message,
  errorId,
  onRetry,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center p-8 sm:p-10 rounded-xl border border-destructive/30 bg-destructive/5 text-foreground my-4',
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-destructive/15 text-destructive flex items-center justify-center mb-3.5 shrink-0 shadow-sm">
        <AlertCircle className="w-6 h-6 stroke-[2]" />
      </div>
      <h3 className="text-base font-bold text-destructive mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-md mb-2 leading-relaxed">
        {message}
      </p>
      {errorId && (
        <span className="text-xs font-mono text-muted-foreground/75 bg-muted/60 px-2.5 py-1 rounded border border-border/60 mb-4">
          Error ID: {errorId}
        </span>
      )}
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-2 border-destructive/30 hover:bg-destructive/10 text-foreground font-semibold gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
};

export default ErrorState;

