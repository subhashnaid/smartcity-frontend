import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Droplets, TrendingUp, AlertTriangle, Clock, Gauge, Plus, Edit, Trash2, Shield, BatteryMedium, Thermometer, Repeat, Droplet, MapPin, LayoutGrid, Activity, MoreVertical, Copy, Check, Table as TableIcon, Search } from 'lucide-react';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import SmartSystemFilter from '@/components/SmartSystemFilter';
import { TimeRangeFilter } from '@/components/TimeRangeFilter';
import PageHeader from '@/components/PageHeader';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { WaterTankDialog, TankFormData } from '@/components/WaterTankDialog';
import WaterTankAnalytics from '@/components/WaterTankAnalytics';
import { WaterTankVisualization } from '@/components/WaterTankVisualization';
import { TANKS_BASE_URL } from '@/helper/base_url';
import { subscribeToWaterTanksArea } from '@/lib/websocket/waterTank';
import { WsManager } from '@/lib/websocket/wsManager';
import { createTank, updateTank, deleteTank, sendTankDownlink } from '@/lib/api/waterTanksApi';

// --- 1. TypeScript Interfaces ---

interface Location {
  latitude: number;
  longitude: number;
}

interface RawMetrics {
  distance_cm?: number;
  temperature_celsius: number;
  tilt_tamper: string;
  battery_percent: number;
  device_status: string;
  node_type: string;
  timestamp?: string;
}

interface RealTimeKPIs {
  fill_level_percent: number;
  is_overflow_incident: boolean;
  is_leak_incident: boolean;
}

interface HistoricalKPIs {
  daily_water_consumption_liters: number;
  refill_frequency_per_week: number;
  battery_life_forecast_days: number;
}

interface WaterTankDashboard {
  device_id: string;
  title: string;
  tank_height: number;
  tank_capacity: number;
  city: string;
  area: string;
  location: Location;
  raw_metrics: RawMetrics;
  real_time_kpis: RealTimeKPIs;
  historical_kpis: HistoricalKPIs;
}

interface TankUpdateFormData {
  deviceName: string; // Edited Name
  city: string;
  area: string;
  capacity: number;
  height: number;
  latitude: number;
  longitude: number;
}

interface FrontendTankData {
  id: string;
  name: string; // Used to display the user-defined name
  location: string;
  currentLevel: number;
  capacity: number;
  currentVolume: number;
  status: string;
  lastRefill: string;
  nextMaintenance: string;
  tiltTamper: { status: string };
  overflow: boolean;
  leak: boolean;
  batteryForecast: number;
  temperature: number;
  batteryPercentage: number;
  refillFrequency: number;
  tank_height: number;
  city: string;
  area: string;
  locationObject: Location;
}


// --- 2. API Configuration and Mappers ---

const API_BASE_URL = `${TANKS_BASE_URL}/devices/water-tanks`;

const mapBackendToFrontend = (tank: WaterTankDashboard): FrontendTankData => {
  // ─────────────────────────────────────────────────────────────────────────
  // LIVE CALCULATION: distance_cm to fill level (Safe against null/undefined fields)
  // ─────────────────────────────────────────────────────────────────────────
  const tankHeightCm = tank.tank_height || 0;
  const distanceCm = tank.raw_metrics?.distance_cm;

  let fillLevelPercent: number = 0;
  if (distanceCm != null && tankHeightCm > 0) {
    const rawFill = ((tankHeightCm - distanceCm) / tankHeightCm) * 100;
    fillLevelPercent = parseFloat(Math.min(100, Math.max(0, rawFill)).toFixed(1));
  } else if (tank.real_time_kpis?.fill_level_percent != null) {
    fillLevelPercent = parseFloat(tank.real_time_kpis.fill_level_percent.toFixed(1));
  }

  const capacity = tank.tank_capacity || 0;
  const currentVolume = Math.floor((fillLevelPercent / 100) * capacity);
  const rawTemperature = tank.raw_metrics?.temperature_celsius ?? 0;
  const rawBatteryPercent = tank.raw_metrics?.battery_percent ?? 100;
  const deviceStatus = (tank.raw_metrics?.device_status || 'ONLINE').toUpperCase();
  const tiltTamperStatus = (tank.raw_metrics?.tilt_tamper || 'NORMAL').toUpperCase();
  const batteryForecast = Math.floor(tank.historical_kpis?.battery_life_forecast_days ?? 180);
  const refillFrequency = tank.historical_kpis?.refill_frequency_per_week ?? 0;

  return {
    id: tank.device_id, // This holds the DevEUI
    name: tank.title || tank.device_id, // Map the database 'title' to the frontend 'name'
    location: `${tank.area || ''}, ${tank.city || ''}`,
    currentLevel: fillLevelPercent,
    capacity: capacity,
    currentVolume: currentVolume,
    status: deviceStatus === 'ONLINE' ? 'Online' : 'Disconnected',
    leak: String(tank.real_time_kpis?.is_leak_incident ?? false).toLowerCase() === 'true',
    overflow: fillLevelPercent >= 95,
    tiltTamper: { status: tiltTamperStatus },
    batteryForecast: batteryForecast,
    temperature: parseFloat(rawTemperature.toFixed(1)),
    batteryPercentage: parseFloat(rawBatteryPercent.toFixed(1)),
    lastRefill: 'N/A',
    nextMaintenance: '14 days',
    refillFrequency: refillFrequency,
    tank_height: tankHeightCm,
    city: tank.city || '',
    area: tank.area || '',
    locationObject: tank.location || { latitude: 0, longitude: 0 },
  };
};


