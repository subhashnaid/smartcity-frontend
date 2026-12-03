import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Map,
  Car,
  CheckCircle2,
  XCircle,
  Activity,
  Timer,
} from "lucide-react";
import { TimeRangeFilter, TimeRange } from "./TimeRangeFilter";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchParkingOverview, fetchParkingTrend, fetchParkingAvailabilityDistribution, fetchParkingAverageOccupancy } from '@/lib/api/parkingApi';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES & INTERFACES
// ─────────────────────────────────────────────────────────────────────────────

interface AvailabilityDistribution {
  name: string;
  value: number;
  color: string;
}

// Matches GET /parking/analytics/overview
interface ParkingOverviewResponse {
  city: string;
  total_zones: number;
  total_slots: number;
  available_slots: number;
  occupied_slots: number;
  average_occupancy_rate_percent: number;
  turnover_window_days: number;
  turnover_rate_per_day: number;
}

// Matches GET /parking/analytics/trend
interface ParkingTrendPoint {
  timestamp: string;
  average_occupancy_percent: number | null;
}
interface ParkingTrendResponse {
  city: string;
  area: string | null;
  view: string;
  trend: ParkingTrendPoint[];
}

// Matches GET /parking/analytics/availability-distribution
interface ParkingAvailabilityDistributionResponse {
  city: string;
  area: string | null;
  total_zones: number;
  distribution: {
    gt_50_percent: number;
    between_25_and_50_percent: number;
    lt_25_percent: number;
    zero_percent: number;
  };
}

// Matches GET /parking/analytics/average-occupancy
interface ParkingAverageOccupancyResponse {
  city: string;
  area: string | null;
  total_zones: number;
  average_occupancy_percent: number;
}

const PARKING_TIME_RANGE_TO_VIEW: Record<TimeRange, string> = {
  '1d': 'daily',
  '7d': 'weekly',
  '1m': 'monthly',
};

