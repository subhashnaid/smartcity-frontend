import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Building2,
  AlertTriangle,
  Activity,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { DrainageIcon } from "@/components/icons/DrainageIcon";
import { TimeRangeFilter, TimeRange } from "./TimeRangeFilter";
import { fetchDrainageAnalyticsOverview, fetchDrainageStatusDistribution, fetchDrainageTrend } from '@/lib/api/drainageApi';
import { Skeleton } from "@/components/ui/skeleton";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES & INTERFACES
// ─────────────────────────────────────────────────────────────────────────────

interface DrainStatusDistribution {
  name: string;
  value: number;
  color: string;
}

// Matches GET /drainages/analytics/overview
interface DrainageOverviewResponse {
  city: string;
  total_drainages: number;
  active_devices: number;
  offline_devices: number;
  warning_threshold_percent: number;
  critical_threshold_percent: number;
  warning_alerts: number;
  critical_alerts: number;
}

// Matches GET /drainages/analytics/status-distribution
interface DrainageStatusDistributionResponse {
  city: string;
  area: string;
  total_drainages: number;
  warning_threshold_percent: number;
  critical_threshold_percent: number;
  distribution: {
    normal: number;
    warning: number;
    critical: number;
    blocked: number;
  };
}

// Matches GET /drainages/analytics/trend
interface DrainageTrendPoint {
  timestamp: string;
  average_water_level_percent: number | null;
}
interface DrainageTrendResponse {
  city: string;
  area: string;
  view: string;
  trend: DrainageTrendPoint[];
}

const DRAINAGE_TIME_RANGE_TO_VIEW: Record<TimeRange, string> = {
  '1d': 'daily',
  '7d': 'weekly',
  '1m': 'monthly',
};