// --- 3. Component ---

const WaterTank = () => {
  const location = useLocation();
  const navState = location.state as { selectedCity?: string; selectedArea?: string } | null;

  const [activeSection, setActiveSection] = useState<'all' | 'analytics' | 'tanks' | 'diagnostics'>('all');
  const [selectedCity, setSelectedCity] = useState<string>(navState?.selectedCity || '');
  const [selectedColony, setSelectedColony] = useState<string>(navState?.selectedArea || '');
  const [timeRange, setTimeRange] = useState('24h');
  const [currentPage, setCurrentPage] = useState(1);
  const [tankData, setTankData] = useState<FrontendTankData[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const itemsPerPage = 8;
  const [totalTanks, setTotalTanks] = useState(0);
  const [ws, setWs] = useState<WsManager<any> | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [displayMode, setDisplayMode] = useState<'grid' | 'table'>('grid');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (navState?.selectedCity) {
      setSelectedCity(navState.selectedCity);
      if (navState.selectedArea) {
        setSelectedColony(navState.selectedArea);
      }
    }
  }, [navState]);

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success('Device ID copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- WebSocket ---
  const connectAndSubscribe = useCallback((city: string, area: string, limit: number, offset: number) => {
    const manager = subscribeToWaterTanksArea<{ data: WaterTankDashboard[], total: number }>(city, area, limit, offset, {
      onMessage: (parsed) => {
        const mappedData: FrontendTankData[] = parsed.data.map(mapBackendToFrontend);
        setTankData(mappedData);
        setTotalTanks(parsed.total);
        setLoading(false);
      },
      onError: (error) => {
        console.error('WebSocket Error:', error);
        toast.error("WebSocket connection error. Check server status.");
        setLoading(false);
      },
      onClose: () => console.log('WebSocket Disconnected.')
    });
    setWs(manager);

    return () => {
      manager.disconnect();
    };
  }, [setWs, setLoading]);

  useEffect(() => {
    if (!selectedCity || !selectedColony) return;
    const offset = (currentPage - 1) * itemsPerPage;
    const limit = itemsPerPage;
    const cleanup = connectAndSubscribe(selectedCity, selectedColony, limit, offset);
    setLoading(true);
    return cleanup;
  }, [selectedCity, selectedColony, currentPage, itemsPerPage, connectAndSubscribe]);

  const reSubscribe = useCallback(() => {
    if (!selectedCity || !selectedColony) return;
    const offset = (currentPage - 1) * itemsPerPage;
    const limit = itemsPerPage;
    if (ws) ws.disconnect();
    connectAndSubscribe(selectedCity, selectedColony, limit, offset);
  }, [selectedCity, selectedColony, currentPage, itemsPerPage, connectAndSubscribe, ws]);

  const handleFilterChange = useCallback((city: string | null, colony: string | null) => {
    setSelectedCity(city || '');
    setSelectedColony(colony || '');
    setCurrentPage(1);
  }, []);


  // --- CRUD Handlers ---
  const handleCreateTank = async (formData: TankFormData) => {
    const payload = {
      device_id: formData.devEUI, // Database ID is now exactly mapped to DevEUI
      title: formData.deviceName, // Database Title is mapped to the User's Custom Device Name
      city: formData.city,
      area: formData.area,
      tank_capacity: formData.capacity,
      tank_height: formData.height,
      location: {
        latitude: formData.latitude,
        longitude: formData.longitude
      },
      devEUI: formData.devEUI,
      appEUI: formData.appEUI,
      appKey: formData.appKey,
      deviceTemplateId: formData.deviceTemplateId
    };

    try {
      const response = await createTank(payload);
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `HTTP error! status: ${response.status}`);
      toast.success(`${formData.deviceName} created successfully.`);
      if (formData.city !== selectedCity || formData.area !== selectedColony) {
        setSelectedCity(formData.city);
        setSelectedColony(formData.area);
      } else {
        reSubscribe();
      }
    } catch (error: unknown) {
      toast.error(`Creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleEditTank = async (tankId: string, formData: TankFormData) => {
    const updatePayload = {
      title: formData.deviceName, // Ensure title gets patched when the user changes it
      city: formData.city,
      area: formData.area,
      tank_capacity: formData.capacity,
      tank_height: formData.height,
      location: {
        latitude: formData.latitude,
        longitude: formData.longitude,
      },
    };
    try {
      const response = await updateTank(tankId, updatePayload);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to update tank ${tankId}.`);
      }
      const result = await response.json();
      toast.success(result.message || `Tank updated successfully.`);
      reSubscribe();
    } catch (error) {
      toast.error(`Error updating tank: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDeleteTank = async (tankId: string) => {
    try {
      const response = await deleteTank(tankId);
      if (response.status === 204 || response.ok) {
        toast.success(`Tank deleted successfully.`);
        reSubscribe();
        return;
      }
      const result = await response.json();
      throw new Error(result.detail || `HTTP error! status: ${response.status}`);
    } catch (error: unknown) {
      toast.error(`Deletion failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleSendDownlink = async (devEUI: string, port: number, priority: number, payloadHex: string, confirmed: boolean) => {
    try {
      const payload = {
        port: port,
        priority: priority,
        confirmed: confirmed,
        data: payloadHex
      };

      const response = await sendTankDownlink(devEUI, payload);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to enqueue downlink for ${devEUI}.`);
      }

      const result = await response.json();
      toast.success(result.message || `Downlink enqueued successfully for ${devEUI}.`);
    } catch (error: unknown) {
      toast.error(`Downlink failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error; // Let the dialog know it failed (so it doesn't clear the input)
    }
  };

  // --- UI Logic ---
  const currentTankData = tankData;
  const totalPages = Math.ceil(totalTanks / itemsPerPage);

  const getBatteryColor = (level: number) => {
    if (level > 80) return 'text-success';
    if (level > 50) return 'text-warning';
    return 'text-destructive';
  };

  const tankLocations = tankData.map(t => ({
    latitude: t.locationObject.latitude,
    longitude: t.locationObject.longitude,
    name: t.name,
    type: 'tank' as const,
  }));

  const dashboardStats = useMemo(() => {
    return {
      activeTanks: currentTankData.length,
      leakAlerts: currentTankData.filter(t => t.leak).length,
      overflowEvents: currentTankData.filter(t => t.overflow).length,
      normalSensors: currentTankData.filter(t => t.tiltTamper.status === 'NORMAL').length,
    };
  }, [currentTankData]);

  const historicalData = [
    { time: '00:00', tankA: 82, tankB: 65, tankC: 45, tankD: 89 },
    { time: '04:00', tankA: 78, tankB: 62, tankC: 41, tankD: 87 },
    { time: '08:00', tankA: 85, tankB: 59, tankC: 38, tankD: 91 },
    { time: '12:00', tankA: 83, tankB: 67, tankC: 32, tankD: 92 },
    { time: '16:00', tankA: 80, tankB: 64, tankC: 28, tankD: 90 },
    { time: '20:00', tankA: 85, tankB: 67, tankC: 23, tankD: 92 },
  ];

  const dynamicSubtitle = (!selectedCity || selectedCity === 'All Cities')
    ? 'All Cities'
    : selectedCity;


  return (
    <div className="space-y-6 animate-fade-in">
      <TooltipProvider>

        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <PageHeader
            title="Water Tank Monitoring"
            titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
            subtitle={
              <>
                Real-time monitoring and operational insights across{" "}
                <span className="font-semibold text-foreground">
                  {selectedCity || "Mangalagiri-Tadepalli"}
                </span>
                .
              </>
            }
          />



          <div className="w-full lg:w-auto shrink-0">
            <SmartSystemFilter
              type="both"
              onFilterChange={handleFilterChange}
              apiBaseUrl={`${TANKS_BASE_URL}/devices/water-tanks`}
              initialCity={navState?.selectedCity}
              initialArea={navState?.selectedArea}
            />
          </div>
        </div>

        {/* Water Tank Analytics Section (includes KPI Cards and Charts) */}
        {(activeSection === 'all' || activeSection === 'analytics') && (
          <WaterTankAnalytics city={selectedCity} area={selectedColony}>
            <div className="flex flex-col mt-4 mb-6">
              <h2 className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">Monitoring Analytics</h2>
              <p className="app-body-text text-muted-foreground mt-1">
                {!selectedColony ? (
                  "No areas available for the selected city."
                ) : (
                  <>
                    Trends and distribution insights for{" "}
                    <span className="font-semibold text-foreground">{selectedColony}</span>.
                  </>
                )}
              </p>

            </div>
          </WaterTankAnalytics>
        )}

        {/* Tank Overview Cards */}
        {(activeSection === 'all' || activeSection === 'tanks') && (
          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_20px_rgba(0,160,230,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-0">
                <div className="space-y-1">
                  <h3 className="relative pl-3.5 font-bold text-base sm:text-lg text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
                    Area Monitoring Details ({totalTanks} Tanks Total)
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8]">
                    {!selectedColony ? (
                      "No areas available for the selected city."
                    ) : (
                      <>
                        Real-time monitoring data and diagnostics for{" "}
                        <span className="font-semibold text-foreground">
                          {selectedColony}
                        </span>
                        .
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-2 w-full md:w-auto mt-2 md:mt-0 overflow-visible">
                  {/* Real Grid | Table Switch (C-01, C-06) */}
                  <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDisplayMode('grid')}
                      className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${displayMode === 'grid'
                        ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                        }`}
                      title="Grid View"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisplayMode('table')}
                      className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${displayMode === 'table'
                        ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                        }`}
                      title="Table View"
                    >
                      <TableIcon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Table</span>
                    </button>
                  </div>

                  <Button size="sm" className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white shadow-[0_3px_12px_rgba(8,183,194,0.28)] shrink-0 transition-all cursor-pointer" onClick={() => navigate('/device-management/provisioning', { state: { deviceType: 'water_tank' } })}>
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 transition-transform group-hover:rotate-90" />
                    Create Tank
                  </Button>
                  {totalPages > 1 && (
                    <Badge variant="outline" className="text-xs px-2.5 py-1 font-semibold rounded-md bg-[#08B7C2]/10 dark:bg-[#2DD4BF]/15 text-[#08B7C2] dark:text-[#2DD4BF] border border-[#08A6C3]/20 dark:border-[#2DD4BF]/20 whitespace-nowrap shrink-0">
                      Page {currentPage} of {totalPages}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <>
                {currentTankData.length === 0 && !loading && (
                  <div className="text-center p-10 text-muted-foreground border rounded-lg bg-card">
                    No tanks found for {selectedColony ? `${selectedColony}, ${selectedCity}` : 'the selected filters'}.
                    <p className="mt-2 app-body-text">Please select a City and Area using the filter above.</p>
                  </div>
                )}

                {currentTankData.length > 0 && displayMode === 'grid' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4.5 sm:gap-5">
                    {currentTankData.map((tank) => {
                      const isTankAbnormal = tank.currentLevel <= 30 || tank.overflow || tank.leak;
                      const cardClassName = [
                        'relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] rounded-xl dark:rounded-[16px] transition-all duration-200 h-full flex flex-col justify-between group',
                        isTankAbnormal
                          ? 'border-2 !border-rose-400 shadow-[0_0_8px_rgba(248,113,113,0.2)] dark:!border-rose-400/90 dark:shadow-[0_0_10px_rgba(248,113,113,0.25)]'
                          : 'border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-[#08B7C2]/50 hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.22)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)]',
                      ].join(' ');

                      const level = tank.currentLevel;

                      // Color Logic for Water Tanks (inverted compared to dustbins)
                      const fillColor =
                        level > 50 ? '#0E7390' // Light Theme Title Ocean Teal (#0E7390)
                          : level > 30 ? '#f97316' // Orange (Low)
                            : '#F87171'; // Light Red (Critical/Empty)

                      const fillOpacity = isTankAbnormal ? 0.92 : 0.85;

                      const cardNode = (
                        <Card className={cardClassName}>
                          <div className="flex flex-row p-3 sm:p-3.5 gap-2 sm:gap-2.5 h-full items-center">

                            {/* LEFT SIDE: Realistic Animated 3D Cylindrical Water Reservoir */}
                            <div className="w-[78px] sm:w-[84px] shrink-0 flex flex-col items-center justify-center">
                              <WaterTankVisualization
                                level={level}
                                status={tank.status}
                                id={tank.id}
                                capacity={tank.capacity}
                                currentVolume={tank.currentVolume}
                              />

                              <div className="mt-1 text-center flex flex-col items-center justify-center">
                                <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                                  Fill Level
                                </span>
                                <span className="text-base sm:text-lg font-bold tracking-tight leading-tight mt-0.5 tabular-nums" style={{ color: fillColor }}>
                                  {level.toFixed(1)}%
                                </span>
                              </div>
                            </div>

                            {/* RIGHT SIDE: Details & Actions */}
                            <div className="flex-1 flex flex-col min-w-0 h-full justify-between py-0.5">
                              <div>
                                {/* Header Row: Title & Actions Top Right */}
                                <div className="flex items-start justify-between gap-1.5 min-h-[38px] mb-1">
                                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug break-words flex-1 min-w-0 group-hover:text-[#08B7C2] dark:group-hover:text-[#2DD4BF] transition-colors" title={tank.name}>
                                    {tank.name}
                                  </h3>
                                  <div className="shrink-0 -mr-1 -mt-0.5">
                                    <AlertDialog>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400 hover:text-slate-800 dark:text-[#94A3B8] dark:hover:text-slate-100 hover:bg-[#08B7C2]/10 dark:hover:bg-[#2DD4BF]/10 rounded-lg cursor-pointer transition-colors" title="Device Actions">
                                            <MoreVertical className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-40 bg-white dark:bg-[#091729] border border-slate-200 dark:border-[#0096C7]/30 shadow-xl z-50 rounded-lg">
                                          <WaterTankDialog
                                            mode="edit"
                                            tankData={{
                                              id: tank.id,
                                              title: tank.name,
                                              city: tank.city,
                                              area: tank.area,
                                              capacity: tank.capacity,
                                              height: tank.tank_height,
                                              latitude: tank.locationObject.latitude,
                                              longitude: tank.locationObject.longitude,
                                            }}
                                            onSubmit={(formData) => handleEditTank(tank.id, formData)}
                                            onSendDownlink={handleSendDownlink}
                                            trigger={
                                              <div className="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-xs outline-none hover:bg-muted dark:hover:bg-[#0D2038] transition-colors w-full">
                                                <Edit className="h-3.5 w-3.5 mr-2 text-slate-500 dark:text-[#00D2FF]" />
                                                <span>Edit Tank</span>
                                              </div>
                                            }
                                          />
                                          <AlertDialogTrigger asChild>
                                            <div className="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-xs outline-none text-destructive hover:bg-destructive/10 transition-colors w-full">
                                              <Trash2 className="h-3.5 w-3.5 mr-2" />
                                              <span>Delete Tank</span>
                                            </div>
                                          </AlertDialogTrigger>
                                        </DropdownMenuContent>
                                      </DropdownMenu>

                                      <AlertDialogContent className="bg-white dark:bg-[#091729] border border-slate-200 dark:border-[#0096C7]/30">
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Are you sure you want to delete this tank?</AlertDialogTitle>
                                          <AlertDialogDescription className="space-y-2 text-slate-600 dark:text-slate-300">
                                            <p>This action cannot be undone.</p>
                                            <p><strong>Device Name:</strong> {tank.name}</p>
                                            <p><strong>Device ID (EUI):</strong> {tank.id}</p>
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel className="dark:bg-[#071F3B] dark:border-[#0096C7]/30 dark:text-slate-200">No</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDeleteTank(tank.id)} className="bg-destructive hover:bg-destructive/90 text-white">Yes, Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </div>
                                </div>

                                {/* Identity & Status */}
                                <div className="space-y-1.5 min-w-0">
                                  <div className="flex items-center gap-1">
                                    <span
                                      onClick={(e) => handleCopyId(e, tank.id)}
                                      title="Click to copy EUI"
                                      className="text-[11px] font-mono text-slate-600 dark:text-[#94A3B8] bg-slate-100 dark:bg-[#071F3B]/80 hover:bg-slate-200 dark:hover:bg-[#0D2038] px-2 py-0.5 rounded cursor-pointer inline-flex items-center gap-1.5 border border-slate-200/80 dark:border-[#0096C7]/30 transition-colors"
                                    >
                                      <span>{tank.id}</span>
                                      {copiedId === tank.id ? <Check className="w-2.5 h-2.5 text-emerald-500" /> : <Copy className="w-2.5 h-2.5 text-slate-400 dark:text-[#94A3B8]" />}
                                    </span>
                                  </div>
                                  <div className="pt-0.5 flex flex-wrap items-center gap-1.5 min-w-0">
                                    <Badge className={`py-0.5 px-2 text-[10px] font-bold tracking-wider uppercase rounded-md shadow-xs shrink-0 ${tank.status === 'Online' ? 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-[#00E676] border border-emerald-500/30' : 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-[#FDA4AF] border border-rose-500/30'}`}>
                                      {tank.status}
                                    </Badge>
                                    {/* Volume Badge */}
                                    <Badge variant="outline" className="px-2 py-0.5 text-[10px] font-semibold tracking-tight rounded-md bg-slate-100/70 dark:bg-[#071F3B]/70 border-slate-200 dark:border-[#0096C7]/30 text-slate-700 dark:text-[#94A3B8] shadow-xs whitespace-nowrap shrink-0" title={`${tank.currentVolume.toLocaleString()} / ${tank.capacity.toLocaleString()}L`}>
                                      {tank.currentVolume.toLocaleString()} / {tank.capacity.toLocaleString()}L
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              {/* Metrics Row with Labels & Units */}
                              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mt-auto pt-3 border-t border-slate-100 dark:border-[#0096C7]/20 text-center">
                                <div
                                  className="flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-lg bg-[#08B7C2]/[0.05] hover:bg-[#08B7C2]/[0.10] border border-[#08A6C3]/15 dark:border-[#0096C7]/30 dark:bg-[#071F3B]/90 dark:hover:bg-[#0D2038] dark:hover:border-[#00D2FF]/50 transition-colors min-w-0 overflow-hidden cursor-default"
                                  title={`Operating Temperature: ${tank.temperature.toFixed(1)}°C`}
                                >
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block leading-tight">Temp</span>
                                  <span className={`font-bold text-xs sm:text-[13px] tracking-tight whitespace-nowrap tabular-nums mt-0.5 ${tank.temperature > 45.0 ? 'text-destructive font-bold' : 'text-slate-800 dark:text-slate-200'}`}>
                                    {tank.temperature.toFixed(1)}°C
                                  </span>
                                </div>

                                <div
                                  className="flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-lg bg-[#08B7C2]/[0.05] hover:bg-[#08B7C2]/[0.10] border border-[#08A6C3]/15 dark:border-[#0096C7]/30 dark:bg-[#071F3B]/90 dark:hover:bg-[#0D2038] dark:hover:border-[#00D2FF]/50 transition-colors min-w-0 overflow-hidden cursor-default"
                                  title={`Battery Remaining: ${tank.batteryPercentage.toFixed(1)}%`}
                                >
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block leading-tight">Battery</span>
                                  <span className={`font-bold text-xs sm:text-[13px] tracking-tight whitespace-nowrap tabular-nums mt-0.5 ${getBatteryColor(tank.batteryPercentage)}`}>
                                    {tank.batteryPercentage.toFixed(1)}%
                                  </span>
                                </div>

                                <div
                                  className="flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-lg bg-[#08B7C2]/[0.05] hover:bg-[#08B7C2]/[0.10] border border-[#08A6C3]/15 dark:border-[#0096C7]/30 dark:bg-[#071F3B]/90 dark:hover:bg-[#0D2038] dark:hover:border-[#00D2FF]/50 transition-colors min-w-0 overflow-hidden cursor-default"
                                  title={`Refill Rate: ${tank.refillFrequency} times per week`}
                                >
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block leading-tight">Refills</span>
                                  <span className="font-bold text-xs sm:text-[13px] tracking-tight whitespace-nowrap tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                                    {tank.refillFrequency}/wk
                                  </span>
                                </div>
                              </div>

                            </div>
                          </div>
                        </Card>
                      );

                      return (
                        <div key={tank.id} className="h-full">
                          {cardNode}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Table View (C-01) */}
                {currentTankData.length > 0 && displayMode === 'table' && (
                  <div className="rounded-xl border border-slate-200 dark:border-[#0096C7]/30 bg-white dark:bg-[#091729] overflow-hidden shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50 dark:bg-[#071F3B]/90 border-b border-slate-200 dark:border-[#0096C7]/30">
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Device Name & ID</TableHead>
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Status</TableHead>
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Fill Level</TableHead>
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Current Storage</TableHead>
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Temp</TableHead>
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Battery</TableHead>
                          <TableHead className="text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Refills</TableHead>
                          <TableHead className="w-16 text-right text-slate-700 dark:text-[#94A3B8] font-bold text-xs uppercase tracking-wider">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentTankData.map((tank) => {
                          return (
                            <TableRow key={tank.id} className="hover:bg-[#08B7C2]/5 dark:hover:bg-[#0D2038]/60 transition-colors border-b border-slate-100 dark:border-[#0096C7]/20">
                              <TableCell>
                                <div className="font-bold text-slate-900 dark:text-slate-100 text-sm">{tank.name}</div>
                                <div className="text-xs font-mono text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <span>{tank.id}</span>
                                  <span onClick={(e) => handleCopyId(e, tank.id)} className="cursor-pointer hover:text-foreground">
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5">
                                  <Badge className={`py-0.5 px-2 text-[10px] font-bold tracking-wider uppercase rounded-md shadow-xs ${tank.status === 'Online' ? 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-[#00E676] border border-emerald-500/30' : 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-[#FDA4AF] border border-rose-500/30'}`}>
                                    {tank.status}
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-bold text-sm tabular-nums text-slate-800 dark:text-slate-100">{tank.currentLevel.toFixed(1)}%</div>
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground font-medium">
                                {tank.currentVolume.toLocaleString()} / {tank.capacity.toLocaleString()}L
                              </TableCell>
                              <TableCell className="text-xs font-medium text-slate-700 dark:text-slate-300">{tank.temperature.toFixed(1)}°C</TableCell>
                              <TableCell className="text-xs font-medium text-slate-700 dark:text-slate-300">{tank.batteryPercentage.toFixed(1)}%</TableCell>
                              <TableCell className="text-xs font-medium text-slate-700 dark:text-slate-300">{tank.refillFrequency}/wk</TableCell>
                              <TableCell className="text-right">
                                <AlertDialog>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-400 hover:text-slate-800 dark:text-[#94A3B8] dark:hover:text-slate-100 hover:bg-[#08B7C2]/10 dark:hover:bg-[#00D2FF]/10 rounded-lg cursor-pointer transition-colors">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-36 bg-white dark:bg-[#091729] border border-slate-200 dark:border-[#0096C7]/30 shadow-xl z-50 rounded-lg">
                                      <WaterTankDialog
                                        mode="edit"
                                        tankData={{
                                          id: tank.id,
                                          title: tank.name,
                                          city: tank.city,
                                          area: tank.area,
                                          capacity: tank.capacity,
                                          height: tank.tank_height,
                                          latitude: tank.locationObject.latitude,
                                          longitude: tank.locationObject.longitude,
                                        }}
                                        onSubmit={(formData) => handleEditTank(tank.id, formData)}
                                        onSendDownlink={handleSendDownlink}
                                        trigger={
                                          <div className="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-xs outline-none hover:bg-muted dark:hover:bg-[#0D2038] transition-colors w-full">
                                            <Edit className="h-3.5 w-3.5 mr-2 text-slate-500 dark:text-[#00D2FF]" />
                                            <span>Edit</span>
                                          </div>
                                        }
                                      />
                                      <AlertDialogTrigger asChild>
                                        <div className="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-xs outline-none text-destructive hover:bg-destructive/10 transition-colors w-full">
                                          <Trash2 className="h-3.5 w-3.5 mr-2" />
                                          <span>Delete</span>
                                        </div>
                                      </AlertDialogTrigger>
                                    </DropdownMenuContent>
                                  </DropdownMenu>

                                  <AlertDialogContent className="bg-white dark:bg-[#091729] border border-slate-200 dark:border-[#0096C7]/30">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Are you sure you want to delete this tank?</AlertDialogTitle>
                                      <AlertDialogDescription className="space-y-2 text-slate-600 dark:text-slate-300">
                                        <p>This action cannot be undone.</p>
                                        <p><strong>Device Name:</strong> {tank.name}</p>
                                        <p><strong>Device ID (EUI):</strong> {tank.id}</p>
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel className="dark:bg-[#071F3B] dark:border-[#0096C7]/30 dark:text-slate-200">No</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDeleteTank(tank.id)} className="bg-destructive hover:bg-destructive/90 text-white">Yes, Delete</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#2DD4BF]/15">
                    <Pagination>
                      <PaginationContent>
                        {currentPage > 1 && (
                          <PaginationItem>
                            <PaginationPrevious onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="cursor-pointer hover:bg-[#08B7C2]/10 dark:hover:bg-[#2DD4BF]/10 text-slate-700 dark:text-slate-200" />
                          </PaginationItem>
                        )}

                        {[...Array(totalPages)].map((_, i) => {
                          const pageNum = i + 1;
                          if (pageNum === 1 || pageNum === totalPages || (pageNum >= currentPage - 2 && pageNum <= currentPage + 2)) {
                            return (
                              <PaginationItem key={i}>
                                <PaginationLink
                                  onClick={() => setCurrentPage(pageNum)}
                                  isActive={currentPage === pageNum}
                                  className={currentPage === pageNum ? 'bg-gradient-to-r from-[#10B981] to-[#08B7C2] text-white hover:text-white font-bold border-0 shadow-sm cursor-pointer' : 'cursor-pointer hover:bg-[#08B7C2]/10 dark:hover:bg-[#2DD4BF]/10 text-slate-700 dark:text-slate-200'}
                                >
                                  {pageNum}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          }
                          if (pageNum === currentPage - 3 || pageNum === currentPage + 3) {
                            return <PaginationItem key={`ellipsis-${i}`}><span className="px-2 py-1 text-slate-400">...</span></PaginationItem>;
                          }
                          return null;
                        })}

                        {currentPage < totalPages && (
                          <PaginationItem>
                            <PaginationNext onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="cursor-pointer hover:bg-[#08B7C2]/10 dark:hover:bg-[#2DD4BF]/10 text-slate-700 dark:text-slate-200" />
                          </PaginationItem>
                        )}
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            </div>
          </div>
        )}

        {/* Dynamic Dashboard Sections */}
        {(activeSection === 'all' || activeSection === 'diagnostics') && (
          <div className="monitoring-stats-kpi-grid grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-8 pb-4">
            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-t-[#00D2FF] rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#10B981]">{dashboardStats.activeTanks}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <Droplets className="h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Active Tanks (Page)</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Operational tanks on this page</p>
            </div>

            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border-rose-500/60 border-t-[3.5px] border-t-[#F87171] dark:border-t-2 dark:border-t-rose-500/80 hover:border-t-rose-400 dark:hover:border-rose-400 rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(244,63,94,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:shadow-[0_0_22px_rgba(244,63,94,0.35)] transition-all duration-200">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F87171] dark:text-[#FDA4AF]">{dashboardStats.leakAlerts}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#F87171]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Leak Alerts (Page)</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Tanks with detected leaks on this page</p>
            </div>

            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-t-[#00D2FF] rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F59E0B]">{dashboardStats.overflowEvents}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <TrendingUp className="h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Overflow Events (Page)</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Recent overflow incidents on this page</p>
            </div>

            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-t-[#00D2FF] rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#08B7C2]">{dashboardStats.normalSensors}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <Shield className="h-4 w-4 shrink-0 text-[#08B7C2]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Normal Sensors (Page)</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Tanks with normal tilt/tamper status</p>
            </div>
          </div>
        )}


      </TooltipProvider>
    </div>
  );
};

export default WaterTank;