import React from 'react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { ConfidenceLevel, IndicatorClassification } from '@/lib/api/wg01Types';

/** Shared KPI card surface matching WaterTank, DrainCondition & SewerageMonitoring */
export const WG01_CARD_CLASS =
  'relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] rounded-xl border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-200';

/** Shared large panel card surface matching PANEL_CARD_CLASS across monitoring modules */
export const WG01_PANEL_CARD_CLASS =
  'relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_20px_rgba(0,160,230,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200';

export const WG01_PANEL_HEADER_CLASS =
  'p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20';

export const WG01_PRIMARY_BTN_CLASS =
  'bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white font-semibold shadow-[0_3px_12px_rgba(8,183,194,0.28)] cursor-pointer';

export const WG01_FILTER_INPUT_CLASS =
  'bg-white dark:bg-[#071F3B] border-[#08A6C3]/25 dark:border-[#0096C7]/40';

export const WG01_CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(9, 23, 41, 0.96)',
  borderColor: 'rgba(0, 150, 199, 0.4)',
  borderRadius: '8px',
  color: '#f8fafc',
  fontSize: '12px',
};

/** Exact KPI number style from Dashboard.tsx */
export const WG01_KPI_VALUE_CLASS =
  'm-0 font-extrabold text-[1.75rem] sm:text-[1.85rem] tracking-tight text-[#0F172A] dark:text-[#F8FAFC] my-1 leading-none tabular-nums';

/** Section heading accent bar from WaterTank.tsx & DrainConditionMonitoring.tsx */
export const WG01_SECTION_TITLE_CLASS =
  "relative pl-3.5 font-bold text-base sm:text-lg text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]";

const BADGE_STYLES: Record<IndicatorClassification, string> = {
  MEASURED: 'bg-emerald-500/15 text-emerald-700 dark:text-[#00F5A0] border-emerald-500/30',
  CALCULATED: 'bg-[#08B7C2]/15 text-[#0E7390] dark:text-[#00D2FF] border-[#08B7C2]/30',
  ESTIMATED: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  PREDICTED: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  NOT_AVAILABLE: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

const LABELS: Record<IndicatorClassification, string> = {
  MEASURED: 'Measured',
  CALCULATED: 'Calculated',
  ESTIMATED: 'Estimated',
  PREDICTED: 'Predicted',
  NOT_AVAILABLE: 'Not Measured',
};

const HELP_TEXT: Record<IndicatorClassification, string> = {
  MEASURED: 'Directly observed by tank ultrasonic level sensor (distance_cm & timestamp).',
  CALCULATED: 'Derived deterministically from sensor distance and validated tank geometry.',
  ESTIMATED: 'Estimated via hourly tank volume drop (mass-balance) × configured share_pct.',
  PREDICTED: 'Forecast produced by a trained model (inactive unless a trained model exists).',
  NOT_AVAILABLE: 'Actual field meter (ward inlet flow or household smart meter) is not installed.',
};

interface ProvenanceBadgeProps {
  kind: IndicatorClassification;
  label?: string;
  className?: string;
}

export const ProvenanceBadge: React.FC<ProvenanceBadgeProps> = ({ kind, label, className }) => (
  <TooltipProvider delayDuration={150}>
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap cursor-help',
            BADGE_STYLES[kind],
            className
          )}
        >
          {label ?? LABELS[kind]}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">
        <p>{HELP_TEXT[kind]}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export interface Wg01KpiRow {
  label: string;
  value: string | number;
  dot?: 'green' | 'amber' | 'blue' | 'red' | 'slate';
}

interface Wg01KpiCardProps {
  icon: React.ReactNode;
  footerIcon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  rows?: Wg01KpiRow[];
  subValue: React.ReactNode;
  accent?: 'sky' | 'emerald' | 'teal' | 'amber' | 'red';
  compact?: boolean;
}

