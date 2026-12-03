import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Droplets,
  Eye,
  Link2,
  ShieldAlert,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { AlertStatusBadge, SeverityBadge } from './Wg03Badges';
import {
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';
import {
  SIGNAL_META,
  formatCategoryName,
  formatIstDate,
  formatIstDateTime,
  formatLocalityName,
} from '@/utils/wg03Labels';
import type { Wg03RiskAlert } from '@/lib/api/wg03Types';

interface Wg03AlertsTabProps {
  alerts: Wg03RiskAlert[];
  isLoading: boolean;
  isError: boolean;
  canOperate: boolean;
  busyAlertId: number | null;
  onAckAlert: (alertId: number) => Promise<void> | void;
  onResolveAlert: (alertId: number) => Promise<void> | void;
  onOpenWardDrawer: (wardNo: number) => void;
  onRetry: () => void;
}

interface PendingAction {
  alert: Wg03RiskAlert;
  action: 'ack' | 'resolve';
}

export const Wg03AlertsTab: React.FC<Wg03AlertsTabProps> = ({
  alerts,
  isLoading,
  isError,
  canOperate,
  busyAlertId,
  onAckAlert,
  onResolveAlert,
  onOpenWardDrawer,
  onRetry,
}) => {
  const [expandedAlertId, setExpandedAlertId] = useState<number | null>(null);
  const [showResolved, setShowResolved] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const activeAlerts = useMemo(
    () =>
      alerts
        .filter((a) => a.status !== 'RESOLVED')
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'OPEN' ? -1 : 1;
          return b.risk_score - a.risk_score;
        }),
    [alerts]
  );

  const resolvedAlerts = useMemo(
    () =>
      alerts
        .filter((a) => a.status === 'RESOLVED')
        .sort((a, b) => (b.resolved_at ?? b.raised_at).localeCompare(a.resolved_at ?? a.raised_at)),
    [alerts]
  );

  const handleConfirm = async () => {
    if (!pending) return;
    const target = pending;
    setPending(null);
    if (target.action === 'ack') {
      await onAckAlert(target.alert.risk_alert_id);
    } else {
      await onResolveAlert(target.alert.risk_alert_id);
    }
  };

  if (isLoading && alerts.length === 0) {
    return <SkeletonLoader variant="table" count={4} />;
  }

  if (isError && alerts.length === 0) {
    return (
      <ErrorState
        title="Unable to Load Risk Alerts"
        message="Could not retrieve grievance risk alerts. Please try again."
        onRetry={onRetry}
      />
    );
  }

  const renderAlertRow = (alert: Wg03RiskAlert, isResolvedSection: boolean) => {
    const isExpanded = expandedAlertId === alert.risk_alert_id;
    const fullReason =
      typeof alert.payload?.explanation === 'string'
        ? alert.payload.explanation
        : SIGNAL_META[alert.signal_type]?.hint ?? '';
    const shortReason =
      fullReason.length > 95 ? `${fullReason.slice(0, 95)}…` : fullReason;
    const busy = busyAlertId === alert.risk_alert_id;

    return (
      <React.Fragment key={alert.risk_alert_id}>
        <tr className="hover:bg-slate-50/80 dark:hover:bg-[#0A2547]/40 transition-colors">
          <td className="py-2.5 pl-3 pr-2 align-top">
            <button
              type="button"
              onClick={() => setExpandedAlertId(isExpanded ? null : alert.risk_alert_id)}
              aria-expanded={isExpanded}
              aria-label={`Toggle details for alert #${alert.risk_alert_id}`}
              className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          </td>

          <td className="py-2.5 pr-3 align-top whitespace-nowrap">
            <div className="flex flex-col items-start gap-1">
              <SeverityBadge severity={alert.severity} />
              <span className="font-mono text-[10px] text-slate-400">
                Alert #{alert.risk_alert_id}
              </span>
            </div>
          </td>

          <td className="py-2.5 pr-3 align-top whitespace-nowrap">
            <button
              type="button"
              onClick={() => onOpenWardDrawer(alert.ward_no)}
              className="font-semibold text-[#0E7390] dark:text-[#00D2FF] hover:underline text-left"
            >
              Ward {alert.ward_no}
              {alert.ward_name ? ` – ${alert.ward_name}` : ''}
            </button>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {formatLocalityName(alert.locality_key, alert.ward_name)}
            </div>
          </td>

          <td className="py-2.5 pr-3 align-top">
            <div className="font-medium text-slate-900 dark:text-slate-100">
              {SIGNAL_META[alert.signal_type]?.label ?? alert.signal_type}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatCategoryName(alert.category_code)} ({alert.complaint_count} in{' '}
                {alert.distinct_days}d)
              </span>
              {alert.health_risk && (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300">
                  <Droplets className="h-2.5 w-2.5" />
                  Health Risk
                </span>
              )}
              {alert.linked_wg01_alert_id != null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-medium text-orange-800 dark:border-orange-800/50 dark:bg-orange-950/40 dark:text-orange-300">
                  <Link2 className="h-2.5 w-2.5" />
                  Supply Alert #{alert.linked_wg01_alert_id}
                </span>
              )}
            </div>
          </td>

          <td className="py-2.5 pr-3 align-top whitespace-nowrap">
            <AlertStatusBadge status={alert.status} />
          </td>

          <td className="py-2.5 pr-3 align-top max-w-[290px]">
            <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
              {isExpanded ? fullReason : shortReason}
            </p>
            {fullReason.length > 95 && (
              <button
                type="button"
                onClick={() => setExpandedAlertId(isExpanded ? null : alert.risk_alert_id)}
                className="mt-0.5 text-[11px] font-medium text-[#0E7390] dark:text-[#00D2FF] hover:underline"
              >
                {isExpanded ? 'Show less' : 'Full reason'}
              </button>
            )}
          </td>

          <td className="py-2.5 pr-3 align-top whitespace-nowrap">
            <div className="flex flex-wrap items-center gap-1.5">
              {!isResolvedSection && alert.status === 'OPEN' && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px] gap-1 border-[#08A6C3]/40 text-[#0E7390] dark:text-[#00D2FF]"
                        disabled={!canOperate || busy}
                        onClick={() => setPending({ alert, action: 'ack' })}
                      >
                        <Eye className="h-3 w-3" />
                        {busy ? 'Saving…' : 'Acknowledge'}
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {!canOperate && (
                    <TooltipContent className="text-xs">
                      Operator or admin role required to acknowledge
                    </TooltipContent>
                  )}
                </Tooltip>
              )}

              {!isResolvedSection && alert.status !== 'RESOLVED' && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 px-2 text-[11px] gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                        disabled={!canOperate || busy}
                        onClick={() => setPending({ alert, action: 'resolve' })}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {busy ? 'Saving…' : 'Mark Resolved'}
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {!canOperate && (
                    <TooltipContent className="text-xs">
                      Operator or admin role required to resolve
                    </TooltipContent>
                  )}
                </Tooltip>
              )}

              {isResolvedSection && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatIstDateTime(alert.resolved_at)}
                </span>
              )}
            </div>
          </td>
        </tr>

        {isExpanded && (
          <tr className="bg-slate-50/80 dark:bg-[#05152A]/70">
            <td />
            <td colSpan={6} className="py-2.5 pr-4 text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Window: {formatIstDate(alert.window_start)} → {formatIstDate(alert.window_end)}
                </span>
                <span>Threshold: {alert.threshold_used}</span>
                <span>Risk score: {alert.risk_score.toFixed(1)}</span>
                <span>Raised: {formatIstDateTime(alert.raised_at)}</span>
                {alert.acknowledged_at && (
                  <span>
                    Acknowledged: {formatIstDateTime(alert.acknowledged_at)}
                    {alert.acknowledged_by ? ` by ${alert.acknowledged_by}` : ''}
                  </span>
                )}
              </div>
            </td>
          </tr>
        )}
      </React.Fragment>
    );
  };

  return (
    <section
      id="wg03-alerts"
      className="space-y-3"
    >
      {/* Active Risk Warning Alerts */}
      <div className={WG01_PANEL_CARD_CLASS}>
        <div className={`${WG01_PANEL_HEADER_CLASS} flex flex-wrap items-center justify-between gap-2`}>
          <div>
            <h2 className={WG01_SECTION_TITLE_CLASS}>
              Active Risk Warning Alerts ({activeAlerts.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
              Unresolved early-warning alerts requiring officer review, field sampling, or
              distribution inspection.
            </p>
          </div>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No active warning alerts"
              description="All alerts in the current ward scope have been resolved."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#08A6C3]/20 dark:border-[#0096C7]/30 bg-[#08B7C2]/5 dark:bg-[#091729]/80 text-left text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 pl-3 pr-2 w-8" aria-label="Expand" />
                  <th className="py-2.5 pr-3 font-semibold">Risk Level</th>
                  <th className="py-2.5 pr-3 font-semibold">Ward &amp; Locality</th>
                  <th className="py-2.5 pr-3 font-semibold">Warning Type</th>
                  <th className="py-2.5 pr-3 font-semibold">Status</th>
                  <th className="py-2.5 pr-3 font-semibold">Reason</th>
                  <th className="py-2.5 pr-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/70">
                {activeAlerts.map((a) => renderAlertRow(a, false))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Clearly Separated Resolved / Historical Alerts */}
      {resolvedAlerts.length > 0 && (
        <div className="rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#05152A]/65">
          <button
            type="button"
            onClick={() => setShowResolved((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-900/40 rounded-lg"
          >
            <span className="inline-flex items-center gap-2">
              {showResolved ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Resolved &amp; Closed Tail-End Alerts ({resolvedAlerts.length})
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                — separated from active warning signs
              </span>
            </span>
            <span className="text-[11px] text-[#0E7390] dark:text-[#00D2FF]">
              {showResolved ? 'Hide' : 'Show'}
            </span>
          </button>

          {showResolved && (
            <div className="border-t border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-[#071F3B]/70 rounded-b-lg">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pl-3 pr-2 w-8" aria-label="Expand" />
                    <th className="py-2 pr-3 font-semibold">Risk Level</th>
                    <th className="py-2 pr-3 font-semibold">Ward &amp; Locality</th>
                    <th className="py-2 pr-3 font-semibold">Warning Type</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 font-semibold">Reason</th>
                    <th className="py-2 pr-3 font-semibold">Resolved At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {resolvedAlerts.map((a) => renderAlertRow(a, true))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={Boolean(pending)} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {pending?.action === 'resolve' ? (
                <ShieldAlert className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              )}
              {pending?.action === 'resolve'
                ? `Resolve Risk Alert #${pending.alert.risk_alert_id}?`
                : `Acknowledge Risk Alert #${pending?.alert.risk_alert_id}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.action === 'resolve'
                ? `Confirm that field inspection for Ward ${pending.alert.ward_no} (${formatLocalityName(pending.alert.locality_key, pending.alert.ward_name)}) has mitigated the ${formatCategoryName(pending.alert.category_code)} cluster.`
                : `Mark risk alert for Ward ${pending?.alert.ward_no} (${formatLocalityName(pending?.alert.locality_key ?? null, pending?.alert.ward_name)}) as acknowledged and under active municipal review.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={
                pending?.action === 'resolve'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-[#0E7390] hover:bg-[#0B5A73] text-white'
              }
              onClick={handleConfirm}
            >
              {pending?.action === 'resolve' ? 'Confirm Resolve' : 'Confirm Acknowledge'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
