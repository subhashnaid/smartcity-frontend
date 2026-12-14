import React, { useMemo } from 'react';
import { AlertCircle, Eye, Info, Link2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { CorroborationBadge } from './Wg03Badges';
import {
  WG01_CHART_TOOLTIP_STYLE,
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';
import { formatLocalityName } from '@/utils/wg03Labels';
import type { Wg01WardSummary } from '@/lib/api/wg01Types';
import type { Wg03Hotspot, Wg03TrendBucket, Wg03WardCorrelation } from '@/lib/api/wg03Types';

interface Wg03VolumeAndCorrelationProps {
  granularity: 'day' | 'week' | 'month';
  onGranularityChange: (g: 'day' | 'week' | 'month') => void;
  trends: Wg03TrendBucket[];
  trendsLoading: boolean;
  trendsError: boolean;
  onRetryTrends: () => void;

  selectedWardNo: number;
  onSelectCorrelationWard: (wardNo: number) => void;
  wards: Wg01WardSummary[];
  hotspots: Wg03Hotspot[];
  correlation: Wg03WardCorrelation | undefined;
  corrLoading: boolean;
  corrError: boolean;
  onRetryCorr: () => void;
  onOpenWardDrawer: (wardNo: number) => void;
}

export const Wg03VolumeAndCorrelation: React.FC<Wg03VolumeAndCorrelationProps> = ({
  granularity,
  onGranularityChange,
  trends,
  trendsLoading,
  trendsError,
  onRetryTrends,
  selectedWardNo,
  onSelectCorrelationWard,
  wards,
  hotspots,
  correlation,
  corrLoading,
  corrError,
  onRetryCorr,
  onOpenWardDrawer,
}) => {
  const volumeData = useMemo(() => {
    const byBucket = new Map<string, { bucket: string; total: number; health: number }>();
    for (const t of trends) {
      const prev = byBucket.get(t.bucket) ?? { bucket: t.bucket, total: 0, health: 0 };
      prev.total += t.total_complaints;
      prev.health += t.health_risk_complaints;
      byBucket.set(t.bucket, prev);
    }
    return Array.from(byBucket.values())
      .sort((a, b) => a.bucket.localeCompare(b.bucket))
      .map((row) => ({
        ...row,
        label: granularity === 'month' ? row.bucket : row.bucket.slice(5),
      }));
  }, [trends, granularity]);

  const wardHotspots = useMemo(
    () => hotspots.filter((h) => h.ward_no === selectedWardNo),
    [hotspots, selectedWardNo]
  );

  const primaryHotspot = wardHotspots[0];
  const needsLabTest =
    correlation?.corroboration_summary === 'NOT_OBSERVABLE' ||
    wardHotspots.some((h) => h.health_risk);
  const wg01AlertRef = primaryHotspot?.linked_wg01_alert_id ?? null;

  const timelineData = useMemo(
    () =>
      (correlation?.timeline ?? []).map((pt) => ({
        date: pt.date,
        shortDate: pt.date.slice(5),
        complaint_count: pt.complaint_count,
        wg01_hours_of_supply: pt.wg01_hours_of_supply,
        wg01_lpcd: pt.wg01_lpcd,
        hasAlert: pt.wg01_alert_types.length > 0,
      })),
    [correlation]
  );

  const corrSummaryStats = useMemo(() => {
    const pts = correlation?.timeline ?? [];
    const totalComplaints = pts.reduce((sum, p) => sum + p.complaint_count, 0);
    const hrs = pts.map((p) => p.wg01_hours_of_supply).filter((v): v is number => v != null);
    const lpcds = pts.map((p) => p.wg01_lpcd).filter((v): v is number => v != null);
    const avgHrs = hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : null;
    const avgLpcd = lpcds.length ? lpcds.reduce((a, b) => a + b, 0) / lpcds.length : null;
    return { totalComplaints, avgHrs, avgLpcd };
  }, [correlation]);

  const alertDays = useMemo(() => timelineData.filter((d) => d.hasAlert), [timelineData]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
      {/* Section 6: Complaint Volume Trend */}
      <section
        id="wg03-volume"
        className={`${WG01_PANEL_CARD_CLASS} flex flex-col`}
      >
        <div className={`${WG01_PANEL_HEADER_CLASS} flex flex-wrap items-center justify-between gap-2`}>
          <div>
            <h2 className={WG01_SECTION_TITLE_CLASS}>
              Complaint Volume
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
              Total vs dirty-water and contamination reports over time.
            </p>
          </div>

          <div
            className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30"
            role="group"
            aria-label="Complaint volume grouping"
          >
            {(
              [
                { key: 'day', label: 'Daily' },
                { key: 'week', label: 'Weekly' },
                { key: 'month', label: 'Monthly' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onGranularityChange(opt.key)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  granularity === opt.key
                    ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between">
          {trendsError ? (
            <ErrorState message="Failed to load complaint volume trends." onRetry={onRetryTrends} />
          ) : trendsLoading ? (
            <SkeletonLoader className="h-[260px] w-full rounded-md" />
          ) : volumeData.length === 0 ? (
            <EmptyState
              title="No complaint trend data"
              description="No complaints recorded in the selected ward or date filter."
            />
          ) : (
            <>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={WG01_CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total Complaints"
                      stroke="#0E7390"
                      strokeWidth={2}
                      fill="#08B7C2"
                      fillOpacity={0.18}
                    />
                    <Area
                      type="monotone"
                      dataKey="health"
                      name="Dirty-Water / Health-Risk"
                      stroke="#dc2626"
                      strokeWidth={2}
                      fill="#dc2626"
                      fillOpacity={0.16}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                Tracks total citizen reports alongside{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">Dirty Water</span>{' '}
                and{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Contamination
                </span>{' '}
                complaints.
              </p>
            </>
          )}
        </div>
      </section>

      {/* Section 7: WG-01 Water Supply Correlation */}
      <section
        id="wg03-correlation"
        className={`${WG01_PANEL_CARD_CLASS} flex flex-col`}
      >
        <div className={`${WG01_PANEL_HEADER_CLASS} flex flex-wrap items-center justify-between gap-2`}>
          <div>
            <h2 className={WG01_SECTION_TITLE_CLASS}>
              Ward Complaints vs Tank Supply
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
              Compares citizen complaints with daily tank supply hours and per-capita delivery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={String(selectedWardNo)}
              onValueChange={(v) => onSelectCorrelationWard(Number(v))}
            >
              <SelectTrigger className={`h-8 w-[185px] text-xs ${WG01_FILTER_INPUT_CLASS}`}>
                <SelectValue placeholder="Select ward" />
              </SelectTrigger>
              <SelectContent>
                {wards.map((w) => (
                  <SelectItem key={w.ward_no} value={String(w.ward_no)}>
                    Ward {w.ward_no} · {w.ward_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onOpenWardDrawer(selectedWardNo)}
              className="h-8 px-2.5 text-xs border-[#08A6C3]/30 text-[#0E7390] dark:text-[#00D2FF]"
            >
              <Eye className="h-3.5 w-3.5 mr-1" />
              Ward Details
            </Button>
          </div>
        </div>

        <div className="p-4 space-y-3 flex-1">
          {corrError ? (
            <ErrorState message="Unable to load ward supply comparison." onRetry={onRetryCorr} />
          ) : corrLoading ? (
            <SkeletonLoader className="h-[260px] w-full rounded-md" />
          ) : !correlation ? (
            <EmptyState
              title="No correlation data"
              description="Select a ward with tank or complaint records."
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Ward {correlation.ward_no} – {correlation.ward_name}
                    {primaryHotspot?.locality_key
                      ? ` (${formatLocalityName(primaryHotspot.locality_key, correlation.ward_name)})`
                      : ''}
                  </span>
                  {correlation.tank_id && (
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      Tank {correlation.tank_id}
                    </span>
                  )}
                  <CorroborationBadge status={correlation.corroboration_summary} />
                </div>

                {wg01AlertRef != null && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-800 dark:border-orange-800/50 dark:bg-orange-950/40 dark:text-orange-300">
                    <Link2 className="h-3 w-3" />
                    Supply Alert #{wg01AlertRef}
                  </span>
                )}
              </div>

              {needsLabTest && (
                <div
                  role="note"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50/85 px-3 py-2 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                  <span className="font-medium">
                    Lab Water Test Recommended — Tank level sensors measure water volume, not water quality.
                  </span>
                </div>
              )}

              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={timelineData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="shortDate" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={WG01_CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine
                      yAxisId="right"
                      y={135}
                      stroke="#16a34a"
                      strokeDasharray="4 4"
                      label={{ value: '135 L/day Norm', position: 'insideTopRight', fontSize: 10 }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="complaint_count"
                      name="Complaints"
                      fill="#ea580c"
                      radius={[2, 2, 0, 0]}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="wg01_hours_of_supply"
                      name="Supply Hours"
                      stroke="#0E7390"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="wg01_lpcd"
                      name="Per Capita Supply (L/day)"
                      stroke="#16a34a"
                      strokeWidth={2}
                      dot={false}
                    />
                    {alertDays.map((ad) => (
                      <ReferenceDot
                        key={ad.date}
                        yAxisId="left"
                        x={ad.shortDate}
                        y={ad.complaint_count}
                        r={4.5}
                        fill="#dc2626"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    ))}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-md border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#05152A]/60 px-3 py-2 text-[11px]">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Complaints (window)</span>
                  <div className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {corrSummaryStats.totalComplaints}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Avg Supply Hours</span>
                  <div className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {corrSummaryStats.avgHrs != null
                      ? `${corrSummaryStats.avgHrs.toFixed(1)} h/day`
                      : 'Unavailable'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">
                    Per Capita Delivery
                  </span>
                  <div className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {corrSummaryStats.avgLpcd != null
                      ? `${corrSummaryStats.avgLpcd.toFixed(1)} L/day`
                      : 'Unavailable'}
                  </div>
                </div>
              </div>

              <p className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                <span
                  title="Ultrasonic tank sensors measure reservoir levels; per-capita delivery is calculated from tank outflow."
                  className="shrink-0 mt-0.5 cursor-help"
                >
                  <Info className="h-3.5 w-3.5 text-[#0E7390]" />
                </span>
                <span>{correlation.explanation}</span>
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