// Parking trend timestamps are always "YYYY-MM-DD" — parsed with an
// explicit "T00:00:00" so it's read as local midnight, not UTC midnight,
// matching the same fix already applied to the other domains' trends.
const formatParkingTrendTimestamp = (timestamp: string): string => {
  const d = new Date(`${timestamp}T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. HELPERS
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
              {trend.direction === 'up' ? '\u25B2' : '\u25BC'} {trend.value}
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
            ? `${entry.value.toLocaleString("en-US")} Zones`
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
              style={{ backgroundColor: entry.color || entry.payload?.fill || '#08B7C2' }}
            />
            {entry.name}:
          </span>
          <span className="font-bold text-[#08B7C2] dark:text-[#00D2FF] tabular-nums">
            {typeof entry.value === "number"
              ? entry.name.includes("Trend") || entry.name.includes("Occupancy")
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

const SmartParkingAnalytics = ({ city, area, children }: { city?: string; area?: string; children?: React.ReactNode }) => {
  // Live KPI cards: GET /analytics/overview (city-scoped)
  const [overview, setOverview] = useState<ParkingOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;

    const fetchOverview = async () => {
      setOverviewLoading(true);
      try {
        const res = await fetchParkingOverview(city);
        if (!res.ok) throw new Error('Failed to load parking analytics.');
        const data = await res.json() as ParkingOverviewResponse;
        if (!cancelled) setOverview(data);
      } catch (error) {
        console.error('Error fetching parking analytics:', error);
        if (!cancelled) setOverview(null);
      } finally {
        if (!cancelled) setOverviewLoading(false);
      }
    };

    fetchOverview();
    return () => { cancelled = true; };
  }, [city]);

  const totalZones = overview?.total_zones ?? 0;
  const totalSlots = overview?.total_slots ?? 0;
  const availableSlots = overview?.available_slots ?? 0;
  const occupiedSlots = overview?.occupied_slots ?? 0;
  const averageOccupancyRatePercent = overview?.average_occupancy_rate_percent ?? 0;
  const turnoverWindowDays = overview?.turnover_window_days ?? 7;
  const turnoverRatePerDay = overview?.turnover_rate_per_day ?? 0;

  // City-wide (optionally area-narrowed): Occupancy Trend chart, GET /analytics/trend
  const [occupancyTimeRange, setOccupancyTimeRange] = useState<TimeRange>('7d');
  const [trend, setTrend] = useState<ParkingTrendPoint[]>([]);
  const [trendLoading, setTrendLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;
    const view = PARKING_TIME_RANGE_TO_VIEW[occupancyTimeRange] || 'weekly';

    const fetchTrend = async () => {
      setTrendLoading(true);
      try {
        const params = new URLSearchParams({ city, view });
        if (area) params.set('area', area);
        const res = await fetchParkingTrend(params.toString());
        if (!res.ok) throw new Error('Failed to load occupancy trend.');
        const data = await res.json() as ParkingTrendResponse;
        if (!cancelled) setTrend(data.trend);
      } catch (error) {
        console.error('Error fetching occupancy trend:', error);
        if (!cancelled) setTrend([]);
      } finally {
        if (!cancelled) setTrendLoading(false);
      }
    };

    fetchTrend();
    return () => { cancelled = true; };
  }, [city, area, occupancyTimeRange]);

  // Recharts renders a gap (not a dip to 0) across null values by default —
  // matches average_occupancy_percent being null for days with no data.
  const occupancyTrendData = trend.map((point) => ({
    date: formatParkingTrendTimestamp(point.timestamp),
    occupancy: point.average_occupancy_percent,
  }));

  // Area-scoped when an area is selected: Parking Availability Distribution
  // donut, GET /analytics/availability-distribution
  const [distribution, setDistribution] = useState<ParkingAvailabilityDistributionResponse | null>(null);
  const [distributionLoading, setDistributionLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;

    const fetchDistribution = async () => {
      setDistributionLoading(true);
      try {
        const params = new URLSearchParams({ city });
        if (area) params.set('area', area);
        const res = await fetchParkingAvailabilityDistribution(params.toString());
        if (!res.ok) throw new Error('Failed to load parking availability distribution.');
        const data = await res.json() as ParkingAvailabilityDistributionResponse;
        if (!cancelled) setDistribution(data);
      } catch (error) {
        console.error('Error fetching parking availability distribution:', error);
        if (!cancelled) setDistribution(null);
      } finally {
        if (!cancelled) setDistributionLoading(false);
      }
    };

    fetchDistribution();
    return () => { cancelled = true; };
  }, [city, area]);

  const liveAvailabilityDistribution: AvailabilityDistribution[] = distribution
    ? [
      { name: '>50%', value: distribution.distribution.gt_50_percent, color: '#22c55e' },
      { name: '25%-50%', value: distribution.distribution.between_25_and_50_percent, color: '#3b82f6' },
      { name: '<25%', value: distribution.distribution.lt_25_percent, color: '#f97316' },
      { name: '0%', value: distribution.distribution.zero_percent, color: '#F87171' },
    ]
    : [];
  const totalDistribution = distribution?.total_zones ?? 0;

  // Area-scoped when an area is selected: Average Occupancy gauge,
  // GET /analytics/average-occupancy
  const [avgOccupancy, setAvgOccupancy] = useState<ParkingAverageOccupancyResponse | null>(null);
  const [avgOccupancyLoading, setAvgOccupancyLoading] = useState(true);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;

    const fetchAvgOccupancy = async () => {
      setAvgOccupancyLoading(true);
      try {
        const params = new URLSearchParams({ city });
        if (area) params.set('area', area);
        const res = await fetchParkingAverageOccupancy(params.toString());
        if (!res.ok) throw new Error('Failed to load average occupancy.');
        const data = await res.json() as ParkingAverageOccupancyResponse;
        if (!cancelled) setAvgOccupancy(data);
      } catch (error) {
        console.error('Error fetching average occupancy:', error);
        if (!cancelled) setAvgOccupancy(null);
      } finally {
        if (!cancelled) setAvgOccupancyLoading(false);
      }
    };

    fetchAvgOccupancy();
    return () => { cancelled = true; };
  }, [city, area]);

  const averageOccupancy = avgOccupancy?.average_occupancy_percent ?? 0;
  const gaugeData = [
    { name: "Occupied", value: averageOccupancy, color: "#3b82f6" },
    { name: "Available", value: 100 - averageOccupancy, color: "#e2e8f0" }
  ];

  return (
    <section className="space-y-6 animate-fade-in">
      <div className="parking-analytics-kpi-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard
          icon={<Map className="h-5 w-5" />}
          label="Total Zones"
          value={overviewLoading ? '—' : formatNumber(totalZones)}
          subValue="Across the City"
        />
        <KPICard
          icon={<Car className="h-5 w-5" />}
          label="Total Slots"
          value={overviewLoading ? '—' : formatNumber(totalSlots)}
          subValue={`Across ${totalZones} Zones`}
        />
        <KPICard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Available Slots"
          value={overviewLoading ? '—' : formatNumber(availableSlots)}
          subValue={totalSlots > 0 ? `${((availableSlots / totalSlots) * 100).toFixed(1)}% of Total` : '—'}
          subValueType="positive"
        />
        <KPICard
          icon={<XCircle className="h-5 w-5" />}
          label="Occupied Slots"
          value={overviewLoading ? '—' : formatNumber(occupiedSlots)}
          subValue={totalSlots > 0 ? `${((occupiedSlots / totalSlots) * 100).toFixed(1)}% of Total` : '—'}
          subValueType="critical"
        />
        <KPICard
          icon={<Activity className="h-5 w-5" />}
          label="Occupancy Rate"
          value={overviewLoading ? '—' : `${averageOccupancyRatePercent.toFixed(1)}%`}
          subValue="Slot-Weighted, City-Wide"
        />
        <KPICard
          icon={<Timer className="h-5 w-5" />}
          label="Daily Turnover"
          value={overviewLoading ? '—' : turnoverRatePerDay.toFixed(1)}
          subValue={`Avg. Over Last ${turnoverWindowDays} Days`}
        />
      </div>

      {children}

      <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] 2xl:grid-cols-[1.5fr_1fr] gap-6 items-stretch smart-analytics-grid">
        {/* Occupancy Trend (%) */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 dark:hover:border-[#00D2FF]/80 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Occupancy Trend (%)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Average slot occupancy rate over time
                </p>
              </div>
            </div>
            <TimeRangeFilter value={occupancyTimeRange} onChange={setOccupancyTimeRange as any} />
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
                    data={occupancyTrendData}
                    margin={{ top: 10, right: 15, left: -5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient
                        id="occupancyGradient"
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
                      dataKey="occupancy"
                      name="Average Occupancy"
                      stroke="#08B7C2"
                      strokeWidth={2.5}
                      fill="url(#occupancyGradient)"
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

        {/* Parking Availability Distribution */}
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 dark:hover:border-[#00D2FF]/80 transition-all duration-200 flex flex-col h-full">
          <div className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
                <Map className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#0E7390] dark:text-slate-100 m-0">
                  Parking Availability Distribution
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] m-0">
                  Parking zones categorized by availability
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center overflow-visible">
            <div className="min-h-[230px] w-full mt-1 flex items-center justify-center">
              <DonutChart
                data={liveAvailabilityDistribution}
                total={totalDistribution}
                centerLabel={distributionLoading ? 'Loading…' : 'Total Zones'}
                unit="Zones"
              />
            </div>
          </div>
        </div>

        {/* <Card className="flex flex-col shadow-sm border-border/50 h-full">
          <CardHeader className="pb-2">
            <CardTitle className="app-card-title font-semibold flex items-center gap-2">
              <Timer className="h-5 w-5 text-primary" />
              Average Occupancy
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 pb-4 flex flex-col justify-center">
            <div className="h-[220px] w-full mt-2 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gaugeData}
                    cx="50%"
                    cy="50%"
                    innerRadius="75%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={450}
                    dataKey="value"
                    stroke="none"
                    cornerRadius={4}
                  >
                    {gaugeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="app-kpi-value xl:app-kpi-value text-foreground tracking-tighter">
                  {avgOccupancyLoading ? '—' : `${averageOccupancy.toFixed(1)}%`}
                </span>
                <span className="app-metadata-text font-medium text-muted-foreground mt-1 text-center px-2">
                  {avgOccupancyLoading ? 'Loading…' : 'Overall Occupancy Rate'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card> */}
      </div>
    </section>
  );
};

export default SmartParkingAnalytics;