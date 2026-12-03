import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Trash2,
  Gauge,
  Timer,
  AlertTriangle,
  Flame,
  Wifi,
  TrendingUp,
  Clock,
  Truck,
} from "lucide-react";
import { TimeRangeFilter, TimeRange } from "./TimeRangeFilter";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchBinAnalyticsOverview, fetchBinCollectionEfficiency, fetchBinStatusDistribution, fetchBinTrend } from '@/lib/api/smartBinsApi';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES & INTERFACES
// ─────────────────────────────────────────────────────────────────────────────

interface KPIData {
  totalBins: number;
  activeBins: number;
  avgFillLevel: number;
  overflowBins: number;
  collectionEfficiency: number;
  wasteCollected: number;
  alerts: number;
  onlineDevices: number;
  totalDevices: number;
}

interface FillLevelTrend {
  date: string;
  level: number;
  overflow?: number;
}

interface CollectionEfficiency {
  date: string;
  efficiency: number;
}

interface BinStatusDistribution {
  name: string;
  value: number;
  color: string;
}

interface SmartBinAnalyticsData {
  kpis: KPIData;
  fillLevelTrend: FillLevelTrend[];
  collectionEfficiency: CollectionEfficiency[];
  binStatusDistribution: BinStatusDistribution[];
}

// Matches GET /dustbins/analytics/overview
interface DustbinOverviewResponse {
  city: string;
  total_smart_bins: number;
  active_smart_bins: number;
  offline_smart_bins: number;
  average_fill_level_percent: number | null;
  overflow_bins: number;
  collection_threshold_percent: number;
  bins_requiring_collection: number;
}

// Matches GET /dustbins/analytics/collection-efficiency
interface DustbinCollectionEfficiencyResponse {
  city: string;
  window_days: number;
  total_collections: number;
  on_time_collections: number;
  late_collections: number;
  collection_efficiency_percent: number | null;
  total_bins_in_city: number;
  bins_never_collected_in_window: number;
}

// Matches GET /dustbins/analytics/trend
interface DustbinTrendPoint {
  timestamp: string;
  average_fill_level_percent: number | null;
  overflow_bins_count: number;
}
interface DustbinTrendResponse {
  city: string;
  area: string;
  view: string;
  trend: DustbinTrendPoint[];
}

// Matches GET /dustbins/analytics/status-distribution
interface DustbinStatusDistributionResponse {
  city: string;
  area: string;
  total_bins: number;
  warning_threshold_percent: number;
  collection_threshold_percent: number;
  distribution: {
    normal: number;
    warning: number;
    full: number;
    offline: number;
  };
}

const DUSTBIN_TIME_RANGE_TO_VIEW: Record<TimeRange, string> = {
  '1d': 'daily',
  '7d': 'weekly',
  '1m': 'monthly',
};

