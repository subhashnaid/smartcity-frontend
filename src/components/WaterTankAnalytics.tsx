import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Database,
  Droplets,
  Activity,
  Timer,
  AlertTriangle,
  ShieldAlert,
  Clock,
  TrendingUp,
} from "lucide-react";
import { TimeRangeFilter, TimeRange } from "./TimeRangeFilter";
import { Skeleton } from "@/components/ui/skeleton";
import GlassIconDefs from './common/GlassIconDefs';
import { fetchTankAnalyticsOverview, fetchTankStorageAnalytics, fetchTankStatusDistribution, fetchTankTrend } from '@/lib/api/waterTanksApi';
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
} from "recharts";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES & INTERFACES
// ─────────────────────────────────────────────────────────────────────────────

interface KPIData {
  totalTanks: number;
  currentStorage: number;
  totalCapacity: number;
  waterAvailability: number;
  todayConsumption: number;
  lowWaterTanks: number;
  leakAlerts: number;
  onlineDevices: number;
  totalDevices: number;
}

interface WaterLevelTrend {
  date: string;
  level: number;
}

interface WaterConsumption {
  date: string;
  consumption: number;
}

interface StorageDistribution {
  name: string;
  value: number;
  color: string;
}

interface WaterTankAnalyticsData {
  kpis: KPIData;
  waterLevelTrend: WaterLevelTrend[];
  waterConsumption: WaterConsumption[];
  storageDistribution: StorageDistribution[];
}

interface TooltipEntry {
  color: string;
  name: string;
  value: number | string;
  payload?: { color?: string;[key: string]: unknown };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}

// Matches GET /water-tanks/analytics/overview
interface WaterTankOverviewResponse {
  city: string;
  total_tanks: number;
  low_water_tanks: number;
  low_water_threshold_percent: number;
  critical_water_tanks: number;
  critical_water_threshold_percent: number;
  online_devices: number;
  offline_devices: number;
}

// Matches GET /water-tanks/analytics/storage
interface WaterStorageResponse {
  city: string;
  total_tanks: number;
  reporting_tanks: number;
  total_capacity_liters: number;
  current_storage_liters: number;
  current_storage_percent: number;
  today_consumption_liters: number;
  yesterday_consumption_liters: number;
  consumption_change_percent: number;
}

// Matches GET /water-tanks/analytics/storage-distribution
interface WaterStorageDistributionResponse {
  city: string;
  area: string | null;
  total_tanks: number;
  distribution: {
    low_level: number;
    medium_level: number;
    normal_level: number;
    high_level: number;
    unknown: number;
  };
}

// Matches GET /water-tanks/analytics/water-level-trend
interface WaterLevelTrendPoint {
  timestamp: string;
  average_fill_percent: number | null;
  min_fill_percent: number | null;
  max_fill_percent: number | null;
}
interface WaterLevelTrendResponse {
  city: string;
  area: string;
  view: string;
  trend: WaterLevelTrendPoint[];
}

const TIME_RANGE_TO_VIEW: Record<TimeRange, string> = {
  '1d': 'daily',
  '7d': 'weekly',
  '1m': 'monthly',
};