// Drainage trend timestamps are always "YYYY-MM-DD" — parsed with an
// explicit "T00:00:00" so it's read as local midnight, not UTC midnight,
// matching the same fix already applied to dustbin trend timestamps.
const formatDrainageTrendTimestamp = (timestamp: string): string => {
  const d = new Date(`${timestamp}T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const formatNumber = (n: number): string => n.toLocaleString("en-US");

// ─────────────────────────────────────────────────────────────────────────────
// 4. KPI CARD sub-component
// ─────────────────────────────────────────────────────────────────────────────

interface KPICardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: React.ReactNode;
  trend?: { direction: "up" | "down"; value: string };
  subValueType?: "default" | "positive" | "negative" | "warning" | "critical";
}

const subValueColorMap: Record<string, string> = {
  default: "text-muted-foreground",
  positive: "text-success",
  negative: "text-destructive",
  warning: "text-warning",
  critical: "text-destructive",
};

const KPICard = ({
  icon,
  label,
  value,
  subValue,
  trend,
  subValueType = "default",
}: KPICardProps) => {
  const subValueColorClass = subValueColorMap[subValueType] || "text-muted-foreground";

  return (
    <div className="relative overflow-hidden bg-white dark:bg-gradient-to-br dark:from-[#14272B] dark:to-[#102124] border border-[#08A6C3]/20 dark:border-[#2DD4BF]/[0.14] border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#14B8A6] rounded-xl p-4 sm:p-5 min-h-[150px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_4px_16px_-2px_rgba(0,0,0,0.45)] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:from-[#183035] dark:hover:to-[#132428] dark:hover:border-[#2DD4BF]/30 dark:hover:border-t-[#2DD4BF] dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_8px_24px_-2px_rgba(0,0,0,0.55)] transition-all duration-200 min-w-0">
      <div className="flex flex-col items-start justify-start text-left min-w-0 w-full">
        <div className="flex items-center justify-start gap-2.5 mb-1.5 min-w-0 w-full h-8 sm:h-9">
          {icon && (
            <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
              {icon}
            </div>
          )}
          <h3 className="m-0 font-bold text-sm sm:text-[15px] xl:text-[15.5px] tracking-tight text-[#0E7390] dark:text-slate-100 whitespace-nowrap truncate" title={label}>
            {label}
          </h3>
        </div>
        <p className="m-0 font-extrabold text-[1.85rem] sm:text-[2rem] xl:text-[2.2rem] tracking-tight text-[#0F172A] dark:text-[#F8FAFC] my-1 leading-none whitespace-nowrap">
          {value}
        </p>
      </div>
      <div className="flex flex-col items-start justify-start text-left min-w-0 w-full mt-auto pt-2.5 border-t border-slate-100 dark:border-slate-800/60">
        {trend && (
          <div className="flex items-center justify-start gap-1 min-w-0 w-full whitespace-nowrap text-xs sm:text-[13px] font-semibold leading-tight">
            <span className={`shrink-0 ${trend.direction === 'up' ? 'text-success' : 'text-destructive'}`}>
              {trend.direction === 'up' ? '▲' : '▼'} {trend.value}
            </span>
            {subValue && typeof subValue === "string" && (
              <span className={`${subValueColorClass} ml-1 truncate`}>{subValue}</span>
            )}
            {subValue && typeof subValue !== "string" && subValue}
          </div>
        )}
        {!trend && subValue && (
          <div className={`text-xs sm:text-[13px] font-semibold leading-tight m-0 whitespace-nowrap truncate w-full ${typeof subValue === "string" ? subValueColorClass : ""}`}>
            {subValue}
          </div>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. DONUT CHART (inlined from separate file)
// ─────────────────────────────────────────────────────────────────────────────

interface DonutChartDataItem {
  name: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutChartDataItem[];
  total: number;
  centerLabel: string;
  unit?: string;
}

const DonutTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const entry = payload[0];
  return (
    <div className="rounded-lg border border-[#08A6C3]/25 dark:border-[#2DD4BF]/25 bg-white dark:bg-[#102124] px-3 py-2 shadow-xl app-metadata-text">
      <p className="app-metadata-text font-medium text-foreground">
        <span
          className="inline-block w-2.5 h-2.5 rounded-full mr-2 align-middle"
          style={{ backgroundColor: entry.payload?.color || entry.color }}
        />
        {entry.name}
      </p>
      <p className="text-muted-foreground mt-1">
        <span className="font-bold text-[#08B7C2] dark:text-[#2DD4BF]">
          {typeof entry.value === "number"
            ? `${entry.value.toLocaleString("en-US")} Drains`
            : entry.value}
        </span>
      </p>
    </div>
  );
};

const DonutChart: React.FC<DonutChartProps> = ({
  data,
  total,
  centerLabel,
  unit,
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 xl:gap-6 w-full h-full p-1 sm:p-2">

      {/* Donut */}
      <div className="flex justify-center items-center flex-shrink-0">
        <div className="w-[150px] h-[150px] sm:w-[160px] sm:h-[160px] xl:w-[170px] xl:h-[170px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius="60%"
                outerRadius="88%"
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
                stroke="transparent"
                isAnimationActive={false}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={entry.color}
                    stroke="#14272B"
                    strokeWidth={1.5}
                  />
                ))}
              </Pie>

              <RechartsTooltip content={<DonutTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-none mb-1">
              {total.toLocaleString()}
            </span>

            <span className="font-semibold text-slate-500 dark:text-[#2DD4BF] text-center text-[10px] sm:text-[11px] uppercase tracking-wider px-1">
              {centerLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-col justify-center space-y-1.5 sm:space-y-2 w-full sm:w-auto min-w-[130px] max-w-[190px] my-auto shrink-0">
        {data.map((entry, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between w-full gap-2.5 text-xs p-1 rounded-md hover:bg-[#08B7C2]/5 dark:hover:bg-[#2DD4BF]/10 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-sm"
                style={{ backgroundColor: entry.color }}
              />
              <span className="font-medium text-slate-600 dark:text-slate-300 truncate text-[11px] sm:text-xs">
                {entry.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-bold text-slate-900 dark:text-[#F8FAFC] tabular-nums text-xs">
                {entry.value}
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-[#102124] text-slate-500 dark:text-[#2DD4BF]">
                {total > 0 ? ((entry.value / total) * 100).toFixed(0) : 0}%
              </span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. CUSTOM TOOLTIP (for charts)
// ─────────────────────────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-[#08A6C3]/25 dark:border-[#2DD4BF]/25 bg-white dark:bg-[#102124] px-3.5 py-2.5 shadow-xl app-metadata-text">
      <p className="font-bold text-slate-800 dark:text-[#F8FAFC] mb-1">{label}</p>
      {payload.map((entry: any, idx: number) => (
        <p key={idx} className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: entry.color || entry.payload?.fill || '#08B7C2' }}
            />
            {entry.name}:
          </span>
          <span className="font-bold text-[#08B7C2] dark:text-[#2DD4BF] tabular-nums">
            {typeof entry.value === "number"
              ? entry.name.includes("Level")
                ? `${entry.value}%`
                : formatNumber(entry.value)
              : entry.value}
          </span>
        </p>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

const DrainageAnalytics = ({ city, area, children }: { city?: string; area?: string; children?: React.ReactNode }) => {
  // Live KPI cards: GET /analytics/overview (city-scoped, like water tanks/dustbins)
  const [overview, setOverview] = useState<DrainageOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;

    const fetchOverview = async () => {
      setOverviewLoading(true);
      try {
        const res = await fetchDrainageAnalyticsOverview(city);
        if (!res.ok) throw new Error('Failed to load drainage analytics.');
        const data = await res.json() as DrainageOverviewResponse;
        if (!cancelled) setOverview(data);
      } catch (error) {
        console.error('Error fetching drainage analytics:', error);
        if (!cancelled) setOverview(null);
      } finally {
        if (!cancelled) setOverviewLoading(false);
      }
    };

    fetchOverview();
    return () => { cancelled = true; };
  }, [city]);

  const totalDrainages = overview?.total_drainages ?? 0;
  const activeDevices = overview?.active_devices ?? 0;
  const offlineDevices = overview?.offline_devices ?? 0;
  const warningAlerts = overview?.warning_alerts ?? 0;
  const criticalAlerts = overview?.critical_alerts ?? 0;
  const normalDrainages = Math.max(0, totalDrainages - warningAlerts - criticalAlerts);

  // Area-scoped: Drainage Status Distribution donut, GET /analytics/status-distribution
  const [distribution, setDistribution] = useState<DrainageStatusDistributionResponse | null>(null);
  const [distributionLoading, setDistributionLoading] = useState(true);

  useEffect(() => {
    if (!city || !area) return;
    let cancelled = false;

    const fetchDistribution = async () => {
      setDistributionLoading(true);
      try {
        const res = await fetchDrainageStatusDistribution(city, area);
        if (!res.ok) throw new Error('Failed to load drainage status distribution.');
        const data = await res.json() as DrainageStatusDistributionResponse;
        if (!cancelled) setDistribution(data);
      } catch (error) {
        console.error('Error fetching drainage status distribution:', error);
        if (!cancelled) setDistribution(null);
      } finally {
        if (!cancelled) setDistributionLoading(false);
      }
    };

    fetchDistribution();
    return () => { cancelled = true; };
  }, [city, area]);

  // Area-scoped: Water Level Trend chart, GET /analytics/trend
  const [waterLevelTimeRange, setWaterLevelTimeRange] = useState<TimeRange>('7d');
  const [trend, setTrend] = useState<DrainageTrendPoint[]>([]);
  const [trendLoading, setTrendLoading] = useState(true);

  useEffect(() => {
    if (!city || !area) return;
    let cancelled = false;
    const view = DRAINAGE_TIME_RANGE_TO_VIEW[waterLevelTimeRange] || 'weekly';

    const fetchTrend = async () => {
      setTrendLoading(true);
      try {
        const res = await fetchDrainageTrend(city, area, view);
        if (!res.ok) throw new Error('Failed to load water level trend.');
        const data = await res.json() as DrainageTrendResponse;
        if (!cancelled) setTrend(data.trend);
      } catch (error) {
        console.error('Error fetching water level trend:', error);
        if (!cancelled) setTrend([]);
      } finally {
        if (!cancelled) setTrendLoading(false);
      }
    };

    fetchTrend();
    return () => { cancelled = true; };
  }, [city, area, waterLevelTimeRange]);

  // Recharts renders a gap (not a dip to 0) across null values by default —
  // matches average_water_level_percent being null for days with no data.
  const waterLevelTrendData = trend.map((point) => ({
    date: formatDrainageTrendTimestamp(point.timestamp),
    level: point.average_water_level_percent,
  }));

  const liveDrainStatusDistribution: DrainStatusDistribution[] = distribution
    ? [
      { name: 'Normal', value: distribution.distribution.normal, color: '#22c55e' },
      { name: 'Warning', value: distribution.distribution.warning, color: '#f97316' },
      { name: 'Critical', value: distribution.distribution.critical, color: '#F87171' },
      { name: 'Blocked', value: distribution.distribution.blocked, color: '#8b5cf6' },
    ]
    : [];
  const totalDrainsInPie = distribution?.total_drainages ?? 0;

  return (
    <section className="space-y-6 animate-fade-in">
      {/* ═══════════════════════════════════════════════════════════════════
          1. KPI SUMMARY CARDS
         ═══════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        <KPICard
          icon={<Building2 className="h-5 w-5" />}
          label="Total Sensors"
          value={overviewLoading ? '—' : formatNumber(totalDrainages)}
          subValue={<span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><span className="text-success">{activeDevices} Active</span><span className="text-muted-foreground"> • </span><span className="text-destructive">{offlineDevices} Offline</span></span>}
        />
        <KPICard
          icon={<Activity className="h-5 w-5" />}
          label="Normal Flow"
          value={overviewLoading ? '—' : formatNumber(normalDrainages)}
          subValue={totalDrainages > 0 ? `${((normalDrainages / totalDrainages) * 100).toFixed(1)}% of Sensors` : '—'}
        />
        <KPICard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="High Flow"
          value={overviewLoading ? '—' : formatNumber(warningAlerts)}
          subValue={overview ? `≥ ${overview.warning_threshold_percent}% Level` : 'Monitor Closely'}
          subValueType={warningAlerts > 0 ? "warning" : "default"}
        />
        <KPICard
          icon={<ShieldAlert className="h-5 w-5" />}
          label="Critical Flow"
          value={overviewLoading ? '—' : formatNumber(criticalAlerts)}
          subValue="Immediate Inspection"
          subValueType={criticalAlerts > 0 ? "critical" : "default"}
        />
      </div>

      {children}

      {/* ═══════════════════════════════════════════════════════════════════
          2. ANALYTICS CHARTS (Single Row)
         ═══════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] 2xl:grid-cols-[1.5fr_1fr] gap-6 items-stretch smart-analytics-grid">

        {/* Chart 1: Water Level Trend */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-br dark:from-[#14272B] dark:to-[#102124] border border-[#08A6C3]/20 dark:border-[#2DD4BF]/[0.14] border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#14B8A6] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_4px_16px_-2px_rgba(0,0,0,0.45)] hover:border-[#08B7C2]/40 dark:hover:border-[#2DD4BF]/30 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#2DD4BF]/10">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Water Level Trend
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Average water level across the selected area
                </p>
              </div>
            </div>
            <TimeRangeFilter value={waterLevelTimeRange} onChange={setWaterLevelTimeRange as any} />
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
            <div className="h-[230px] w-full mt-1">
              {trendLoading ? (
                <div className="h-full w-full flex flex-col justify-between py-2">
                  <Skeleton className="h-[85%] w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={waterLevelTrendData}
                    margin={{ top: 10, right: 15, left: -5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient id="colorLevel" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#08B7C2" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#08B7C2" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(45, 212, 191, 0.12)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{
                        fontSize: 11,
                        fill: "#94A3B8",
                      }}
                      tickLine={false}
                      axisLine={{ stroke: "rgba(45, 212, 191, 0.15)" }}
                      tickMargin={8}
                      minTickGap={35}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{
                        fontSize: 11,
                        fill: "#94A3B8",
                      }}
                      tickLine={false}
                      axisLine={false}
                      tickMargin={12}
                      width={45}
                    />
                    <RechartsTooltip
                      content={<CustomTooltip />}
                      cursor={{
                        stroke: "#08B7C2",
                        strokeDasharray: "3 3",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="level"
                      stroke="#08B7C2"
                      strokeWidth={2.5}
                      fill="url(#colorLevel)"
                      name="Level"
                      dot={{
                        r: 3.5,
                        fill: "#08B7C2",
                        stroke: "#14272B",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: "#2DD4BF",
                        stroke: "#102124",
                        strokeWidth: 2.5,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Chart 2: Drain Status Distribution */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-br dark:from-[#14272B] dark:to-[#102124] border border-[#08A6C3]/20 dark:border-[#2DD4BF]/[0.14] border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#14B8A6] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_4px_16px_-2px_rgba(0,0,0,0.45)] hover:border-[#08B7C2]/40 dark:hover:border-[#2DD4BF]/30 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#2DD4BF]/10">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <DrainageIcon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Drainage Status Distribution
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Sensors categorized by flow status
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center overflow-visible">
            <div className="min-h-[230px] w-full flex items-center justify-center">
              <DonutChart
                data={liveDrainStatusDistribution}
                total={totalDrainsInPie}
                centerLabel={distributionLoading ? 'Loading…' : 'Total Drains'}
                unit="Drains"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DrainageAnalytics;