// Dustbin trend timestamps are always "YYYY-MM-DD" (one point per day
// regardless of view — see DustbinTrendPoint on the backend). Parsed with an
// explicit "T00:00:00" so it's read as local midnight, not UTC midnight —
// otherwise a negative-UTC-offset viewer would see every date shifted back
// a day.
const formatDustbinTrendTimestamp = (timestamp: string): string => {
  const d = new Date(`${timestamp}T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. MOCK DATA (replace with API call later)
// ─────────────────────────────────────────────────────────────────────────────

const mockSmartBinAnalyticsData: SmartBinAnalyticsData = {
  kpis: {
    totalBins: 128,
    activeBins: 112,
    avgFillLevel: 64.5,
    overflowBins: 8,
    collectionEfficiency: 87.3,
    wasteCollected: 24500,
    alerts: 12,
    onlineDevices: 120,
    totalDevices: 128,
  },
  fillLevelTrend: [
    { date: "May 12", level: 72, overflow: 45 },
    { date: "May 13", level: 68, overflow: 50 },
    { date: "May 14", level: 75, overflow: 62 },
    { date: "May 15", level: 63, overflow: 88 },
    { date: "May 16", level: 58, overflow: 110 },
    { date: "May 17", level: 71, overflow: 95 },
    { date: "May 18", level: 65, overflow: 98 },
  ],
  collectionEfficiency: [
    { date: "May 12", efficiency: 82 },
    { date: "May 13", efficiency: 85 },
    { date: "May 14", efficiency: 78 },
    { date: "May 15", efficiency: 90 },
    { date: "May 16", efficiency: 88 },
    { date: "May 17", efficiency: 86 },
    { date: "May 18", efficiency: 91 },
  ],
  binStatusDistribution: [
    { name: "Normal", value: 85, color: "#22c55e" },
    { name: "Warning", value: 35, color: "#f97316" },
    { name: "Full", value: 8, color: "#F87171" },
    { name: "Offline", value: 0, color: "#94a3b8" },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const formatNumber = (n: number): string => n.toLocaleString("en-US");

const formatWeight = (kg: number): string => {
  if (kg >= 1000) return `${(kg / 1000).toFixed(1)}T kg`;
  return `${kg} kg`;
};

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
    <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl p-4 sm:p-5 min-h-[150px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 transition-all duration-200 min-w-0">
      <div className="flex flex-col items-start justify-start text-left min-w-0 w-full">
        <div className="flex items-center justify-start gap-2.5 mb-1.5 min-w-0 w-full h-8 sm:h-9">
          {icon && (
            <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
              {icon}
            </div>
          )}
          <h3 className="m-0 font-bold text-sm sm:text-[15px] xl:text-[15.5px] tracking-tight text-[#0E7390] dark:text-[#A0C4E8] whitespace-nowrap truncate" title={label}>
            {label}
          </h3>
        </div>
        <p className="m-0 font-extrabold text-[1.85rem] sm:text-[2rem] xl:text-[2.2rem] tracking-tight text-[#0F172A] dark:text-[#F8FAFC] my-1 leading-none whitespace-nowrap">
          {value}
        </p>
      </div>
      <div className="flex flex-col items-start justify-start text-left min-w-0 w-full mt-auto pt-2.5 border-t border-slate-100 dark:border-[#0096C7]/20">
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
// 5. DONUT CHART (inlined from DonutChart.tsx to eliminate separate file)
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
    <div className="rounded-lg border border-[#08A6C3]/25 dark:border-[#0096C7]/30 bg-white dark:bg-[#091729] px-3 py-2 shadow-xl app-metadata-text">
      <p className="app-metadata-text font-medium text-foreground">
        <span
          className="inline-block w-2.5 h-2.5 rounded-full mr-2 align-middle"
          style={{ backgroundColor: entry.payload?.color || entry.color }}
        />
        {entry.name}
      </p>
      <p className="text-muted-foreground mt-1">
        <span className="font-bold text-[#08B7C2] dark:text-[#00D2FF]">
          {typeof entry.value === "number"
            ? `${entry.value.toLocaleString("en-US")} Bins`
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
                    stroke="#05101D"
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

            <span className="font-semibold text-slate-500 dark:text-[#00D2FF] text-center text-[10px] sm:text-[11px] uppercase tracking-wider px-1">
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
            className="flex items-center justify-between w-full gap-2.5 text-xs p-1 rounded-md hover:bg-[#08B7C2]/5 dark:hover:bg-[#00D2FF]/10 transition-colors"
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
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-[#071F3B] text-slate-500 dark:text-[#00D2FF]">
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
    <div className="rounded-lg border border-[#08A6C3]/25 dark:border-[#0096C7]/30 bg-white dark:bg-[#091729] px-3.5 py-2.5 shadow-xl app-metadata-text">
      <p className="font-bold text-slate-800 dark:text-[#F8FAFC] mb-1">{label}</p>
      {payload.map((entry: any, idx: number) => (
        <p key={idx} className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: entry.color || entry.payload?.color }}
            />
            {entry.name}:
          </span>
          <span className="font-bold text-[#08B7C2] dark:text-[#00D2FF] tabular-nums">
            {typeof entry.value === "number"
              ? entry.name === "Level" || entry.name === "Average Fill Level (%)" || entry.name === "Efficiency"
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

const SmartBinAnalytics = ({ city, area, children }: { city?: string; area?: string; children?: React.ReactNode }) => {
  // --- Live KPI cards: GET /analytics/overview + GET /analytics/collection-efficiency
  // (city-scoped only, like the water tank cards — ignore area changes) ---
  const [overview, setOverview] = useState<DustbinOverviewResponse | null>(null);
  const [efficiency, setEfficiency] = useState<DustbinCollectionEfficiencyResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;

    const fetchAnalytics = async () => {
      setAnalyticsLoading(true);
      try {
        const [overviewRes, efficiencyRes] = await Promise.all([
          fetchBinAnalyticsOverview(city),
          fetchBinCollectionEfficiency(city),
        ]);
        if (!overviewRes.ok || !efficiencyRes.ok) {
          throw new Error('Failed to load smart bin analytics.');
        }
        const [overviewData, efficiencyData] = await Promise.all([
          overviewRes.json() as Promise<DustbinOverviewResponse>,
          efficiencyRes.json() as Promise<DustbinCollectionEfficiencyResponse>,
        ]);
        if (!cancelled) {
          setOverview(overviewData);
          setEfficiency(efficiencyData);
        }
      } catch (error) {
        console.error('Error fetching smart bin analytics:', error);
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    };

    fetchAnalytics();
    return () => { cancelled = true; };
  }, [city]);

  // --- Area-scoped: Bin Status Distribution donut, GET /analytics/status-distribution ---
  const [distribution, setDistribution] = useState<DustbinStatusDistributionResponse | null>(null);
  const [distributionLoading, setDistributionLoading] = useState(true);

  useEffect(() => {
    if (!city || !area) return;
    let cancelled = false;

    const fetchDistribution = async () => {
      setDistributionLoading(true);
      try {
        const res = await fetchBinStatusDistribution(city, area);
        if (!res.ok) throw new Error('Failed to load bin status distribution.');
        const data = await res.json() as DustbinStatusDistributionResponse;
        if (!cancelled) setDistribution(data);
      } catch (error) {
        console.error('Error fetching bin status distribution:', error);
        if (!cancelled) setDistribution(null);
      } finally {
        if (!cancelled) setDistributionLoading(false);
      }
    };

    fetchDistribution();
    return () => { cancelled = true; };
  }, [city, area]);

  // --- Area-scoped: Fill Level Trend chart, GET /analytics/trend ---
  const [fillLevelTimeRange, setFillLevelTimeRange] = useState<TimeRange>('7d');
  const [trend, setTrend] = useState<DustbinTrendPoint[]>([]);
  const [trendLoading, setTrendLoading] = useState(true);

  useEffect(() => {
    if (!city || !area) return;
    let cancelled = false;
    const view = DUSTBIN_TIME_RANGE_TO_VIEW[fillLevelTimeRange] || 'weekly';

    const fetchTrend = async () => {
      setTrendLoading(true);
      try {
        const res = await fetchBinTrend(city, area, view);
        if (!res.ok) throw new Error('Failed to load fill level trend.');
        const data = await res.json() as DustbinTrendResponse;
        if (!cancelled) setTrend(data.trend);
      } catch (error) {
        console.error('Error fetching fill level trend:', error);
        if (!cancelled) setTrend([]);
      } finally {
        if (!cancelled) setTrendLoading(false);
      }
    };

    fetchTrend();
    return () => { cancelled = true; };
  }, [city, area, fillLevelTimeRange]);

  // Recharts renders a gap (not a dip to 0) across null values by default —
  // matches average_fill_level_percent being null for days with no data.
  const fillLevelTrendData = trend.map((point) => ({
    date: formatDustbinTrendTimestamp(point.timestamp),
    level: point.average_fill_level_percent,
    overflow: point.overflow_bins_count,
  }));

  const liveBinStatusDistribution: BinStatusDistribution[] = distribution
    ? [
      { name: 'Normal', value: distribution.distribution.normal, color: '#22c55e' },
      { name: 'Warning', value: distribution.distribution.warning, color: '#f97316' },
      { name: 'Full', value: distribution.distribution.full, color: '#F87171' },
      { name: 'Offline', value: distribution.distribution.offline, color: '#94a3b8' },
    ]
    : [];
  const totalBinsInPie = distribution?.total_bins ?? 0;

  const totalSmartBins = overview?.total_smart_bins ?? 0;
  const activeSmartBins = overview?.active_smart_bins ?? 0;
  const offlineSmartBins = overview?.offline_smart_bins ?? 0;
  const averageFillLevelPercent = overview?.average_fill_level_percent ?? 0;
  const overflowBins = overview?.overflow_bins ?? 0;
  const binsRequiringCollection = overview?.bins_requiring_collection ?? 0;
  const collectionEfficiencyPercent = efficiency?.collection_efficiency_percent ?? null;

  return (
    <section className="space-y-6 animate-fade-in">
      {/* ═══════════════════════════════════════════════════════════════════
          1. KPI SUMMARY CARDS
        ═══════════════════════════════════════════════════════════════════ */}
      <div className="bin-analytics-kpi-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <KPICard
          icon={<Trash2 className="h-5 w-5" />}
          label="Total Bins"
          value={analyticsLoading ? '—' : formatNumber(totalSmartBins)}
          subValue={<><span className="text-success">{activeSmartBins} Active</span><span className="text-muted-foreground"> • </span><span className="text-destructive">{offlineSmartBins} Offline</span></>}
        />
        <KPICard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Average Fill Level"
          value={analyticsLoading ? '—' : `${averageFillLevelPercent.toFixed(1)}%`}
          subValue="Across All Bins"
        />
        <KPICard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Overflow Bins"
          value={analyticsLoading ? '—' : formatNumber(overflowBins)}
          subValue={totalSmartBins > 0 ? `${((overflowBins / totalSmartBins) * 100).toFixed(1)}% of Total Bins` : '—'}
          subValueType="warning"
        />
        <KPICard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Need Collection"
          value={analyticsLoading ? '—' : formatNumber(binsRequiringCollection)}
          subValue={totalSmartBins > 0 ? `${((binsRequiringCollection / totalSmartBins) * 100).toFixed(1)}% of Total Bins` : '—'}
        />
        <KPICard
          icon={<Truck className="h-5 w-5" />}
          label="Collection Efficiency"
          value={analyticsLoading || collectionEfficiencyPercent === null ? '—' : `${collectionEfficiencyPercent.toFixed(1)}%`}
          subValue="Last 7 Days"
        />
        {/* <KPICard
          icon={<Flame className="h-5 w-5" />}
          label="Waste Collected"
          value={formatWeight(kpis.wasteCollected)}
          subValue="Today's Collection"
        /> */}

      </div>

      {children}
      {/* ═══════════════════════════════════════════════════════════════════
          2. ANALYTICS CHARTS (Single Row)
        ═══════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] 2xl:grid-cols-[1.5fr_1fr] gap-6 items-stretch smart-analytics-grid">
        {/* Fill Level Trend */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 dark:hover:border-[#00D2FF]/80 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Fill Level Trend
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Average fill level and overflow count over time
                </p>
              </div>
            </div>
            <TimeRangeFilter value={fillLevelTimeRange} onChange={setFillLevelTimeRange as any} />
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
                    data={fillLevelTrendData}
                    margin={{ top: 10, right: 15, left: -5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient
                        id="fillLevelGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#08B7C2"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="95%"
                          stopColor="#08B7C2"
                          stopOpacity={0.0}
                        />
                      </linearGradient>
                      <linearGradient
                        id="overflowGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#F87171"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="95%"
                          stopColor="#F87171"
                          stopOpacity={0.0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(0, 163, 255, 0.12)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{
                        fontSize: 11,
                        fill: "#94A3B8",
                      }}
                      tickLine={false}
                      axisLine={{ stroke: "rgba(0, 163, 255, 0.15)" }}
                      tickMargin={8}
                      minTickGap={35}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      yAxisId="left"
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
                    <YAxis
                      yAxisId="right"
                      orientation="right"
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
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '11px', paddingTop: '10px', color: '#94A3B8' }}
                    />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="level"
                      stroke="#08B7C2"
                      strokeWidth={2.5}
                      fill="url(#fillLevelGradient)"
                      name="Average Fill Level (%)"
                      dot={{
                        r: 3.5,
                        fill: "#08B7C2",
                        stroke: "#071F3B",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: "#00E5FF",
                        stroke: "#05152A",
                        strokeWidth: 2.5,
                      }}
                    />
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="overflow"
                      stroke="#F87171"
                      strokeWidth={2.5}
                      fill="url(#overflowGradient)"
                      name="Overflow Bins (Count)"
                      dot={{
                        r: 3.5,
                        fill: "#F87171",
                        stroke: "#071F3B",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: "#FDA4AF",
                        stroke: "#05152A",
                        strokeWidth: 2.5,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Bin Status Distribution – Pie Chart */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 dark:hover:border-[#00D2FF]/80 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Bin Status Distribution
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Bins categorized by status range
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center overflow-visible">
            <div className="min-h-[230px] w-full flex items-center justify-center">
              <DonutChart
                data={liveBinStatusDistribution}
                total={totalBinsInPie}
                centerLabel={distributionLoading ? 'Loading…' : 'Total Bins'}
                unit="Bins"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SmartBinAnalytics;
