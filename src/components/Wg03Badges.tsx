import React from 'react';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  FileSearch,
  FlaskConical,
  Info,
  Link2,
  Minus,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { WG01_CARD_CLASS } from './ProvenanceBadge';
import {
  CORR_META,
  SEVERITY_META,
  SIGNAL_META,
  formatCategoryName,
  formatLocalityName,
} from '@/utils/wg03Labels';
import type {
  Wg03AlertStatus,
  Wg03CorroborationStatus,
  Wg03Hotspot,
  Wg03RiskAlert,
  Wg03RiskSeverity,
} from '@/lib/api/wg03Types';

export const SeverityBadge: React.FC<{ severity: Wg03RiskSeverity }> = ({ severity }) => {
  const meta = SEVERITY_META[severity];
  const Icon =
    severity === 'CRITICAL'
      ? AlertOctagon
      : severity === 'HIGH'
        ? AlertTriangle
        : severity === 'MEDIUM'
          ? AlertCircle
          : CheckCircle2;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${meta.cls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {meta.label}
    </span>
  );
};

export const CorroborationBadge: React.FC<{ status: Wg03CorroborationStatus }> = ({ status }) => {
  const meta = CORR_META[status];
  const Icon =
    status === 'WG01_CORROBORATED'
      ? Link2
      : status === 'WG01_UNCORROBORATED_GAP'
        ? EyeOff
        : status === 'NOT_OBSERVABLE'
          ? FlaskConical
          : Info;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${meta.cls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {meta.label}
    </span>
  );
};

export const AlertStatusBadge: React.FC<{ status: Wg03AlertStatus }> = ({ status }) => {
  if (status === 'RESOLVED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Resolved
      </span>
    );
  }
  if (status === 'ACK') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#08B7C2]/40 bg-[#08B7C2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0E7390] dark:text-[#00D2FF]">
        <Eye className="h-3 w-3" />
        Acknowledged
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
      <AlertCircle className="h-3 w-3" />
      Open
    </span>
  );
};

interface HotspotCardProps {
  hotspot: Wg03Hotspot;
  matchingAlert?: Wg03RiskAlert;
  canOperate: boolean;
  isBusyAck?: boolean;
  isSelected?: boolean;
  onAck?: (alertId: number) => void;
  onViewWard: (wardNo: number) => void;
  onViewComplaints: (wardNo: number, categoryCode: string) => void;
}

export const Wg03HotspotCard: React.FC<HotspotCardProps> = ({
  hotspot,
  matchingAlert,
  canOperate,
  isBusyAck,
  isSelected,
  onAck,
  onViewWard,
  onViewComplaints,
}) => {
  const sevMeta = SEVERITY_META[hotspot.severity];
  const sigMeta = SIGNAL_META[hotspot.signal_type];
  const riskPct = Math.min(100, Math.max(8, (hotspot.risk_score / 15) * 100));
  const alertAckable = matchingAlert && matchingAlert.status === 'OPEN' && onAck;

  return (
    <div
      className={`${WG01_CARD_CLASS} p-3.5 space-y-2.5 ${
        isSelected ? 'ring-2 ring-[#08B7C2] border-[#08B7C2]' : ''
      }`}
    >
      {/* Top row: severity chip, ward+locality, emerging */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <SeverityBadge severity={hotspot.severity} />
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-200">
              {hotspot.is_emerging ? (
                <>
                  <TrendingUp className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                  Rising ({hotspot.last_3d_count} vs {hotspot.prev_3d_count})
                </>
              ) : (
                <>
                  <Minus className="h-3 w-3 text-slate-500" />
                  Steady
                </>
              )}
            </span>
          </div>
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white pt-1 truncate">
            Ward {hotspot.ward_no}
            {hotspot.ward_name ? ` · ${hotspot.ward_name}` : ''} —{' '}
            <span className="text-[#0E7390] dark:text-[#38bdf8]">
              {formatLocalityName(hotspot.locality_key, hotspot.ward_name)}
            </span>
          </h4>
        </div>
        <div className="text-right shrink-0 tabular-nums">
          <div className="text-sm font-extrabold text-slate-900 dark:text-white">
            {hotspot.complaint_count} reports
          </div>
          <div className="text-[11px] text-muted-foreground">{hotspot.distinct_days} days</div>
        </div>
      </div>

      {/* Issue & Pattern + Badges */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#08B7C2]/10 border border-[#08B7C2]/30 px-2 py-0.5 text-[10px] font-semibold text-[#0E7390] dark:text-[#00D2FF]">
          {formatCategoryName(hotspot.category_code, hotspot.category_label)} · {sigMeta.label}
        </span>

        {hotspot.health_risk && (
          <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300">
            <Droplets className="h-3 w-3" />
            Health Risk
          </span>
        )}
        {hotspot.has_recurrence && (
          <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300">
            <RotateCcw className="h-3 w-3" />
            Reopened after resolution
          </span>
        )}
        <CorroborationBadge status={hotspot.corroboration_status} />
      </div>

      {/* Explanation */}
      <p className="text-xs text-muted-foreground leading-relaxed">{hotspot.explanation}</p>

      {/* Risk score bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground font-medium">
            Risk score: <strong className="text-foreground tabular-nums">{hotspot.risk_score}</strong>
            {hotspot.linked_wg01_alert_id != null && (
              <span className="ml-2 text-[#0E7390] dark:text-[#38bdf8]">
                · Supply Alert #{hotspot.linked_wg01_alert_id}
              </span>
            )}
          </span>
          {hotspot.wg01_lpcd_avg != null && (
            <span className="text-muted-foreground tabular-nums">
              {hotspot.wg01_lpcd_avg.toFixed(1)} L/day ·{' '}
              {(hotspot.wg01_supply_hours_avg ?? 0).toFixed(1)}h/d
            </span>
          )}
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${riskPct}%`, backgroundColor: sevMeta.color }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
        {matchingAlert && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canOperate || !alertAckable || isBusyAck}
                  onClick={() => alertAckable && onAck(matchingAlert.risk_alert_id)}
                  className="h-7 px-2.5 text-[11px]"
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  {matchingAlert.status === 'ACK'
                    ? 'Acknowledged'
                    : matchingAlert.status === 'RESOLVED'
                      ? 'Resolved'
                      : 'Acknowledge'}
                </Button>
              </span>
            </TooltipTrigger>
            {!canOperate && (
              <TooltipContent className="text-xs">
                Requires Operator role to acknowledge alerts
              </TooltipContent>
            )}
          </Tooltip>
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onViewWard(hotspot.ward_no)}
          className="h-7 px-2.5 text-[11px] border-[#08B7C2]/40 text-[#0E7390] dark:text-[#00D2FF]"
        >
          <Eye className="h-3 w-3 mr-1" />
          View ward
        </Button>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => onViewComplaints(hotspot.ward_no, hotspot.category_code)}
          className="h-7 px-2.5 text-[11px]"
        >
          <FileSearch className="h-3 w-3 mr-1" />
          View complaints
        </Button>
      </div>
    </div>
  );
};
