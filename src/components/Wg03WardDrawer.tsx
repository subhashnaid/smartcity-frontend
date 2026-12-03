import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Droplets,
  Info,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import {
  useWg03ComplaintActions,
  useWg03Complaints,
  useWg03WardCorrelation,
} from '@/hooks/useWg03Data';
import {
  CATEGORY_COLORS,
  STATUS_LABELS,
  formatCategoryName,
  formatIstDate,
  formatIstDateTime,
  formatLocalityName,
} from '@/utils/wg03Labels';
import { CorroborationBadge, SeverityBadge } from './Wg03Badges';
import type { Wg03Complaint } from '@/lib/api/wg03Types';

interface Wg03WardDrawerProps {
  wardNo: number | null;
  windowDays: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ComplaintLifecycleRow: React.FC<{
  complaint: Wg03Complaint;
  expanded: boolean;
  onToggle: () => void;
}> = ({ complaint, expanded, onToggle }) => {
  const actionsQuery = useWg03ComplaintActions(expanded ? complaint.complaint_id : null);

  const steps: ReadonlyArray<{ label: string; reached: boolean; time?: string | null }> = [
    { label: 'Reported', reached: true, time: complaint.reported_at },
    {
      label: 'Assigned',
      reached:
        complaint.status !== 'OPEN' ||
        Boolean(complaint.assigned_officer_name || complaint.assigned_officer_id),
    },
    {
      label: 'In progress',
      reached:
        complaint.status === 'IN_PROGRESS' ||
        complaint.status === 'RESOLVED' ||
        complaint.status === 'CLOSED',
    },
    {
      label: 'Resolved',
      reached:
        complaint.status === 'RESOLVED' ||
        complaint.status === 'CLOSED' ||
        Boolean(complaint.resolved_at),
      time: complaint.resolved_at ?? complaint.closed_at,
    },
    {
      label: 'Reopened',
      reached: complaint.reopened_count > 0,
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-white dark:bg-[#05152A]/60">
      <button
        type="button"
        onClick={onToggle}
        className="w-full text-left flex items-start justify-between gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#08B7C2] rounded"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-mono font-bold">#{complaint.complaint_id}</span>
            <span className="font-semibold">
              {formatCategoryName(complaint.category_code, complaint.category_label)}
            </span>
            {complaint.health_risk && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/40 dark:border-red-800/50 dark:text-red-300">
                <Droplets className="h-2.5 w-2.5" />
                Health Risk
              </span>
            )}
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold">
              {STATUS_LABELS[complaint.status]}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {complaint.locality ?? 'Ward-wide'} · {formatIstDateTime(complaint.reported_at)}
          </p>
        </div>
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        )}
      </button>

      {expanded && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {complaint.description && (
            <p className="text-xs text-slate-700 dark:text-slate-200">{complaint.description}</p>
          )}

          {/* Lifecycle Strip */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            {steps.map((st, idx) => (
              <React.Fragment key={st.label}>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold border ${
                    st.label === 'Reopened' && st.reached
                      ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300'
                      : st.reached
                        ? 'bg-[#08B7C2]/15 text-[#0E7390] border-[#08B7C2]/40 dark:text-[#00D2FF]'
                        : 'bg-slate-50 text-slate-400 border-slate-200 dark:bg-slate-900 dark:border-slate-800'
                  }`}
                >
                  {st.label === 'Reopened' && st.reached ? (
                    <RotateCcw className="h-2.5 w-2.5" />
                  ) : (
                    <CheckCircle2 className="h-2.5 w-2.5" />
                  )}
                  {st.label}
                  {st.label === 'Reopened' && complaint.reopened_count > 0
                    ? ` (${complaint.reopened_count}×)`
                    : ''}
                </span>
                {idx < steps.length - 1 && (
                  <span className="text-slate-400" aria-hidden="true">
                    &gt;
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Action History */}
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground">Action History</p>
            {actionsQuery.isLoading ? (
              <SkeletonLoader className="h-12 w-full rounded" />
            ) : actionsQuery.isError ? (
              <p className="text-[11px] text-red-600">Unable to load action history.</p>
            ) : !actionsQuery.data || actionsQuery.data.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">No recorded actions yet.</p>
            ) : (
              <ul className="space-y-1">
                {actionsQuery.data.map((act) => (
                  <li
                    key={act.action_id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] rounded bg-slate-50 dark:bg-slate-900/60 px-2 py-1"
                  >
                    <span>
                      <strong>{act.action_type}</strong>
                      {act.from_status || act.to_status
                        ? ` (${act.from_status ?? '—'} → ${act.to_status ?? '—'})`
                        : ''}
                      {act.notes ? ` — ${act.notes}` : ''}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatIstDateTime(act.acted_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const Wg03WardDrawer: React.FC<Wg03WardDrawerProps> = ({
  wardNo,
  windowDays,
  open,
  onOpenChange,
}) => {
  const [expandedComplaintId, setExpandedComplaintId] = useState<number | null>(null);

  const corrQuery = useWg03WardCorrelation(wardNo, windowDays);
  const wardComplaintsQuery = useWg03Complaints(
    { wardNo: wardNo ?? undefined, limit: 100, offset: 0 },
    open && wardNo !== null
  );

  const corr = corrQuery.data;
  const wardComplaints = useMemo(
    () => wardComplaintsQuery.data?.items ?? [],
    [wardComplaintsQuery.data?.items]
  );

  const categoriesPresent = useMemo(() => {
    const s = new Set<string>();
    wardComplaints.forEach((c) => s.add(c.category_code));
    return Array.from(s);
  }, [wardComplaints]);

  const timelineData = useMemo(() => {
    if (!corr) return [];
    const byDateCat = new Map<string, Record<string, number>>();
    for (const c of wardComplaints) {
      const d = formatIstDate(c.reported_at);
      const map = byDateCat.get(d) ?? {};
      map[c.category_code] = (map[c.category_code] ?? 0) + 1;
      byDateCat.set(d, map);
    }
    return corr.timeline.map((pt) => {
      const catCounts = byDateCat.get(pt.date) ?? {};
      const row: Record<string, string | number | boolean | null> = {
        date: pt.date,
        shortDate: pt.date.slice(5),
        complaint_count: pt.complaint_count,
        wg01_hours_of_supply: pt.wg01_hours_of_supply,
        wg01_lpcd: pt.wg01_lpcd,
        hasAlert: pt.wg01_alert_types.length > 0,
        alertSummary: pt.wg01_alert_types.join(', '),
      };
      for (const cat of categoriesPresent) {
        row[cat] = catCounts[cat] ?? 0;
      }
      return row;
    });
  }, [corr, wardComplaints, categoriesPresent]);

  const alertDays = useMemo(
    () => timelineData.filter((d) => Boolean(d.hasAlert)),
    [timelineData]
  );

  const detStart = corr?.hotspots?.[0]?.window_start?.slice(0, 10);
  const detEnd = corr?.hotspots?.[0]?.window_end?.slice(0, 10);
  const chartStartDate =
    detStart && timelineData.some((d) => d.date === detStart)
      ? detStart
      : timelineData[Math.max(0, timelineData.length - 7)]?.date;
  const chartEndDate =
    detEnd && timelineData.some((d) => d.date === detEnd)
      ? detEnd
      : timelineData[timelineData.length - 1]?.date;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl overflow-y-auto bg-white dark:bg-[#06182E] border-l border-[#08A6C3]/30"
      >
        <SheetHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
          <SheetTitle className="text-lg font-bold text-[#0E7390] dark:text-[#38bdf8]">
            {corr
              ? `Ward ${corr.ward_no} · ${corr.ward_name}`
              : wardNo
                ? `Ward ${wardNo} Inspection`
                : 'Ward Inspection'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            Comparing ward water complaints against reservoir supply logs and ticket updates
          </SheetDescription>

          {corr && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              <CorroborationBadge status={corr.corroboration_summary} />
              {corr.tank_id && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold">
                  Tank {corr.tank_id}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                {corr.open_risk_alerts} open alert{corr.open_risk_alerts === 1 ? '' : 's'}
              </span>
            </div>
          )}
        </SheetHeader>

        <div className="space-y-6 py-4">
          {corrQuery.isError ? (
            <ErrorState
              message="Failed to load ward correlation."
              onRetry={() => void corrQuery.refetch()}
            />
          ) : corrQuery.isLoading ? (
            <SkeletonLoader className="h-[260px] w-full rounded-xl" />
          ) : !corr ? (
            <EmptyState title="Select a ward" description="Click any ward or hotspot to inspect." />
          ) : (
            <>
              {/* Combined Timeline Chart */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Complaints by Category vs Reservoir Supply ({windowDays}d)
                </h4>

                {corr.corroboration_summary === 'NOT_OBSERVABLE' && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                    <span>
                      Lab Water Test Recommended — Tank level sensors measure water volume, not water quality.
                    </span>
                  </div>
                )}

                <div className="h-[240px] w-full rounded-xl border border-slate-200 dark:border-slate-800 p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={timelineData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 10 }} />

                      {chartStartDate && chartEndDate && (
                        <ReferenceArea
                          yAxisId="left"
                          x1={chartStartDate}
                          x2={chartEndDate}
                          fill="#08B7C2"
                          fillOpacity={0.08}
                        />
                      )}

                      <ReferenceLine
                        yAxisId="right"
                        y={135}
                        stroke="#16a34a"
                        strokeDasharray="4 4"
                        label={{ value: '135 L/day Norm', position: 'insideTopRight', fontSize: 10 }}
                      />

                      {categoriesPresent.length > 0 ? (
                        categoriesPresent.map((cat) => (
                          <Bar
                            key={cat}
                            yAxisId="left"
                            stackId="cat"
                            dataKey={cat}
                            name={formatCategoryName(cat)}
                            fill={CATEGORY_COLORS[cat] ?? '#08B7C2'}
                          />
                        ))
                      ) : (
                        <Bar
                          yAxisId="left"
                          dataKey="complaint_count"
                          name="Complaints"
                          fill="#ea580c"
                        />
                      )}

                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="wg01_hours_of_supply"
                        name="Supply Hrs"
                        stroke="#08B7C2"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="wg01_lpcd"
                        name="Per Capita Supply (L/day)"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={false}
                      />

                      {alertDays.map((ad) => (
                        <ReferenceDot
                          key={String(ad.date)}
                          yAxisId="left"
                          x={String(ad.date)}
                          y={Number(ad.complaint_count)}
                          r={5}
                          fill="#dc2626"
                          stroke="#ffffff"
                          strokeWidth={1.5}
                        />
                      ))}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                <p className="flex items-start gap-1.5 text-xs text-muted-foreground leading-relaxed">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#0E7390]" />
                  <span>
                    {corr.explanation} (Shaded region = 7-day detection window; red dots = reservoir supply alerts; per-capita delivery is calculated from tank outflow.)
                  </span>
                </p>
              </div>

              {/* Active Clusters for Ward */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Active Clusters ({corr.hotspots.length})
                </h4>
                {corr.hotspots.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No active repeated clusters in this ward.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {corr.hotspots.map((h, idx) => (
                      <div
                        key={`drawer-h-${idx}`}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold">
                            {formatLocalityName(h.locality_key, h.ward_name)} ·{' '}
                            {formatCategoryName(h.category_code, h.category_label)}
                          </span>
                          <SeverityBadge severity={h.severity} />
                        </div>
                        <p className="text-xs text-muted-foreground">{h.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ward Complaint List + Lifecycle Strip */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Ward Complaints &amp; Action History ({wardComplaints.length})
                </h4>
                {wardComplaintsQuery.isLoading ? (
                  <SkeletonLoader className="h-32 w-full rounded-xl" />
                ) : wardComplaints.length === 0 ? (
                  <EmptyState
                    title="No complaints in ward"
                    description="No citizen complaints logged for this ward yet."
                  />
                ) : (
                  <div className="space-y-2">
                    {wardComplaints.map((c) => (
                      <ComplaintLifecycleRow
                        key={c.complaint_id}
                        complaint={c}
                        expanded={expandedComplaintId === c.complaint_id}
                        onToggle={() =>
                          setExpandedComplaintId((prev) =>
                            prev === c.complaint_id ? null : c.complaint_id
                          )
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
