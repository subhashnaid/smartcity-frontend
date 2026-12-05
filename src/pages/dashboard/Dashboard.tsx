import React, { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Activity,
  Wifi,
  AlertTriangle,
  Database,
  Droplets,
  Car,
  Trash2,
  Gauge,
  MapPin,
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
  Wind,
  LayoutGrid,
  Sparkles,
  Layers,
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  Monitor,
  CheckCircle2,
  ChevronRight,
  Link2,
  Bell,
  BarChart2,
  Check,
} from 'lucide-react';
import { useNavigate } from "react-router-dom";
import { cn } from '@/lib/utils';
import { createDashboardWs } from '@/lib/websocket/dashboard';
import { useWg01Kpis } from '@/hooks/useWg01Data';
import { useWg03Kpis } from '@/hooks/useWg03Data';
import {
  fetchCurrentWeather,
  fetchAirPollution,
  WeatherData,
  AirQualityData,
} from '@/lib/api/openWeatherApi';
import { fetchDrainConditionPriorities } from '@/lib/api/drainageApi';

type DashboardSection = 'all' | 'metrics' | 'systems' | 'ai';

function useDashboardWs<T>(path: string, defaultValue: T): T {
  const [data, setData] = useState<T>(defaultValue);

  useEffect(() => {
    const manager = createDashboardWs<T>(path, {
      onMessage: (parsed) => setData(parsed),
      onError: () => {
        // Suppress noisy console error when remote WebSocket server is unavailable
      },
      onClose: () => { },
      onOpen: () => { }
    });

    return () => {
      manager.disconnect();
    };
  }, [path]);

  return data;
}

interface SystemStatus {
  total: number;
  online: number;
  offline: number;
  not_connected: number;
}
interface WaterTankStatus extends SystemStatus {
  normal: number;
  low: number;
  critical: number;
}
interface DrainageStatus extends SystemStatus {
  normal: number;
  high: number;
  critical: number;
}
interface SewerageStatus extends SystemStatus {
  normal: number;
  warning: number;
  critical: number;
  blocked: number;
}
interface BinStatus extends SystemStatus {
  normal: number;
  need_collection: number;
  overflow: number;
}
interface ParkingStatus {
  total: number;
  occupied: number;
  available: number;
  reserved: number;
}
interface AlertStatus {
  active_alerts: number;
  change_from_yesterday: string;
  change_type: string;
}
interface DataPoints {
  data_points: string;
  raw_count: number;
  description: string;
}
interface DeviceHealth {
  total: number;
  healthy: number;
  overheating: number;
  low_battery: number;
  value: string;
  status: string;
  description: string;
}
interface GatewayStatus {
  total_networks: number;
  total_gateways: number;
  online: number;
  offline: number;
  never_seen: number;
}


const DEFAULT_SYSTEM: SystemStatus = { total: 0, online: 0, offline: 0, not_connected: 0 };
const DEFAULT_WATER_TANKS: WaterTankStatus = { ...DEFAULT_SYSTEM, total: 16, online: 16, normal: 11, low: 1, critical: 4, not_connected: 0 };
const DEFAULT_DRAINAGE: DrainageStatus = { ...DEFAULT_SYSTEM, total: 46, online: 46, normal: 45, high: 0, critical: 1, offline: 0 };
const DEFAULT_SEWERAGE: SewerageStatus = { ...DEFAULT_SYSTEM, total: 0, online: 0, normal: 0, warning: 0, critical: 0, blocked: 0 };
const DEFAULT_BINS: BinStatus = { ...DEFAULT_SYSTEM, total: 44, online: 44, normal: 44, need_collection: 0, overflow: 0, not_connected: 0 };
const DEFAULT_PARKING: ParkingStatus = { total: 100, occupied: 0, available: 100, reserved: 0 };

interface StatusSegment {
  value: number;
  color: string;
  label: string;
}

/**
 * Calculates a dynamic multi-segment circular conic-gradient for the Donut Gauge / Pie Gauge.
 */
function getStatusGaugeConic(segments: StatusSegment[], totalCount?: number): string {
  const sum = segments.reduce((acc, s) => acc + (s.value > 0 ? s.value : 0), 0);
  const total = (totalCount !== undefined && totalCount > 0) ? Math.max(totalCount, sum) : sum;

  if (total <= 0) {
    return 'conic-gradient(#E2E8F0 0% 100%)';
  }

  let accumulatedPct = 0;
  const stops: string[] = [];

  segments.forEach((seg) => {
    const val = seg.value > 0 ? seg.value : 0;
    if (val > 0) {
      const pct = (val / total) * 100;
      const start = accumulatedPct;
      const end = accumulatedPct + pct;
      accumulatedPct = end;
      stops.push(`${seg.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`);
    }
  });

  if (accumulatedPct < 99.99) {
    stops.push(`#E2E8F0 ${accumulatedPct.toFixed(2)}% 100%`);
  }

  if (stops.length === 0) {
    return 'conic-gradient(#E2E8F0 0% 100%)';
  }

  return `conic-gradient(${stops.join(', ')})`;
}

/**
 * Generates an accessible hover title and tooltip for the Donut Gauge showing exact values and percentages.
 */
function getStatusGaugeTitle(systemName: string, segments: StatusSegment[], totalCount?: number): string {
  const sum = segments.reduce((acc, s) => acc + (s.value > 0 ? s.value : 0), 0);
  const total = (totalCount !== undefined && totalCount > 0) ? Math.max(totalCount, sum) : sum;

  if (total <= 0) {
    return `${systemName} Status Gauge: No data`;
  }

  const breakdown = segments
    .map((s) => {
      const val = s.value > 0 ? s.value : 0;
      const pct = ((val / total) * 100).toFixed(1);
      return `${val} ${s.label} (${pct}%)`;
    })
    .join(', ');

  return `${systemName} Status Gauge: ${breakdown}`;
}

const DEFAULT_ALERTS: AlertStatus = { active_alerts: 0, change_from_yesterday: '—', change_type: 'neutral' };
const DEFAULT_DATA: DataPoints = { data_points: '—', raw_count: 0, description: 'Loading...' };
const DEFAULT_HEALTH: DeviceHealth = {
  total: 0,
  healthy: 0,
  overheating: 0,
  low_battery: 0,
  value: '—/—',
  status: 'online',
  description: 'Loading...',
};
const DEFAULT_GATEWAYS: GatewayStatus = { total_networks: 0, total_gateways: 0, online: 0, offline: 0, never_seen: 0 };

// ── Reusable Inline Tailwind Style Constants ──
const kpiCardBase = "relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-[18px] p-3.5 sm:p-4 min-h-[200px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200 group cursor-pointer";

// ── 5 Core Metrics Cards ──
const metricCardDevices = kpiCardBase;
const metricCardGateways = kpiCardBase;
const metricCardAlerts = cn(
  kpiCardBase,
  "border-t-rose-500/80 hover:border-t-rose-600 dark:border-rose-500/60 dark:border-t-rose-500/80 dark:shadow-[0_0_16px_rgba(244,63,94,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-rose-400 dark:hover:shadow-[0_0_22px_rgba(244,63,94,0.35)]"
);
const metricCardDataPoints = kpiCardBase;
const metricCardHealth = kpiCardBase;

