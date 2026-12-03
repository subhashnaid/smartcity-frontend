import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import type { LucideIcon } from 'lucide-react';
import {
  Settings,
  Droplets,
  Trash2,
  TriangleAlert,
  Car,
  Battery,
  Sparkles,
} from 'lucide-react';

export interface AIInsightItem {
  title: string;
  description: string;
  badgeText: string;
  badgeColorVariant: string; // 'red' | 'amber' | 'green' | 'cyan' | 'teal' | 'rose' | 'blue' | 'orange'
  iconName: string;
}

export const AI_INSIGHTS_DATA: AIInsightItem[] = [
  {
    title: 'Predictive Maintenance',
    description: '3 devices likely to fail within 7 days',
    badgeText: 'High Priority',
    badgeColorVariant: 'red',
    iconName: 'Settings',
  },
  {
    title: 'Water Demand',
    description: 'Peak demand expected tomorrow morning',
    badgeText: 'Moderate',
    badgeColorVariant: 'amber',
    iconName: 'Droplets',
  },
  {
    title: 'Waste Collection',
    description: 'Collection routes optimized for next cycle',
    badgeText: 'On Track',
    badgeColorVariant: 'green',
    iconName: 'Trash2',
  },
  {
    title: 'Flood Risk',
    description: 'Elevated risk in low-lying zones during rain hours',
    badgeText: 'Watch',
    badgeColorVariant: 'cyan',
    iconName: 'TriangleAlert',
  },
  {
    title: 'Parking Demand',
    description: 'Higher occupancy predicted near business districts',
    badgeText: 'Rising',
    badgeColorVariant: 'teal',
    iconName: 'Car',
  },
  {
    title: 'Battery Replacement',
    description: '12 devices trending below safe battery thresholds',
    badgeText: 'High Priority',
    badgeColorVariant: 'rose',
    iconName: 'Battery',
  },
];

const ICON_MAP: Record<string, LucideIcon> = {
  Settings,
  Droplets,
  Trash2,
  TriangleAlert,
  Car,
  Battery,
};

interface SemanticCardStyle {
  accentColor: string;
  topBorderClass: string;
  iconBgClass: string;
  iconColorClass: string;
  badgeClass: string;
  dotColorClass: string;
  borderHoverClass: string;
}