// timestamp is ISO datetime (daily/weekly) or "YYYY-MM-DD" (monthly). Parsed
// with an explicit "T00:00:00" for date-only strings so it's read as local
// midnight, not UTC midnight — otherwise a negative-UTC-offset viewer would
// see the day rolled back by one.
const formatTrendTimestamp = (timestamp: string, view: string): string => {
  const d = new Date(timestamp.length === 10 ? `${timestamp}T00:00:00` : timestamp);
  if (view === 'daily') {
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  if (view === 'weekly') {
    const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const timePart = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${datePart} ${timePart}`;
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const mockWaterTankAnalyticsData: WaterTankAnalyticsData = {
  kpis: {
    totalTanks: 128,
    currentStorage: 482300,
    totalCapacity: 756800,
    waterAvailability: 63.8,
    todayConsumption: 72000,
    lowWaterTanks: 12,
    leakAlerts: 3,
    onlineDevices: 124,
    totalDevices: 128,
  },
  waterLevelTrend: [
    { date: "May 12", level: 72 },
    { date: "May 13", level: 68 },
    { date: "May 14", level: 75 },
    { date: "May 15", level: 63 },
    { date: "May 16", level: 58 },
    { date: "May 17", level: 71 },
    { date: "May 18", level: 65 },
  ],
  waterConsumption: [
    { date: "May 12", consumption: 68500 },
    { date: "May 13", consumption: 72000 },
    { date: "May 14", consumption: 64800 },
    { date: "May 15", consumption: 75600 },
    { date: "May 16", consumption: 71200 },
    { date: "May 17", consumption: 69800 },
    { date: "May 18", consumption: 67000 },
  ],
  storageDistribution: [
    { name: "Above75%", value: 45, color: "#22c55e" },
    { name: "50–75%", value: 38, color: "#3b82f6" },
    { name: "25–50%", value: 28, color: "#f97316" },
    { name: "Below 25%", value: 17, color: "#F87171" },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const formatNumber = (n: number): string => n.toLocaleString("en-US");

const formatVolume = (liters: number): string => {
  if (liters >= 1_000_000) return `${(liters / 1_000_000).toFixed(1)}M L`;
  if (liters >= 1_000) return `${(liters / 1_000).toFixed(1)}K L`;
  return `${liters} L`;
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
            ? `${entry.value.toLocaleString("en-US")} Tanks`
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

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-[#08A6C3]/25 dark:border-[#0096C7]/30 bg-white dark:bg-[#091729] px-3.5 py-2.5 shadow-xl app-metadata-text">
      <p className="font-bold text-slate-800 dark:text-[#F8FAFC] mb-1">{label}</p>
      {payload.map((entry: TooltipEntry, idx: number) => (
        <p key={idx} className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}:
          </span>
          <span className="font-bold text-[#08B7C2] dark:text-[#00D2FF] tabular-nums">
            {typeof entry.value === "number"
              ? entry.name === "Level"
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
// 7. MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

const WaterTankAnalytics = ({ city, area, children }: { city?: string; area?: string; children?: React.ReactNode }) => {
  // --- Live KPI cards + storage distribution donut + water level trend:
  // GET /analytics/overview + GET /analytics/storage + GET /analytics/storage-distribution
  // + GET /analytics/water-level-trend. (waterConsumption below is still
  // mock data — no endpoint wired up for it yet.)
  const [overview, setOverview] = useState<WaterTankOverviewResponse | null>(null);
  const [storage, setStorage] = useState<WaterStorageResponse | null>(null);
  const [distribution, setDistribution] = useState<WaterStorageDistributionResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [distributionLoading, setDistributionLoading] = useState(true);

  const [waterLevelTimeRange, setWaterLevelTimeRange] = useState<TimeRange>('1m');
  const [waterLevelTrend, setWaterLevelTrend] = useState<WaterLevelTrendPoint[]>([]);
  const [waterLevelTrendView, setWaterLevelTrendView] = useState<string>('monthly');
  const [trendLoading, setTrendLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;

    const fetchAnalytics = async () => {
      setAnalyticsLoading(true);
      try {
        const [overviewRes, storageRes] = await Promise.all([
          fetchTankAnalyticsOverview(city),
          fetchTankStorageAnalytics(city),
        ]);
        if (!overviewRes.ok || !storageRes.ok) {
          throw new Error('Failed to load water tank analytics.');
        }
        const [overviewData, storageData] = await Promise.all([
          overviewRes.json() as Promise<WaterTankOverviewResponse>,
          storageRes.json() as Promise<WaterStorageResponse>,
        ]);
        if (!cancelled) {
          setOverview(overviewData);
          setStorage(storageData);
        }
      } catch (error) {
        console.error('Error fetching water tank analytics:', error);
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    };

    fetchAnalytics();
    return () => { cancelled = true; };
  }, [city]);

  // Area-scoped: storage distribution only counts tanks in the selected
  // area, re-fetched whenever the area changes (unlike the city-wide cards
  // above, which intentionally ignore area).
  useEffect(() => {
    if (!city || !area) return;
    let cancelled = false;

    const fetchDistribution = async () => {
      setDistributionLoading(true);
      try {
        const res = await fetchTankStatusDistribution(city, area);
        if (!res.ok) throw new Error('Failed to load storage distribution.');
        const data = await res.json() as WaterStorageDistributionResponse;
        if (!cancelled) setDistribution(data);
      } catch (error) {
        console.error('Error fetching storage distribution:', error);
        if (!cancelled) setDistribution(null);
      } finally {
        if (!cancelled) setDistributionLoading(false);
      }
    };

    fetchDistribution();
    return () => { cancelled = true; };
  }, [city, area]);

  useEffect(() => {
    if (!city || !area) return;
    let cancelled = false;
    const view = TIME_RANGE_TO_VIEW[waterLevelTimeRange] || 'monthly';

    const fetchTrend = async () => {
      setTrendLoading(true);
      try {
        const res = await fetchTankTrend(city, area, view);
        if (!res.ok) throw new Error('Failed to load water level trend.');
        const data = await res.json() as WaterLevelTrendResponse;
        if (!cancelled) {
          setWaterLevelTrend(data.trend);
          setWaterLevelTrendView(data.view);
        }
      } catch (error) {
        console.error('Error fetching water level trend:', error);
        if (!cancelled) setWaterLevelTrend([]);
      } finally {
        if (!cancelled) setTrendLoading(false);
      }
    };

    fetchTrend();
    return () => { cancelled = true; };
  }, [city, area, waterLevelTimeRange]);

  // Recharts renders a gap (not a dip to 0) across null values by default —
  // matches average_fill_percent being null for buckets with no data.
  const waterLevelTrendData = waterLevelTrend.map((point) => ({
    date: formatTrendTimestamp(point.timestamp, waterLevelTrendView),
    level: point.average_fill_percent,
  }));

  const liveStorageDistribution: StorageDistribution[] = distribution
    ? [
      { name: 'Above 75%', value: distribution.distribution.high_level, color: '#22c55e' },
      { name: '50–75%', value: distribution.distribution.normal_level, color: '#3b82f6' },
      { name: '25–50%', value: distribution.distribution.medium_level, color: '#f97316' },
      { name: 'Below 25%', value: distribution.distribution.low_level, color: '#F87171' },
      ...(distribution.distribution.unknown > 0
        ? [{ name: 'Unknown', value: distribution.distribution.unknown, color: '#94a3b8' }]
        : []),
    ]
    : [];
  const totalTanksInPie = distribution?.total_tanks ?? 0;

  const totalTanks = overview?.total_tanks ?? 0;
  const onlineDevices = overview?.online_devices ?? 0;
  const offlineDevices = overview?.offline_devices ?? 0;
  const lowWaterTanks = overview?.low_water_tanks ?? 0;
  const criticalWaterTanks = overview?.critical_water_tanks ?? 0;

  const currentStorageLiters = storage?.current_storage_liters ?? 0;
  const totalCapacityLiters = storage?.total_capacity_liters ?? 0;
  const currentStoragePercent = storage?.current_storage_percent ?? 0;
  const todayConsumptionLiters = storage?.today_consumption_liters ?? 0;

  return (
    <section className="space-y-6 animate-fade-in">
      <GlassIconDefs />
      {/* ═══════════════════════════════════════════════════════════════════
          1. KPI SUMMARY CARDS
         ═══════════════════════════════════════════════════════════════════ */}
      <div className="water-analytics-kpi-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
        <KPICard
          icon={<Database className="h-5 w-5" />}
          label="Total Tanks"
          value={analyticsLoading ? '—' : formatNumber(totalTanks)}
          subValue={<><span className="text-success">{onlineDevices} Active</span><span className="text-muted-foreground"> • </span><span className="text-destructive">{offlineDevices} Offline</span></>}
        />
        <KPICard
          icon={<Droplets className="h-5 w-5" />}
          label="Current Storage"
          value={analyticsLoading ? '—' : formatVolume(currentStorageLiters)}
          subValue={`of ${formatVolume(totalCapacityLiters)} Capacity`}
        />
        <KPICard
          icon={<Activity className="h-5 w-5" />}
          label="Avg Fill Level"
          value={analyticsLoading ? '—' : `${currentStoragePercent.toFixed(1)}%`}
          subValue="Across All Tanks"
        />
        <KPICard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Low Tanks"
          value={analyticsLoading ? '—' : formatNumber(lowWaterTanks)}
          subValue={totalTanks > 0 ? `${((lowWaterTanks / totalTanks) * 100).toFixed(1)}% of Total Tanks` : '—'}
          subValueType="warning"
        />
        <KPICard
          icon={<ShieldAlert className="h-5 w-5" />}
          label="Critical Tanks"
          value={analyticsLoading ? '—' : formatNumber(criticalWaterTanks)}
          subValue={totalTanks > 0 ? `${((criticalWaterTanks / totalTanks) * 100).toFixed(1)}% of Total Tanks` : '—'}
          subValueType="critical"
        />
        <KPICard
          icon={<Clock className="h-5 w-5" />}
          label="Water Used"
          value={analyticsLoading ? '—' : formatVolume(todayConsumptionLiters)}
          subValue="Today's Consumption"
        />
      </div>

      {children}


      {/* ═══════════════════════════════════════════════════════════════════
          2. ANALYTICS CHARTS (Single Row)
         ═══════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] 2xl:grid-cols-[1.5fr_1fr] gap-6 items-stretch smart-analytics-grid">
        {/* Water Level Trend */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 dark:hover:border-[#00D2FF]/80 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Water Level Trend
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Average water level over time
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
                      <linearGradient
                        id="waterLevelGradient"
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
                      fill="url(#waterLevelGradient)"
                      name="Level"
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
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Storage Distribution – Pie Chart */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 dark:hover:border-[#00D2FF]/80 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <Droplets className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Water Storage Distribution
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Tanks categorized by fill range
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center overflow-visible">
            <div className="min-h-[230px] w-full flex items-center justify-center">
              <DonutChart
                data={liveStorageDistribution}
                total={totalTanksInPie}
                centerLabel={distributionLoading ? 'Loading…' : 'Total Tanks'}
                unit="Tanks"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WaterTankAnalytics;