// ── 4 Smart Systems Cards (Clean Light Theme & Midnight Cyber Dark Theme) ──
const systemCardBase = "relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-slate-200/90 dark:border dark:border-[#0096C7]/50 dark:border-t-2 dark:border-t-[#00A3FF] rounded-[18px] p-3.5 sm:p-4 min-h-[200px] flex flex-col justify-between shadow-[0_2px_8px_-2px_rgba(0,0,0,0.04)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 hover:shadow-[0_8px_20px_-2px_rgba(8,183,194,0.14)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200 group cursor-pointer";
const systemCardWaterTank = systemCardBase;
const systemCardSmartBins = systemCardBase;
const systemCardDrainage = systemCardBase;
const systemCardParking = systemCardBase;

const kpiTitle = "m-0 font-bold text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white truncate";
const kpiValue = "m-0 font-extrabold text-[1.85rem] tracking-tight text-[#0F172A] dark:text-white my-1 leading-tight";
const kpiSubtext = "text-xs font-semibold text-[#334155] dark:text-[#8EA3BE] pt-2 mt-auto leading-tight m-0 whitespace-nowrap truncate";

const kpiRow = "flex items-center justify-between gap-2 py-0.5 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-[#8EA3BE]";
const kpiLabelGroup = "flex items-center gap-2 min-w-0 flex-1 truncate";
const kpiLabelText = "truncate text-xs sm:text-[13px] font-medium text-slate-700 dark:text-[#8EA3BE]";
const kpiValText = "font-bold tabular-nums text-xs sm:text-[13px] text-slate-900 dark:text-white shrink-0 text-right";

const dotBase = "w-[7.5px] h-[7.5px] rounded-full shrink-0 shadow-[0_0_0_1.5px_rgba(255,255,255,0.85)] dark:shadow-[0_0_0_1px_rgba(0,0,0,0.5)]";
const dotActive = cn(dotBase, "bg-[#22c55e] dark:bg-[#00E676] dark:shadow-[0_0_8px_#00E676]");
const dotInactive = cn(dotBase, "bg-[#f59e0b] dark:bg-[#FF9100] dark:shadow-[0_0_8px_#FF9100]");
const dotOffline = cn(dotBase, "bg-[#F87171] dark:bg-[#F87171] dark:shadow-[0_0_8px_#F87171]");
const dotReview = cn(dotBase, "bg-[#3b82f6] dark:bg-[#00B0FF] dark:shadow-[0_0_8px_#00B0FF]");
const dotReserved = cn(dotBase, "bg-[#94a3b8] dark:bg-[#64748b]");