function getCardSemanticStyle(variant: string): SemanticCardStyle {
  switch (variant) {
    case 'red':
      return {
        accentColor: '#F87171',
        topBorderClass: 'border-t-[#F87171] dark:border-t-[#FB7185]',
        iconBgClass: 'bg-rose-50 dark:bg-[rgba(248,113,113,0.12)] border-rose-300 dark:border-rose-400/40',
        iconColorClass: 'text-[#F87171] dark:text-[#FDA4AF]',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-[rgba(248,113,113,0.12)] dark:text-[#FDA4AF] dark:border-rose-400/40',
        dotColorClass: 'bg-[#F87171]',
        borderHoverClass: 'hover:border-[#F87171]/60',
      };
    case 'amber':
    case 'orange':
      return {
        accentColor: '#F59E0B',
        topBorderClass: 'border-t-[#F59E0B]',
        iconBgClass: 'bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/30',
        iconColorClass: 'text-amber-600 dark:text-amber-400',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800',
        dotColorClass: 'bg-amber-500',
        borderHoverClass: 'hover:border-[#F59E0B]/60',
      };
    case 'green':
      return {
        accentColor: '#10B981',
        topBorderClass: 'border-t-[#10B981]',
        iconBgClass: 'bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/30',
        iconColorClass: 'text-emerald-600 dark:text-emerald-400',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
        dotColorClass: 'bg-emerald-500',
        borderHoverClass: 'hover:border-[#10B981]/60',
      };
    case 'cyan':
    case 'blue':
      return {
        accentColor: '#08B7C2',
        topBorderClass: 'border-t-[#08B7C2]',
        iconBgClass: 'bg-cyan-500/10 dark:bg-cyan-500/20 border-cyan-500/30',
        iconColorClass: 'text-cyan-600 dark:text-cyan-400',
        badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/80 dark:text-cyan-300 dark:border-cyan-800',
        dotColorClass: 'bg-[#08B7C2]',
        borderHoverClass: 'hover:border-[#08B7C2]/60',
      };
    case 'teal':
      return {
        accentColor: '#0BB8A1',
        topBorderClass: 'border-t-[#0BB8A1]',
        iconBgClass: 'bg-teal-500/10 dark:bg-teal-500/20 border-teal-500/30',
        iconColorClass: 'text-teal-600 dark:text-teal-400',
        badgeClass: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/80 dark:text-teal-300 dark:border-teal-800',
        dotColorClass: 'bg-[#0BB8A1]',
        borderHoverClass: 'hover:border-[#0BB8A1]/60',
      };
    case 'rose':
      return {
        accentColor: '#E11D48',
        topBorderClass: 'border-t-[#E11D48]',
        iconBgClass: 'bg-rose-500/10 dark:bg-rose-500/20 border-rose-500/30',
        iconColorClass: 'text-rose-600 dark:text-rose-400',
        badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800',
        dotColorClass: 'bg-rose-500',
        borderHoverClass: 'hover:border-[#E11D48]/60',
      };
    default:
      return {
        accentColor: '#08B7C2',
        topBorderClass: 'border-t-[#08B7C2]',
        iconBgClass: 'bg-slate-500/10 dark:bg-slate-500/20 border-slate-500/30',
        iconColorClass: 'text-slate-600 dark:text-slate-300',
        badgeClass: 'bg-slate-50 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        dotColorClass: 'bg-slate-500',
        borderHoverClass: 'hover:border-[#08B7C2]/60',
      };
  }
}

type Props = {
  // allows easy replacement with fetched data later
  items?: AIInsightItem[];
  hideTitle?: boolean;
};

const AIInsightsSection: React.FC<Props> = ({ items, hideTitle = false }) => {
  const [data, setData] = useState<AIInsightItem[]>(items ?? AI_INSIGHTS_DATA);

  useEffect(() => {
    if (items) {
      setData(items);
      return;
    }
  }, [items]);

  const cards = useMemo(() => data, [data]);

  return (
    <section className="space-y-3" aria-label="AI Insights and Predictions">
      {!hideTitle && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-1">
          <div>
            <h2 className="app-section-title text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#08B7C2]" />
              AI Insights & Predictions
            </h2>
          </div>
        </div>
      )}

      {/* 4 Cards in a single horizontal row on desktop, horizontally scrollable */}
      <div className="ai-insights-grid flex flex-nowrap overflow-x-auto overflow-y-hidden gap-4 pb-3 pt-1 w-full scroll-smooth">
        {cards.map((item) => {
          const Icon = ICON_MAP[item.iconName] ?? Settings;
          const style = getCardSemanticStyle(item.badgeColorVariant);

          return (
            <Card
              key={item.title}
              className={`ai-insights-card relative overflow-hidden bg-card border-border shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between rounded-xl shrink-0 ${style.borderHoverClass}`}
            >
              {/* Card Header: Title & Large Icon */}
              <div className="flex items-start justify-between gap-4 mb-3.5">
                <div className="flex-1 min-w-0">
                  <h3 className="ai-insight-title font-bold text-slate-900 dark:text-white leading-snug tracking-tight">
                    {item.title}
                  </h3>
                </div>
                <div
                  className={`ai-insight-icon-box w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${style.iconBgClass} ${style.iconColorClass}`}
                  aria-hidden="true"
                >
                  <Icon className="w-6 h-6 stroke-[2.2]" />
                </div>
              </div>

              {/* Card Body: Description (Generous, accessible text size for older readers) */}
              <p className="ai-insight-description text-slate-700 dark:text-slate-200 leading-relaxed font-medium mb-4 flex-grow">
                {item.description}
              </p>

              {/* Card Footer: Large Priority Badge */}
              <div className="ai-insight-footer pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 mt-auto">
                <div
                  className={`ai-insight-badge inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-sm ${style.badgeClass}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dotColorClass}`} />
                  <span className="font-bold">{item.badgeText}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
};

export default AIInsightsSection;