const ICON_TONE = {
  sky: 'bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-500 dark:text-sky-400 shadow-[0_0_8px_rgba(0,144,255,0.25)]',
  emerald:
    'bg-emerald-50 dark:bg-emerald-500/20 dark:border dark:border-emerald-400/40 text-emerald-500 dark:text-emerald-400 shadow-[0_0_8px_rgba(0,229,163,0.25)]',
  teal: 'bg-teal-50 dark:bg-teal-500/20 dark:border dark:border-teal-400/40 text-teal-600 dark:text-teal-400 shadow-[0_0_8px_rgba(0,208,156,0.25)]',
  amber:
    'bg-amber-50 dark:bg-amber-500/20 dark:border dark:border-amber-400/40 text-amber-500 dark:text-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.25)]',
  red: 'bg-rose-50 dark:bg-rose-500/20 dark:border dark:border-rose-400/40 text-rose-500 dark:text-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.25)]',
};

const DOT_CLASSES: Record<NonNullable<Wg01KpiRow['dot']>, string> = {
  green: 'bg-[#22c55e] dark:bg-[#00E676] dark:shadow-[0_0_8px_#00E676]',
  amber: 'bg-[#f59e0b] dark:bg-[#FF9100] dark:shadow-[0_0_8px_#FF9100]',
  blue: 'bg-[#3b82f6] dark:bg-[#00B0FF] dark:shadow-[0_0_8px_#00B0FF]',
  red: 'bg-[#F87171] dark:bg-[#F87171] dark:shadow-[0_0_8px_#F87171]',
  slate: 'bg-[#94a3b8] dark:bg-[#64748b]',
};

export const Wg01KpiCard: React.FC<Wg01KpiCardProps> = ({
  icon,
  footerIcon,
  label,
  value,
  rows = [],
  subValue,
  accent = 'sky',
  compact = false,
}) => (
  <div
    className={cn(
      WG01_CARD_CLASS,
      compact ? 'p-3.5 sm:p-4 min-h-[138px]' : 'p-3.5 sm:p-4 min-h-[192px]',
      'flex flex-col justify-between hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] group min-w-0'
    )}
  >
    <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center shrink-0 [&>svg]:w-4 [&>svg]:h-4',
            ICON_TONE[accent]
          )}
        >
          {icon}
        </div>
        <h3
          className="m-0 font-bold text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white truncate"
          title={label}
        >
          {label}
        </h3>
      </div>
    </div>

    <p className={cn(WG01_KPI_VALUE_CLASS, 'relative z-10')}>{value}</p>

    {rows.length > 0 && (
      <div className="flex flex-col gap-1.5 my-1.5 relative z-10">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-center justify-between gap-2 py-0.5 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-[#8EA3BE]"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
              <div
                className={cn(
                  'w-[7.5px] h-[7.5px] rounded-full shrink-0 shadow-[0_0_0_1.5px_rgba(255,255,255,0.85)] dark:shadow-[0_0_0_1px_rgba(0,0,0,0.5)]',
                  DOT_CLASSES[r.dot ?? 'blue']
                )}
              />
              <span className="truncate text-xs sm:text-[13px] font-medium text-slate-700 dark:text-[#8EA3BE]">
                {r.label}
              </span>
            </div>
            <div className="font-bold tabular-nums text-xs sm:text-[13px] text-slate-900 dark:text-white shrink-0 text-right">
              {r.value}
            </div>
          </div>
        ))}
      </div>
    )}

    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 mt-auto min-w-0 relative z-10">
      <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
        {footerIcon && <span className="shrink-0">{footerIcon}</span>}
        <p className="text-xs font-semibold text-[#334155] dark:text-[#8EA3BE] leading-tight m-0 whitespace-nowrap truncate">
          {subValue}
        </p>
      </div>
    </div>
  </div>
);

const CONF_STYLES: Record<ConfidenceLevel, string> = {
  HIGH: 'bg-emerald-500/15 text-emerald-700 dark:text-[#00F5A0] border-emerald-500/30',
  LOW: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  NONE: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

const CONF_HELP: Record<ConfidenceLevel, string> = {
  HIGH: 'Continuous valid ultrasonic readings with non-overlapping fill and supply.',
  LOW: 'Concurrent pump refill during supply or short interpolated gap (<= 3h).',
  NONE: 'Missing, invalid, or frozen ultrasonic sensor hours (< 50% completeness).',
};

export const ConfidenceBadge: React.FC<{ confidence: ConfidenceLevel; className?: string }> = ({
  confidence,
  className,
}) => (
  <TooltipProvider delayDuration={150}>
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide cursor-help whitespace-nowrap',
            CONF_STYLES[confidence],
            className
          )}
        >
          {confidence}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">
        <p>{CONF_HELP[confidence]}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);