const donutGaugeClass = "w-[42px] h-[42px] sm:w-[46px] sm:h-[46px] rounded-full shrink-0 relative flex items-center justify-center after:content-[''] after:w-[28px] after:h-[28px] sm:after:w-[32px] sm:after:h-[32px] after:rounded-full after:bg-white dark:after:bg-[#041426] after:absolute after:inset-1/2 after:-translate-x-1/2 after:-translate-y-1/2 shadow-xs";

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<DashboardSection>('all');
  const [locationName, setLocationName] = useState<string>(() => {
    return sessionStorage.getItem('dashboard_detected_location') || 'Detecting...';
  });

  // Environmental coordinates (reused for Mapbox, Weather, and Air Quality) — Mangalagiri-Tadepalli
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 16.4456, lng: 80.5852 });

  const [weatherState, setWeatherState] = useState<{
    loading: boolean;
    error: string | null;
    data: WeatherData | null;
  }>({
    loading: true,
    error: null,
    data: null,
  });

  const [airQualityState, setAirQualityState] = useState<{
    loading: boolean;
    error: string | null;
    data: AirQualityData | null;
  }>({
    loading: true,
    error: null,
    data: null,
  });

  useEffect(() => {
    let isMounted = true;
    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

    const fetchMapboxLocation = async (lng: number, lat: number) => {
      if (isMounted) {
        setCoords({ lat, lng });
      }
      if (!mapboxToken) return;
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxToken}&types=place,locality`
        );
        if (!response.ok) throw new Error('Geocoding request failed');
        const data = await response.json();
        if (!isMounted) return;

        const placeFeature = data.features?.find((f: { place_type?: string[]; text?: string; place_name?: string }) => f.place_type?.includes('place')) || data.features?.[0];
        const detectedName = placeFeature?.text || (placeFeature?.place_name ? placeFeature.place_name.split(',')[0].trim() : '');
        if (detectedName) {
          setLocationName(detectedName);
          sessionStorage.setItem('dashboard_detected_location', detectedName);
        }
      } catch (err) {
        console.warn('Mapbox location detection fallback:', err);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchMapboxLocation(position.coords.longitude, position.coords.latitude);
        },
        () => {
          fetchMapboxLocation(80.5852, 16.4456);
        },
        { timeout: 8000 }
      );
    } else {
      fetchMapboxLocation(80.5852, 16.4456);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Weather and Air Pollution independently every 10 minutes
  useEffect(() => {
    let isMounted = true;

    const loadWeather = async () => {
      try {
        const data = await fetchCurrentWeather(coords.lat, coords.lng);
        if (isMounted) {
          setWeatherState({ loading: false, error: null, data });
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = (err as Error)?.message === 'OPENWEATHER_API_KEY_MISSING' ? 'Set API Key' : 'Unavailable';
          setWeatherState({ loading: false, error: msg, data: null });
        }
      }
    };

    const loadAirQuality = async () => {
      try {
        const data = await fetchAirPollution(coords.lat, coords.lng);
        if (isMounted) {
          setAirQualityState({ loading: false, error: null, data });
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = (err as Error)?.message === 'OPENWEATHER_API_KEY_MISSING' ? 'Set API Key' : 'Unavailable';
          setAirQualityState({ loading: false, error: msg, data: null });
        }
      }
    };

    loadWeather();
    loadAirQuality();

    const refreshInterval = setInterval(() => {
      loadWeather();
      loadAirQuality();
    }, 10 * 60 * 1000);

    return () => {
      isMounted = false;
      clearInterval(refreshInterval);
    };
  }, [coords.lat, coords.lng]);

  const renderWeatherIcon = (conditionKey?: WeatherData['conditionKey']) => {
    switch (conditionKey) {
      case 'clear':
        return <Sun className="w-4.5 h-4.5 text-[#F59E0B] shrink-0" strokeWidth={2.3} />;
      case 'clouds':
        return <CloudSun className="w-4.5 h-4.5 text-[#F59E0B] shrink-0" strokeWidth={2.3} />;
      case 'rain':
      case 'drizzle':
        return <CloudRain className="w-4.5 h-4.5 text-sky-500 dark:text-sky-300 shrink-0" strokeWidth={2.3} />;
      case 'thunderstorm':
        return <CloudLightning className="w-4.5 h-4.5 text-purple-500 dark:text-purple-300 shrink-0" strokeWidth={2.3} />;
      case 'snow':
        return <CloudSnow className="w-4.5 h-4.5 text-sky-300 shrink-0" strokeWidth={2.3} />;
      case 'atmosphere':
        return <CloudFog className="w-4.5 h-4.5 text-slate-400 dark:text-slate-200 shrink-0" strokeWidth={2.3} />;
      default:
        return <Sun className="w-4.5 h-4.5 text-[#F59E0B] shrink-0" strokeWidth={2.3} />;
    }
  };

  const waterTanks = useDashboardWs<WaterTankStatus>('/dashboard/water-tanks-status', DEFAULT_WATER_TANKS);
  const drainage = useDashboardWs<DrainageStatus>('/dashboard/drainage-status', DEFAULT_DRAINAGE);
  const sewerage = useDashboardWs<SewerageStatus>('/dashboard/sewerage-status', DEFAULT_SEWERAGE);
  const smartBins = useDashboardWs<BinStatus>('/dashboard/smart-bins-status', DEFAULT_BINS);
  const parking = useDashboardWs<ParkingStatus>('/dashboard/smart-parking-status', DEFAULT_PARKING);
  const wg01KpisQuery = useWg01Kpis();
  const wg03KpisQuery = useWg03Kpis();

  const [drainConditionSummary, setDrainConditionSummary] = useState<{
    total: number;
    normal: number;
    warning: number;
    critical: number;
    suspectedBlockages: number;
  }>({
    total: 0,
    normal: 0,
    warning: 0,
    critical: 0,
    suspectedBlockages: 0,
  });

  useEffect(() => {
    let cancelled = false;
    fetchDrainConditionPriorities('Mangalagiri-Tadepalli')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.overview) return;
        const ov = data.overview;
        setDrainConditionSummary({
          total: Number(ov.total_drains || 0),
          normal: Number(ov.normal_count || 0),
          warning: Number(ov.warning_count || 0),
          critical: Number(ov.critical_count || 0),
          suspectedBlockages: Number(ov.suspected_blockages || 0),
        });
      })
      .catch(() => {
        // Keep empty fallback if UF-03 endpoint is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const alerts = useDashboardWs<AlertStatus>('/dashboard/active-alerts-status', DEFAULT_ALERTS);
  const dataPoints = useDashboardWs<DataPoints>('/dashboard/data-points-status', DEFAULT_DATA);
  const deviceHealth = useDashboardWs<DeviceHealth>('/dashboard/device-health-status', DEFAULT_HEALTH);
  const gateways = useDashboardWs<GatewayStatus>('/dashboard/gateways-status', DEFAULT_GATEWAYS);

  const tankValue = waterTanks.total > 0 ? `${waterTanks.online}/${waterTanks.total}` : '—';
  const drainValue = drainage.total > 0 ? `${drainage.online}/${drainage.total}` : '—';
  const binsValue = smartBins.total > 0 ? `${smartBins.online}/${smartBins.total}` : '—';
  const parkingValue = parking.total > 0 ? `${parking.available}/${parking.total}` : '—';
  const parkingDesc = parking.total > 0 ? `${parking.total} slots monitored` : 'Loading...';

  const tankDesc = waterTanks.total > 0 ? `${waterTanks.not_connected} not connected` : 'Loading...';
  const drainDesc = drainage.total > 0 ? `${drainage.offline} offline sensors` : 'Loading...';
  const binsDesc = smartBins.total > 0 ? `${smartBins.not_connected} not connected` : 'Loading...';

  const totalOnline = waterTanks.online + drainage.online + smartBins.online;
  const totalDevices = waterTanks.total + drainage.total + smartBins.total;

  const active = waterTanks.total > 0 ? waterTanks.online + drainage.online + smartBins.normal : 0;
  const inactive = waterTanks.total > 0 ? waterTanks.not_connected + drainage.offline + smartBins.overflow : 0;
  const offline = 0;

  /* ── RENDER COMPONENT: 5 Core Metric Cards ── */
  const renderCoreMetrics = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
      {/* Devices Online */}
      <div
        className={metricCardDevices}
        onClick={() => navigate('/device-management/provisioning')}
        title="Open Device Provisioning"
      >
        {/* Soft corner wash glow */}
        <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-tl from-sky-200/40 via-sky-100/15 to-transparent pointer-events-none blur-xs dark:hidden" />

        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-500 dark:text-sky-400 shadow-[0_0_8px_rgba(0,144,255,0.3)]">
              <Monitor className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <h3 className={kpiTitle}>Devices Online</h3>
          </div>
          <div className="w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-500 dark:text-sky-400 group-hover:bg-sky-100 group-hover:text-sky-600 transition-colors ml-auto shadow-[0_0_8px_rgba(0,144,255,0.3)]">
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>
        <p className={cn(kpiValue, "relative z-10 dark:text-white")}>{totalOnline > 0 ? `${totalOnline}` : '—'}</p>

        <div className="flex flex-col gap-1.5 my-1.5 relative z-10">
          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotActive} />
              <span className={kpiLabelText}>Active</span>
            </div>
            <div className={kpiValText}>{active}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotInactive} />
              <span className={kpiLabelText}>Inactive</span>
            </div>
            <div className={kpiValText}>{inactive}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotOffline} />
              <span className={kpiLabelText}>Offline</span>
            </div>
            <div className={kpiValText}>{offline}</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 mt-auto min-w-0 relative z-10">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <Monitor className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400 shrink-0" />
            <p className={kpiSubtext} title={totalDevices > 0 ? `${totalDevices} total registered` : 'Loading...'}>
              {totalDevices > 0 ? `${totalDevices} total registered` : 'Loading...'}
            </p>
          </div>
          <div className="shrink-0 flex items-center ml-2" aria-hidden="true">
            <svg viewBox="0 0 70 24" className="w-16 h-5 stroke-sky-500 dark:stroke-[#00B0FF] fill-none overflow-visible dark:drop-shadow-[0_0_6px_rgba(0,176,255,0.7)]">
              <path d="M 2 20 L 14 16 L 26 21 L 38 11 L 50 15 L 66 4" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="58,4 66,4 66,12" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Gateways */}
      <div
        className={metricCardGateways}
        onClick={() => navigate('/networks')}
        title="Open Networks"
      >
        {/* Soft corner wash glow */}
        <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-tl from-emerald-200/40 via-emerald-100/15 to-transparent pointer-events-none blur-xs dark:hidden" />

        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 dark:bg-emerald-500/20 dark:border dark:border-emerald-400/40 text-emerald-500 dark:text-emerald-400 shadow-[0_0_8px_rgba(0,229,163,0.3)]">
              <Wifi className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <h3 className={kpiTitle}>Gateways</h3>
          </div>
          <div className="w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 dark:bg-emerald-500/20 dark:border dark:border-emerald-400/40 text-emerald-500 dark:text-emerald-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors ml-auto shadow-[0_0_8px_rgba(0,229,163,0.3)]">
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>
        {gateways.total_gateways > 0 ? (
          <p className={cn(kpiValue, "relative z-10 dark:text-white")}>{gateways.total_gateways}</p>
        ) : (
          <p className={cn(kpiValue, "relative z-10 dark:text-white")}>0</p>
        )}

        <div className="flex flex-col gap-1.5 my-1.5 relative z-10">
          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotActive} />
              <span className={kpiLabelText}>Active</span>
            </div>
            <div className={kpiValText}>{gateways.online}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotInactive} />
              <span className={kpiLabelText}>Inactive</span>
            </div>
            <div className={kpiValText}>{gateways.never_seen}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotOffline} />
              <span className={kpiLabelText}>Offline</span>
            </div>
            <div className={kpiValText}>{gateways.offline}</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 mt-auto min-w-0 relative z-10">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <Link2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
            <p className={kpiSubtext} title={gateways.total_gateways > 0 ? `${gateways.total_networks} networks connected` : 'Connecting to gateways...'}>
              {gateways.total_gateways > 0 ? `${gateways.total_networks} networks connected` : 'Connecting to gateways...'}
            </p>
          </div>
          <div className="shrink-0 flex items-end gap-1 h-4.5 ml-2" aria-hidden="true">
            <span className="w-1 h-1 rounded-t-xs bg-emerald-400/40 dark:bg-[#00E5A3]/40" />
            <span className="w-1 h-1.5 rounded-t-xs bg-emerald-400/50 dark:bg-[#00E5A3]/50" />
            <span className="w-1 h-2 rounded-t-xs bg-emerald-400/60 dark:bg-[#00E5A3]/60" />
            <span className="w-1 h-2.5 rounded-t-xs bg-emerald-400/70 dark:bg-[#00E5A3]/70" />
            <span className="w-1 h-3.5 rounded-t-xs bg-emerald-400 dark:bg-[#00E5A3] dark:shadow-[0_0_6px_#00E5A3]" />
            <span className="w-1 h-4 rounded-t-xs bg-emerald-500 dark:bg-[#00E5A3] dark:shadow-[0_0_6px_#00E5A3]" />
            <span className="w-1 h-4.5 rounded-t-xs bg-emerald-500 dark:bg-[#00E5A3] dark:shadow-[0_0_6px_#00E5A3]" />
          </div>
        </div>
      </div>

      {/* Data Points (24h) */}
      <div
        className={metricCardDataPoints}
        onClick={() => navigate('/analytics')}
        title="Open Analytics"
      >
        {/* Soft corner wash glow */}
        <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-tl from-sky-200/40 via-sky-100/15 to-transparent pointer-events-none blur-xs dark:hidden" />

        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-500 dark:text-sky-400 shadow-[0_0_8px_rgba(0,144,255,0.3)]">
              <Database className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <h3 className={kpiTitle}>Data Points (24h)</h3>
          </div>
          <div className="w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-500 dark:text-sky-400 group-hover:bg-sky-100 group-hover:text-sky-600 transition-colors ml-auto shadow-[0_0_8px_rgba(0,144,255,0.3)]">
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>
        <p className={cn(kpiValue, "relative z-10 dark:text-white")}>{dataPoints.data_points}</p>

        <div className="flex flex-col gap-1.5 my-1.5 relative z-10">
          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotActive} />
              <span className={kpiLabelText}>Healthy</span>
            </div>
            <div className={kpiValText}>{dataPoints.raw_count || 0}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotReview} />
              <span className={kpiLabelText}>Review</span>
            </div>
            <div className={kpiValText}>0</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 mt-auto min-w-0 relative z-10">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <BarChart2 className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400 shrink-0" />
            <p className={kpiSubtext} title={dataPoints.description}>
              {dataPoints.description}
            </p>
          </div>
          <div className="shrink-0 flex items-end gap-1 h-4.5 ml-2" aria-hidden="true">
            <span className="w-1 h-1 rounded-t-xs bg-sky-400/40 dark:bg-[#00B0FF]/40" />
            <span className="w-1 h-1.5 rounded-t-xs bg-sky-400/50 dark:bg-[#00B0FF]/50" />
            <span className="w-1 h-2 rounded-t-xs bg-sky-400/60 dark:bg-[#00B0FF]/60" />
            <span className="w-1 h-2.5 rounded-t-xs bg-sky-400/70 dark:bg-[#00B0FF]/70" />
            <span className="w-1 h-3.5 rounded-t-xs bg-sky-400 dark:bg-[#00B0FF] dark:shadow-[0_0_6px_#00B0FF]" />
            <span className="w-1 h-4 rounded-t-xs bg-sky-500 dark:bg-[#00B0FF] dark:shadow-[0_0_6px_#00B0FF]" />
            <span className="w-1 h-4.5 rounded-t-xs bg-sky-500 dark:bg-[#00B0FF] dark:shadow-[0_0_6px_#00B0FF]" />
          </div>
        </div>
      </div>

      {/* Device Health */}
      <div
        className={metricCardHealth}
        onClick={() => navigate('/device-management/config')}
        title="Open Device Configuration"
      >
        {/* Soft corner wash glow */}
        <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-tl from-teal-200/40 via-teal-100/15 to-transparent pointer-events-none blur-xs dark:hidden" />

        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 dark:bg-teal-500/20 dark:border dark:border-teal-400/40 text-emerald-500 dark:text-teal-400 shadow-[0_0_8px_rgba(0,208,156,0.3)]">
              <CheckCircle2 className="w-4 h-4" strokeWidth={2.4} />
            </div>
            <h3 className={kpiTitle}>Device Health</h3>
          </div>
          <div className="w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 dark:bg-teal-500/20 dark:border dark:border-teal-400/40 text-emerald-500 dark:text-teal-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors ml-auto shadow-[0_0_8px_rgba(0,208,156,0.3)]">
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>
        <p className={cn(kpiValue, "relative z-10 dark:text-white")}>{deviceHealth.value}</p>

        <div className="flex flex-col gap-1.5 my-1.5 relative z-10">
          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotActive} />
              <span className={kpiLabelText}>Healthy</span>
            </div>
            <div className={kpiValText}>{deviceHealth.healthy}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotInactive} />
              <span className={kpiLabelText}>Overheating</span>
            </div>
            <div className={kpiValText}>{deviceHealth.overheating}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotOffline} />
              <span className={kpiLabelText}>Low battery</span>
            </div>
            <div className={kpiValText}>{deviceHealth.low_battery}</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 mt-auto min-w-0 relative z-10">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-teal-400 shrink-0" />
            <p className={kpiSubtext} title={deviceHealth.description}>
              {deviceHealth.description}
            </p>
          </div>
          <div className="shrink-0 relative w-12 h-6 flex items-end justify-center ml-2" aria-hidden="true">
            <svg viewBox="0 0 44 24" className="w-12 h-6 overflow-visible">
              <path
                d="M 4 22 A 18 18 0 0 1 40 22"
                fill="none"
                stroke="#10B981"
                className="dark:stroke-[#00D09C] dark:drop-shadow-[0_0_6px_#00D09C]"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-[#00D09C] absolute bottom-0.5" strokeWidth={2.4} />
          </div>
        </div>
      </div>

      {/* Active Alerts */}
      <div
        className={metricCardAlerts}
        onClick={() => navigate('/alerts')}
        title="Open Active Alerts"
      >
        {/* Soft corner wash glow */}
        <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-tl from-rose-100/30 via-rose-50/10 to-transparent pointer-events-none blur-xs dark:hidden" />

        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-rose-50 dark:bg-rose-500/20 dark:border dark:border-rose-400/40 text-rose-500 dark:text-rose-400 shadow-[0_0_8px_rgba(255,45,85,0.2)]">
              <AlertTriangle className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <h3 className={kpiTitle}>Active Alerts</h3>
          </div>
          <div className="w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 bg-rose-50 dark:bg-rose-500/20 dark:border dark:border-rose-400/40 text-rose-500 dark:text-rose-400 group-hover:bg-rose-100 group-hover:text-rose-600 transition-colors ml-auto shadow-[0_0_8px_rgba(255,45,85,0.2)]">
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>
        <p className={cn(
          kpiValue,
          "relative z-10",
          alerts.active_alerts > 0 ? "text-rose-600/90 dark:text-rose-400/90" : "text-[#0F172A] dark:text-white"
        )}>{`${alerts.active_alerts}`}</p>

        <div className="flex flex-col gap-1.5 my-1.5 relative z-10">
          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotOffline} />
              <span className={kpiLabelText}>Critical</span>
            </div>
            <div className={kpiValText}>{alerts.active_alerts}</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotInactive} />
              <span className={kpiLabelText}>Warning</span>
            </div>
            <div className={kpiValText}>0</div>
          </div>

          <div className={kpiRow}>
            <div className={kpiLabelGroup}>
              <div className={dotActive} />
              <span className={kpiLabelText}>Healthy</span>
            </div>
            <div className={kpiValText}>0</div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 mt-auto min-w-0 relative z-10">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <Bell className="w-3.5 h-3.5 text-rose-500/80 dark:text-rose-400/80 shrink-0" />
            <p className={kpiSubtext} title={alerts.change_from_yesterday}>
              {alerts.change_from_yesterday}
            </p>
          </div>
          <div className="shrink-0 flex items-end gap-1 h-4.5 ml-2" aria-hidden="true">
            <span className="w-1 h-1 rounded-t-xs bg-rose-400/40 dark:bg-rose-400/30" />
            <span className="w-1 h-1.5 rounded-t-xs bg-rose-400/50 dark:bg-rose-400/40" />
            <span className="w-1 h-2 rounded-t-xs bg-rose-400/60 dark:bg-rose-400/50" />
            <span className="w-1 h-2.5 rounded-t-xs bg-rose-400/70 dark:bg-rose-400/60" />
            <span className="w-1 h-3.5 rounded-t-xs bg-rose-400 dark:bg-rose-400" />
            <span className="w-1 h-4 rounded-t-xs bg-rose-500/90 dark:bg-rose-400" />
            <span className="w-1 h-4.5 rounded-t-xs bg-rose-500/90 dark:bg-rose-400" />
          </div>
        </div>
      </div>
    </div>
  );

  /* ── RENDER COMPONENT: 4 Smart System Summary Cards ── */
  const renderSmartSystems = () => {
    // Dynamic segments for Water Tanks (Normal: green, Low: amber, Critical: red)
    const waterSegments: StatusSegment[] = [
      { value: waterTanks.total > 0 ? waterTanks.normal : 0, color: '#22C55E', label: 'Normal Level' },
      { value: waterTanks.total > 0 ? waterTanks.low : 0, color: '#F59E0B', label: 'Low level' },
      { value: waterTanks.total > 0 ? waterTanks.critical : 0, color: '#EF4444', label: 'Critical level' },
    ];
    const waterGaugeStyle = { background: getStatusGaugeConic(waterSegments, waterTanks.total) };
    const waterGaugeTitle = getStatusGaugeTitle('Water Tanks', waterSegments, waterTanks.total);

    // Dynamic segments for Smart Bins (Normal: green, Need collection: amber, Overflow: red)
    const binsSegments: StatusSegment[] = [
      { value: smartBins.total > 0 ? smartBins.normal : 0, color: '#22C55E', label: 'Normal' },
      { value: smartBins.total > 0 ? (smartBins.need_collection ?? smartBins.not_connected ?? 0) : 0, color: '#F59E0B', label: 'Need collection' },
      { value: smartBins.total > 0 ? smartBins.overflow : 0, color: '#EF4444', label: 'Overflow' },
    ];
    const binsGaugeStyle = { background: getStatusGaugeConic(binsSegments, smartBins.total) };
    const binsGaugeTitle = getStatusGaugeTitle('Smart Bins', binsSegments, smartBins.total);

    // Dynamic segments for Drainage (Normal Flow: green, High Flow: amber, Critical Flow: red)
    const drainSegments: StatusSegment[] = [
      { value: drainage.total > 0 ? drainage.normal : 0, color: '#22C55E', label: 'Normal Flow' },
      { value: drainage.total > 0 ? drainage.high : 0, color: '#F59E0B', label: 'High Flow' },
      { value: drainage.total > 0 ? drainage.critical : 0, color: '#EF4444', label: 'Critical Flow' },
    ];
    const drainGaugeStyle = { background: getStatusGaugeConic(drainSegments, drainage.total) };
    const drainGaugeTitle = getStatusGaugeTitle('Drainage', drainSegments, drainage.total);

    // Dynamic segments for Smart Parking (Available: green, Occupied: amber, Reserved: gray)
    const parkingSegments: StatusSegment[] = [
      { value: parking.total > 0 ? parking.available : 0, color: '#22C55E', label: 'Available' },
      { value: parking.total > 0 ? parking.occupied : 0, color: '#F59E0B', label: 'Occupied' },
      { value: parking.total > 0 ? parking.reserved : 0, color: '#94A3B8', label: 'Reserved' },
    ];
    const parkingGaugeStyle = { background: getStatusGaugeConic(parkingSegments, parking.total) };
    const parkingGaugeTitle = getStatusGaugeTitle('Smart Parking', parkingSegments, parking.total);

    // Dynamic segments for Drain Condition (Normal: green, Warning: amber, Critical: red)
    const drainCondSegments: StatusSegment[] = [
      { value: drainConditionSummary.normal, color: '#22C55E', label: 'Normal' },
      { value: drainConditionSummary.warning, color: '#F59E0B', label: 'Warning' },
      { value: drainConditionSummary.critical, color: '#EF4444', label: 'Critical' },
    ];
    const drainCondGaugeStyle = { background: getStatusGaugeConic(drainCondSegments, drainConditionSummary.total) };
    const drainCondGaugeTitle = getStatusGaugeTitle('Drain Condition', drainCondSegments, drainConditionSummary.total);
    const drainCondValue = drainConditionSummary.total > 0 ? `${drainConditionSummary.total}` : '—';
    const drainCondDesc =
      drainConditionSummary.total > 0
        ? `${drainConditionSummary.suspectedBlockages} suspected blockages`
        : 'Blockage & silt monitoring';

    // Dynamic segments for Sewerage Monitoring (Normal: green, Warning: amber, Critical: red)
    const sewerSegments: StatusSegment[] = [
      { value: sewerage.total > 0 ? sewerage.normal : 0, color: '#22C55E', label: 'Normal' },
      { value: sewerage.total > 0 ? sewerage.warning : 0, color: '#F59E0B', label: 'Warning' },
      { value: sewerage.total > 0 ? sewerage.critical : 0, color: '#EF4444', label: 'Critical' },
    ];
    const sewerGaugeStyle = { background: getStatusGaugeConic(sewerSegments, sewerage.total) };
    const sewerGaugeTitle = getStatusGaugeTitle('Sewerage', sewerSegments, sewerage.total);
    const sewerValue = sewerage.total > 0 ? `${sewerage.online}/${sewerage.total}` : '—';
    const sewerDesc =
      sewerage.total > 0
        ? `${sewerage.blocked} suspected blockages`
        : 'Manhole & overflow monitoring';

    const wg01Kpis = wg01KpisQuery.data;
    const wg01Met = wg01Kpis?.wards_meeting_lpcd.met ?? 0;
    const wg01TotalWards = wg01Kpis?.wards_meeting_lpcd.total ?? 0;
    const wg01Below = Math.max(0, wg01TotalWards - wg01Met);
    const waterSupplySegments: StatusSegment[] = [
      { value: wg01Met, color: '#22C55E', label: 'Norm ≥ 135L' },
      { value: wg01Below, color: '#F59E0B', label: 'Below Norm' },
    ];
    const waterSupplyGaugeStyle = { background: getStatusGaugeConic(waterSupplySegments, wg01TotalWards) };
    const waterSupplyGaugeTitle = getStatusGaugeTitle('Water Supply', waterSupplySegments, wg01TotalWards);
    const waterSupplyValue = wg01Kpis ? `${wg01Met}/${wg01TotalWards}` : '—';
    const waterSupplyDesc =
      wg01Kpis?.city_lpcd.value != null
        ? `City avg ${wg01Kpis.city_lpcd.value.toFixed(1)} L/day`
        : '64-ward supply monitoring';

    const wg03Kpis = wg03KpisQuery.data;
    const wg03Total = wg03Kpis?.total_complaints ?? 0;
    const wg03Resolved = wg03Kpis?.resolved_complaints ?? 0;
    const wg03Open = wg03Kpis?.open_complaints ?? 0;
    const grievanceSegments: StatusSegment[] = [
      { value: wg03Resolved, color: '#22C55E', label: 'Resolved' },
      { value: wg03Open, color: '#F59E0B', label: 'Open Tickets' },
    ];
    const grievanceGaugeStyle = { background: getStatusGaugeConic(grievanceSegments, wg03Total) };
    const grievanceGaugeTitle = getStatusGaugeTitle('Water Grievances', grievanceSegments, wg03Total);
    const grievanceValue = wg03Kpis ? `${wg03Total}` : '—';
    const grievanceDesc = wg03Kpis
      ? `${wg03Kpis.health_risk_clusters} health risk · ${wg03Kpis.critical_or_high_alerts} high alerts`
      : 'Repeated complaint clusters';

    return (
      <div className="space-y-3">
        <div className="pb-1">
          <h2 className="text-base sm:text-lg font-bold text-[#0B192C] dark:text-white tracking-tight whitespace-nowrap">
            Smart Systems Status
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {/* Water Tanks */}
          <div
            onClick={() => navigate('/water-tank')}
            className={systemCardWaterTank}
            title="Open Water Tank Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              {/* Left Side: Illustrative Graphic */}
              {/* Light theme: 3D sticker icon */}
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/water-tank.png?v=v2"
                  alt="Water Tanks"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              {/* Dark theme: Scenic card with ambient glow and glass highlight layer */}
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-sky-400/50 shadow-[0_0_14px_rgba(14,165,233,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#0a2738] to-[#04121a] group-hover:border-sky-400/80 group-hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-water-tank.png"
                  alt="Water Tanks"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                {/* Specular & Ambient Highlight Layer */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-sky-950/70 via-transparent to-sky-300/20" />
                {/* Inner Crisp Rim Highlight */}
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              {/* Right Side: Text & Gauge/Checkmark */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Water Tanks
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {tankValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={waterGaugeStyle}
                    role="img"
                    aria-label="Water Tanks Status Gauge"
                    title={waterGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Normal Level</span>
                    </div>
                    <span className={kpiValText}>{waterTanks.total > 0 ? waterTanks.normal : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Low level</span>
                    </div>
                    <span className={kpiValText}>{waterTanks.total > 0 ? waterTanks.low : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotOffline} />
                      <span className={kpiLabelText}>Critical level</span>
                    </div>
                    <span className={kpiValText}>{waterTanks.total > 0 ? waterTanks.critical : 0}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{tankDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Smart Bins */}
          <div
            onClick={() => navigate('/bin-system')}
            className={systemCardSmartBins}
            title="Open Smart Bin Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              {/* Left Side: Illustrative Graphic */}
              {/* Light theme: 3D sticker icon */}
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/smart-bin.png?v=v2"
                  alt="Smart Bins"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              {/* Dark theme: Scenic card with ambient glow and glass highlight layer matching Water Tank */}
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-sky-400/50 shadow-[0_0_14px_rgba(14,165,233,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#0a2738] to-[#04121a] group-hover:border-sky-400/80 group-hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-smart-bin.png"
                  alt="Smart Bins"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                {/* Specular & Ambient Highlight Layer */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-sky-950/70 via-transparent to-sky-300/20" />
                {/* Inner Crisp Rim Highlight */}
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              {/* Right Side: Text & Gauge/Checkmark */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Smart Bins
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {binsValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={binsGaugeStyle}
                    role="img"
                    aria-label="Smart Bins Status Gauge"
                    title={binsGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Normal</span>
                    </div>
                    <span className={kpiValText}>{smartBins.total > 0 ? smartBins.normal : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Need collection</span>
                    </div>
                    <span className={kpiValText}>{smartBins.total > 0 ? (smartBins.need_collection ?? smartBins.not_connected ?? 0) : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotOffline} />
                      <span className={kpiLabelText}>Overflow</span>
                    </div>
                    <span className={kpiValText}>{smartBins.total > 0 ? smartBins.overflow : 0}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{binsDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Drainage */}
          <div
            onClick={() => navigate('/drainage')}
            className={systemCardDrainage}
            title="Open Drainage Monitoring Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              {/* Left Side: Illustrative Graphic */}
              {/* Light theme: 3D sticker icon */}
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/drainage.png?v=v2"
                  alt="Drainage"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              {/* Dark theme: Scenic card with ambient glow and glass highlight layer */}
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-cyan-400/50 shadow-[0_0_14px_rgba(8,183,194,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#062a32] to-[#021317] group-hover:border-cyan-400/80 group-hover:shadow-[0_0_20px_rgba(8,183,194,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-drainage.png"
                  alt="Drainage"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                {/* Specular & Ambient Highlight Layer */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-cyan-950/70 via-transparent to-cyan-300/20" />
                {/* Inner Crisp Rim Highlight */}
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              {/* Right Side: Text & Gauge/Checkmark */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Drainage
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.65rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {drainValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={drainGaugeStyle}
                    role="img"
                    aria-label="Drainage Status Gauge"
                    title={drainGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Normal Flow</span>
                    </div>
                    <span className={kpiValText}>{drainage.total > 0 ? drainage.normal : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>High Flow</span>
                    </div>
                    <span className={kpiValText}>{drainage.total > 0 ? drainage.high : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotOffline} />
                      <span className={kpiLabelText}>Critical Flow</span>
                    </div>
                    <span className={kpiValText}>{drainage.total > 0 ? drainage.critical : 0}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{drainDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Drain Condition */}
          <div
            onClick={() => navigate('/drain-condition')}
            className={systemCardDrainage}
            title="Open Drain Condition Monitoring Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              {/* Left Side: Illustrative Graphic */}
              {/* Light theme: 3D sticker icon */}
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/drain-condition.png"
                  alt="Drain Condition"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              {/* Dark theme: Scenic card with ambient glow and glass highlight layer */}
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-cyan-400/50 shadow-[0_0_14px_rgba(8,183,194,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#062a32] to-[#021317] group-hover:border-cyan-400/80 group-hover:shadow-[0_0_20px_rgba(8,183,194,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-drain-condition.png"
                  alt="Drain Condition"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                {/* Specular & Ambient Highlight Layer */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-cyan-950/70 via-transparent to-cyan-300/20" />
                {/* Inner Crisp Rim Highlight */}
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Drain Condition
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {drainCondValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={drainCondGaugeStyle}
                    role="img"
                    aria-label="Drain Condition Status Gauge"
                    title={drainCondGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Normal</span>
                    </div>
                    <span className={kpiValText}>{drainConditionSummary.normal}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Warning</span>
                    </div>
                    <span className={kpiValText}>{drainConditionSummary.warning}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotOffline} />
                      <span className={kpiLabelText}>Critical</span>
                    </div>
                    <span className={kpiValText}>{drainConditionSummary.critical}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{drainCondDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Sewerage Monitoring */}
          <div
            onClick={() => navigate('/sewerage')}
            className={systemCardDrainage}
            title="Open Sewerage Monitoring Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              {/* Left Side: Illustrative Graphic */}
              {/* Light theme: 3D sticker icon */}
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/sewerage.png"
                  alt="Sewerage"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              {/* Dark theme: Scenic card with ambient glow and glass highlight layer */}
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-cyan-400/50 shadow-[0_0_14px_rgba(8,183,194,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#062a32] to-[#021317] group-hover:border-cyan-400/80 group-hover:shadow-[0_0_20px_rgba(8,183,194,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-sewerage.png"
                  alt="Sewerage"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                {/* Specular & Ambient Highlight Layer */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-cyan-950/70 via-transparent to-cyan-300/20" />
                {/* Inner Crisp Rim Highlight */}
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Sewerage
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {sewerValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={sewerGaugeStyle}
                    role="img"
                    aria-label="Sewerage Status Gauge"
                    title={sewerGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Normal</span>
                    </div>
                    <span className={kpiValText}>{sewerage.total > 0 ? sewerage.normal : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Warning</span>
                    </div>
                    <span className={kpiValText}>{sewerage.total > 0 ? sewerage.warning : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotOffline} />
                      <span className={kpiLabelText}>Critical</span>
                    </div>
                    <span className={kpiValText}>{sewerage.total > 0 ? sewerage.critical : 0}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{sewerDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Smart Parking */}
          <div
            onClick={() => navigate('/parking')}
            className={systemCardParking}
            title="Open Smart Parking Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              {/* Left Side: Illustrative Graphic */}
              {/* Light theme: 3D sticker icon */}
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/smart-parking.png?v=v2"
                  alt="Smart Parking"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              {/* Dark theme: Scenic card with ambient glow and glass highlight layer */}
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-sky-400/50 shadow-[0_0_14px_rgba(14,165,233,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#0a2738] to-[#04121a] group-hover:border-sky-400/80 group-hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-smart-parking.png"
                  alt="Smart Parking"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                {/* Specular & Ambient Highlight Layer */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-sky-950/70 via-transparent to-sky-300/20" />
                {/* Inner Crisp Rim Highlight */}
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              {/* Right Side: Text & Gauge/Checkmark */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Smart Parking
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {parkingValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={parkingGaugeStyle}
                    role="img"
                    aria-label="Smart Parking Status Gauge"
                    title={parkingGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Available</span>
                    </div>
                    <span className={kpiValText}>{parking.total > 0 ? parking.available : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Occupied</span>
                    </div>
                    <span className={kpiValText}>{parking.total > 0 ? parking.occupied : 0}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotReserved} />
                      <span className={kpiLabelText}>Reserved</span>
                    </div>
                    <span className={kpiValText}>{parking.total > 0 ? parking.reserved : 0}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{parkingDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Water Supply */}
          <div
            onClick={() => navigate('/water-governance/wg01')}
            className={systemCardWaterTank}
            title="Open Water Supply Monitoring Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/water-supply.png"
                  alt="Water Supply"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-sky-400/50 shadow-[0_0_14px_rgba(14,165,233,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#0a2738] to-[#04121a] group-hover:border-sky-400/80 group-hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-water-supply.png"
                  alt="Water Supply"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-sky-950/70 via-transparent to-sky-300/20" />
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Water Supply
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {waterSupplyValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={waterSupplyGaugeStyle}
                    role="img"
                    aria-label="Water Supply Status Gauge"
                    title={waterSupplyGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Norm ≥ 135L</span>
                    </div>
                    <span className={kpiValText}>{wg01Met}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Below Norm</span>
                    </div>
                    <span className={kpiValText}>{wg01Below}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className="w-2 h-2 rounded-full bg-[#08B7C2] shrink-0" />
                      <span className={kpiLabelText}>Avg Supply</span>
                    </div>
                    <span className={kpiValText}>
                      {wg01Kpis?.pop_weighted_hours.value != null
                        ? `${wg01Kpis.pop_weighted_hours.value.toFixed(1)}h`
                        : '—'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{waterSupplyDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* Water Grievances */}
          <div
            onClick={() => navigate('/water-governance/wg03')}
            className={systemCardDrainage}
            title="Open Water Grievance & Risk Monitoring Workspace"
          >
            <div className="flex flex-row items-center gap-3 sm:gap-3.5 mb-3 flex-grow">
              <div className="dark:hidden w-[75px] sm:w-[85px] shrink-0 self-stretch flex items-center justify-center">
                <img
                  src="/system-icons/water-grievances.png"
                  alt="Water Grievances"
                  className="w-full h-full max-h-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div className="hidden dark:flex relative w-[68px] sm:w-[74px] shrink-0 self-stretch rounded-xl overflow-hidden border border-cyan-400/50 shadow-[0_0_14px_rgba(8,183,194,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] items-center justify-center bg-gradient-to-b from-[#062a32] to-[#021317] group-hover:border-cyan-400/80 group-hover:shadow-[0_0_20px_rgba(8,183,194,0.5)] transition-all duration-300">
                <img
                  src="/system-icons/dark-water-grievances.png"
                  alt="Water Grievances"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 contrast-[1.05] brightness-[1.03]"
                  loading="lazy"
                />
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-cyan-950/70 via-transparent to-cyan-300/20" />
                <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/15" />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5 font-bold text-[0.92rem] sm:text-[0.95rem] tracking-tight text-[#0E7390] dark:text-white group-hover:text-[#0BB8A1] transition-colors truncate">
                      Water Grievances
                    </h3>
                    <p className="m-0 font-extrabold text-[1.45rem] sm:text-[1.75rem] tracking-tight text-[#0F172A] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)] leading-none my-0.5">
                      {grievanceValue}
                    </p>
                  </div>
                  <div
                    className={donutGaugeClass}
                    style={grievanceGaugeStyle}
                    role="img"
                    aria-label="Water Grievances Status Gauge"
                    title={grievanceGaugeTitle}
                  />
                </div>

                <ul className="list-none p-0 m-0 flex flex-col gap-1 w-full">
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotActive} />
                      <span className={kpiLabelText}>Resolved</span>
                    </div>
                    <span className={kpiValText}>{wg03Resolved}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotInactive} />
                      <span className={kpiLabelText}>Open Tickets</span>
                    </div>
                    <span className={kpiValText}>{wg03Open}</span>
                  </li>
                  <li className={kpiRow}>
                    <div className={kpiLabelGroup}>
                      <span className={dotOffline} />
                      <span className={kpiLabelText}>Risk Alerts</span>
                    </div>
                    <span className={kpiValText}>{wg03Kpis?.open_risk_alerts ?? 0}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80 mt-auto">
              <p className={kpiSubtext}>{grievanceDesc}</p>
              <span className="text-xs sm:text-[13px] font-bold text-[#0E7390] dark:text-[#00D2FF] dark:drop-shadow-[0_0_8px_rgba(0,210,255,0.4)] flex items-center gap-1 group-hover:underline group-hover:text-[#0c627b] dark:group-hover:text-white transition-colors">
                Open Page <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-8 animate-in fade-in duration-300 max-w-[1600px] mx-auto w-full">
      {/* ── TOP HEADER BANNER WITH CITY SKYLINE BACKGROUND ── */}
      <div className="relative rounded-2xl sm:rounded-[24px] overflow-hidden p-3.5 sm:px-5 sm:py-3.5 lg:px-6 lg:py-4 border border-sky-100/90 dark:border-2 dark:border-[#00E5FF] bg-gradient-to-r from-[#F0F7FF] via-[#EAF4FF] to-[#F2F8FF] dark:from-[#031326] dark:via-[#03294C] dark:to-[#031326] shadow-xs dark:shadow-[0_0_28px_rgba(0,229,255,0.42),inset_0_0_20px_rgba(0,210,255,0.12)] shrink-0 min-h-[78px] sm:min-h-[84px] flex items-center">
        {/* Dark Mode Ambient Radial Backlight Glow behind Skyline */}
        <div
          className="hidden dark:block absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_100%_at_50%_50%,rgba(0,180,240,0.22)_0%,rgba(3,41,76,0.35)_55%,transparent_100%)]"
          aria-hidden="true"
        />

        {/* City Skyline Background Graphic */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden flex items-end justify-center"
          aria-hidden="true"
        >
          {/* Light Mode Original Faint Vector Skyline */}
          <img
            src="/skyline-center.png"
            alt=""
            className="dark:hidden w-full max-w-[960px] h-full object-contain object-bottom select-none pointer-events-none opacity-85"
            style={{
              maskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)'
            }}
          />
          {/* Dark Mode Real Photographic Midnight Skyline from User Reference */}
          <img
            src="/skyline-city-clean.png?v=3"
            alt=""
            className="hidden dark:block h-full max-h-[84px] sm:max-h-[90px] w-auto max-w-[800px] object-contain object-bottom select-none pointer-events-none dark:drop-shadow-[0_0_18px_rgba(0,210,255,0.4)] opacity-100"
          />
        </div>

        {/* Content over background */}
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3.5 sm:gap-4 w-full">
          {/* Left Side: Title + Subtitle */}
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold tracking-tight">
              <span className="text-[#0B192C] dark:text-white dark:drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">Dashboard</span>{' '}
              <span className="text-[#0B192C] dark:text-white dark:drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">Overview</span>
            </h1>
            <p className="text-xs sm:text-[13px] font-medium text-slate-500 dark:text-[#A0C4E8] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] leading-tight">
              Real-time monitoring of your smart city infrastructure
            </p>
          </div>

          {/* Right Side: Floating Weather & Air Quality Pill */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 bg-white/95 dark:bg-[#051E38]/90 backdrop-blur-md px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full border border-slate-200/80 dark:border-[#00D2FF]/50 shadow-xs dark:shadow-[0_0_20px_rgba(0,210,255,0.25)] shrink-0 w-full sm:w-auto justify-between sm:justify-start">
            {/* Location */}
            <div className="flex items-center gap-2">
              {/* Light mode bare icon */}
              <MapPin className="dark:hidden w-4.5 h-4.5 text-[#EF4444] shrink-0" strokeWidth={2.3} />
              {/* Dark mode circular cyan badge */}
              <div className="hidden dark:flex w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-full bg-[#00D2FF]/20 border border-[#00D2FF]/50 dark:shadow-[0_0_10px_rgba(0,210,255,0.4)] items-center justify-center shrink-0">
                <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#00F0FF] shrink-0" strokeWidth={2.3} />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] sm:text-[9.5px] font-bold text-slate-400 dark:text-[#7EB2E8] uppercase tracking-wider leading-none mb-0.5">
                  LOCATION
                </span>
                <span className="text-[12.5px] sm:text-[13.5px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-none dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  {locationName}
                </span>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-200 dark:bg-[#1A4578]" />

            {/* Weather */}
            <div className="flex items-center gap-2">
              {renderWeatherIcon(weatherState.data?.conditionKey)}
              <div className="flex flex-col">
                <span className="text-[9px] sm:text-[9.5px] font-bold text-slate-400 dark:text-[#7EB2E8] uppercase tracking-wider leading-none mb-0.5">
                  WEATHER
                </span>
                <span className="text-[12.5px] sm:text-[13.5px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-none dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  {weatherState.loading
                    ? 'Loading...'
                    : weatherState.error
                      ? `--°C • ${weatherState.error}`
                      : `${weatherState.data?.temp}°C • ${weatherState.data?.condition}`}
                </span>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-200 dark:bg-[#1A4578]" />

            {/* Air Quality */}
            <div className="flex items-center gap-2">
              <Wind className="w-4.5 h-4.5 text-[#10B981] dark:text-[#00F5A0] dark:drop-shadow-[0_0_8px_rgba(0,245,160,0.7)] shrink-0" strokeWidth={2.3} />
              <div className="flex flex-col">
                <span className="text-[9px] sm:text-[9.5px] font-bold text-slate-400 dark:text-[#7EB2E8] uppercase tracking-wider leading-none mb-0.5">
                  AIR QUALITY
                </span>
                <span className="text-[12.5px] sm:text-[13.5px] font-extrabold text-slate-800 dark:text-white tracking-tight leading-none dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  {airQualityState.loading
                    ? 'Loading...'
                    : airQualityState.error
                      ? airQualityState.error
                      : `AQI ${airQualityState.data?.aqi} • ${airQualityState.data?.label}`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── CONDITIONAL SECTION RENDERING BASED ON ACTIVE TAB ── */}

      {/* TAB 1: ALL OVERVIEW (The unified executive dashboard) */}
      {activeTab === 'all' && (
        <div className="space-y-6 animate-in fade-in-50 duration-200">
          {renderCoreMetrics()}
          {renderSmartSystems()}
        </div>
      )}

      {/* TAB 2: CORE METRICS & FLEET (Focused telemetry) */}
      {activeTab === 'metrics' && (
        <div className="space-y-4 animate-in fade-in-50 duration-200">
          <div className="flex items-center justify-between pb-1">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground">Core Metrics & Fleet Telemetry</h2>
              <p className="text-xs text-muted-foreground">Fleet connectivity, mesh network gateways, active critical alerts, and edge hardware health</p>
            </div>
          </div>
          {renderCoreMetrics()}
        </div>
      )}

      {/* TAB 3: SMART SYSTEMS STATUS (Summary cards with links to dedicated pages) */}
      {activeTab === 'systems' && (
        <div className="space-y-4 animate-in fade-in-50 duration-200">
          {renderSmartSystems()}
        </div>
      )}

      {/* TAB 4: AI INSIGHTS & PREDICTIONS */}
      {activeTab === 'ai' && (
        <div className="space-y-4 animate-in fade-in-50 duration-200">
        </div>
      )}
    </div>
  );
};

export default Dashboard;
