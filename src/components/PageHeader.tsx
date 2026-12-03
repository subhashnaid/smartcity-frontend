import React from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  titleClassName?: string;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, children, className, titleClassName }) => {
  return (
    <div className={cn("space-y-1 min-w-0", className)}>
      <h1 className={cn("app-page-title font-bold text-foreground text-xl sm:text-2xl tracking-tight", titleClassName)}>{title}</h1>
      {subtitle && <p className="text-xs sm:text-sm text-muted-foreground leading-normal">{subtitle}</p>}
      {children}
    </div>
  );
};

export default PageHeader;
