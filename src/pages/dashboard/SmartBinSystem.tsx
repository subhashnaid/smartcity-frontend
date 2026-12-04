import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Legend, Label } from 'recharts';
import { Trash2, AlertTriangle, TrendingUp, Flame, Plus, Edit, Shield, Thermometer, BatteryMedium, Repeat, MapPin, LayoutGrid, Table as TableIcon, Activity, Copy, Check, MoreVertical } from 'lucide-react';
import { toast } from 'sonner';
import SmartSystemFilter from '@/components/SmartSystemFilter';
import { TimeRangeFilter } from '@/components/TimeRangeFilter';
import PageHeader from '@/components/PageHeader';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import MapboxMap from '@/components/MapboxMap';
import { useOptimizedRoute } from '@/hooks/useOptimizedRoute';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/EmptyState';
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
import { SmartBinDialog, BinFormData } from '@/components/SmartBinDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import SmartBinAnalytics from '@/components/SmartBinAnalytics';
import { SmartBinVisualization } from '@/components/SmartBinVisualization';
import { DUSTBINS_BASE_URL } from '@/helper/base_url';
import { subscribeToSmartBinsArea } from '@/lib/websocket/smartBin';
import { WsManager } from '@/lib/websocket/wsManager';
import { createBin, updateBin, deleteBin, sendBinDownlink } from '@/lib/api/smartBinsApi';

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
  is_overflow_alert: boolean;
  is_fire_alert: boolean;
  is_toppled: boolean;
}

interface HistoricalKPIs {
  collection_frequency_per_week: number;
  avg_full_to_empty_time_hours: number;
  battery_life_forecast_days: number;
}

interface SmartBinDashboard {
  device_id: string;
  title?: string;
  bin_height: number;
  fire_alert_threshold_celsius: number;
  city: string;
  area: string;
  location: Location;
  raw_metrics: RawMetrics;
  real_time_kpis: RealTimeKPIs;
  historical_kpis: HistoricalKPIs;
}

interface FrontendBinData {
  id: string;
  title: string;
  location: string;
  currentLevel: number;
  filledHeightCm: number;
  status: 'full' | 'warning' | 'normal' | 'low';
  binType: string;
  lastEmptied: string;
  nextCollection: string;
  fillRate: number;
  temperature: number;
  batteryLevel: number;
  sensorStatus: 'online' | 'disconnected' | 'unknown';
  fireAlert: boolean;
  toppleAlert: boolean;
  tiltTamperStatus: string;
  avgFullToEmptyTime: number;
  batteryForecast: number;
  bin_height: number;
  city: string;
  area: string;
  locationObject: Location;
  fireThreshold: number;
}

interface BinUpdateFormData {
  deviceName: string;
  city: string;
  area: string;
  bin_height: number;
  fire_alert_threshold_celsius: number;
  latitude: number;
  longitude: number;
}


// --- 2. API Configuration and Mappers ---

const API_BASE_URL = `${DUSTBINS_BASE_URL}/devices/dustbins`;

const getStatusByLevel = (level: number): 'full' | 'warning' | 'normal' | 'low' => {
  if (level > 90) return 'full';
  if (level > 70) return 'warning';
  if (level > 30) return 'normal';
  return 'low';
};

const mapBackendToFrontend = (bin: SmartBinDashboard): FrontendBinData => {
  const binHeightCm = bin.bin_height || 0;
  const distanceCm = bin.raw_metrics?.distance_cm;

  let fillLevelPercent: number = 0;
  if (distanceCm != null && binHeightCm > 0) {
    const rawFill = ((binHeightCm - distanceCm) / binHeightCm) * 100;
    fillLevelPercent = parseFloat(Math.min(100, Math.max(0, rawFill)).toFixed(1));
  } else if (bin.real_time_kpis?.fill_level_percent != null) {
    fillLevelPercent = parseFloat(bin.real_time_kpis.fill_level_percent.toFixed(1));
  }

  const filledHeightCm = Math.round((fillLevelPercent / 100) * binHeightCm);
  const avgHours = bin.historical_kpis?.avg_full_to_empty_time_hours ?? 0;
  const nextCollectionEst = avgHours > 0
    ? `${Math.floor(avgHours)} hours (${(avgHours / 24).toFixed(1)} days)`
    : 'N/A';

  const rawTemperature = bin.raw_metrics?.temperature_celsius ?? 0;
  const rawBatteryPercent = bin.raw_metrics?.battery_percent ?? 100;
  const devStatus = (bin.raw_metrics?.device_status || 'online').toLowerCase();
  const tiltStatus = (bin.raw_metrics?.tilt_tamper || 'NORMAL').toUpperCase();

  return {
    id: bin.device_id,
    title: bin.title || bin.device_id,
    location: `${bin.area || ''}, ${bin.city || ''}`,
    currentLevel: fillLevelPercent,
    filledHeightCm,
    status: getStatusByLevel(fillLevelPercent),
    binType: 'General Waste',
    lastEmptied: 'N/A',
    nextCollection: nextCollectionEst,
    fillRate: avgHours > 0 ? parseFloat((100 / avgHours).toFixed(1)) : 0,
    temperature: parseFloat(rawTemperature.toFixed(1)),
    batteryLevel: parseFloat(rawBatteryPercent.toFixed(1)),
    sensorStatus:
      devStatus === 'online' ? 'online'
        : devStatus === 'offline' ? 'disconnected'
          : 'online',
    fireAlert: Boolean(bin.real_time_kpis?.is_fire_alert),
    toppleAlert: Boolean(bin.real_time_kpis?.is_toppled || bin.real_time_kpis?.is_overflow_alert),
    tiltTamperStatus: tiltStatus,
    avgFullToEmptyTime: Math.floor(avgHours),
    batteryForecast: Math.floor(bin.historical_kpis?.battery_life_forecast_days ?? 180),
    bin_height: binHeightCm,
    city: bin.city || '',
    area: bin.area || '',
    locationObject: bin.location || { latitude: 0, longitude: 0 },
    fireThreshold: bin.fire_alert_threshold_celsius || 60,
  };
};


// --- 3. Component ---

const SmartBinSystem = () => {
  const location = useLocation();
  const navState = location.state as { selectedCity?: string; selectedArea?: string } | null;

  const [activeSection, setActiveSection] = useState<'all' | 'analytics' | 'bins' | 'diagnostics'>('all');
  const [selectedCity, setSelectedCity] = useState<string>(navState?.selectedCity || '');
  const [selectedColony, setSelectedColony] = useState<string>(navState?.selectedArea || '');
  const [timeRange, setTimeRange] = useState('24h');
  const [currentPage, setCurrentPage] = useState(1);
  const [binData, setBinData] = useState<FrontendBinData[]>([]);
  const [loading, setLoading] = useState(false);
  const itemsPerPage = 8;
  const [totalBins, setTotalBins] = useState(0);
  const navigate = useNavigate();
  const [ws, setWs] = useState<WsManager<any> | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'details' | 'map'>('details');
  const [displayMode, setDisplayMode] = useState<'grid' | 'table'>('grid');

  useEffect(() => {
    if (navState?.selectedCity) {
      setSelectedCity(navState.selectedCity);
      if (navState.selectedArea) {
        setSelectedColony(navState.selectedArea);
      }
    }
  }, [navState]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyDeviceId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success(`Copied Device ID: ${id}`);
    setTimeout(() => setCopiedId(null), 2000);
  };
  const { routePath, vehicleStart, isRouteLoading, setRoutePath, setVehicleStart } = useOptimizedRoute({
    apiBaseUrl: DUSTBINS_BASE_URL,
    deviceType: 'dustbins',
    selectedCity,
    selectedColony,
    viewMode,
  });

  // --- WebSocket ---
  const connectAndSubscribe = useCallback((city: string, area: string, limit: number, offset: number) => {
    const manager = subscribeToSmartBinsArea<{ data: SmartBinDashboard[], total: number }>(city, area, limit, offset, {
      onMessage: (parsed) => {
        setBinData(parsed.data.map(mapBackendToFrontend));
        setTotalBins(parsed.total);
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
    setRoutePath(null);
    setVehicleStart(null);
  }, [setRoutePath, setVehicleStart]);

  const mapLocations = useMemo(() => {
    return [
      ...binData.map(b => ({
        latitude: b.locationObject.latitude,
        longitude: b.locationObject.longitude,
        name: b.title || b.id,
        deviceId: b.id,
        type: 'bin' as const,
        status: (b.fireAlert || b.status === 'full' ? 'critical'
          : b.sensorStatus !== 'online' ? 'offline'
            : b.status === 'warning' ? 'warning'
              : 'online') as 'critical' | 'offline' | 'warning' | 'online',
        batteryPercent: b.batteryLevel,
        fillLevelPercent: b.currentLevel,
      })),
      ...(vehicleStart ? [{
        latitude: vehicleStart.latitude,
        longitude: vehicleStart.longitude,
        name: 'Collection Vehicle',
        type: 'vehicle' as const,
        status: 'online' as const,
      }] : [])
    ];
  }, [binData, vehicleStart]);


  // --- CRUD Handlers ---
  const handleCreateBin = async (formData: BinFormData) => {
    try {
      const payload = {
        device_id: formData.devEUI,
        title: formData.deviceName,
        city: formData.city,
        area: formData.area,
        bin_height: formData.bin_height,
        fire_alert_threshold_celsius: formData.fire_alert_threshold_celsius,
        location: {
          latitude: formData.latitude,
          longitude: formData.longitude,
        },
        devEUI: formData.devEUI,
        appEUI: formData.appEUI,
        appKey: formData.appKey,
        deviceTemplateId: formData.deviceTemplateId,
      };

      const response = await createBin(payload);
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `HTTP error! status: ${response.status}`);
      toast.success(`Bin "${formData.deviceName}" created and registered on LORIOT.`);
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

  const handleEditBin = async (binId: string, formData: BinFormData) => {
    try {
      const payload = {
        title: formData.deviceName,
        city: formData.city,
        area: formData.area,
        bin_height: formData.bin_height,
        fire_alert_threshold_celsius: formData.fire_alert_threshold_celsius,
        location: {
          latitude: formData.latitude,
          longitude: formData.longitude,
        },
      };

      const response = await updateBin(binId, payload);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to update bin ${binId}.`);
      }
      const result = await response.json();
      toast.success(result.message || `Bin ${binId} updated successfully.`);
      reSubscribe();
    } catch (error) {
      toast.error(`Error updating bin: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDeleteBin = async (binId: string) => {
    try {
      const response = await deleteBin(binId);
      if (response.status === 204 || response.ok) {
        toast.success(`${binId} deleted successfully.`);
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
        port,
        priority,
        confirmed,
        data: payloadHex
      };
      const response = await sendBinDownlink(devEUI, payload);
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `Failed to enqueue downlink for ${devEUI}.`);
      toast.success(result.message || `Downlink enqueued successfully for ${devEUI}.`);
    } catch (error: unknown) {
      toast.error(`Error sending downlink: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  };

  // --- UI Logic ---
  const currentBinData = binData;
  const totalPages = Math.ceil(totalBins / itemsPerPage);

  const UI_TEMP_ALERT_CELSIUS = 45.0;
  const UI_BATTERY_ALERT_PERCENT = 5.0;

  const getBatteryColor = (level: number) => {
    if (level > 80) return 'text-success';
    if (level > 50) return 'text-warning';
    return 'text-destructive';
  };

  const dashboardStats = useMemo(() => ({
    activeBins: currentBinData.filter((b) => b.sensorStatus === 'online').length,
    fullAlerts: currentBinData.filter((b) => b.status === 'full').length,
    fireAlerts: currentBinData.filter((b) => b.fireAlert).length,
    normalSensors: currentBinData.filter((b) => b.tiltTamperStatus === 'NORMAL').length,
  }), [currentBinData]);

  return (
    <div className="space-y-6 animate-fade-in">
      <TooltipProvider>

        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <PageHeader
            title="Smart Bin Monitoring"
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
              apiBaseUrl={`${DUSTBINS_BASE_URL}/devices/dustbins`}
              initialCity={navState?.selectedCity}
              initialArea={navState?.selectedArea}
            />
          </div>
        </div>

        {/* Smart Bin Analytics Section (includes KPI Cards and Charts) */}
        {(activeSection === 'all' || activeSection === 'analytics') && (
          <SmartBinAnalytics city={selectedCity} area={selectedColony}>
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
          </SmartBinAnalytics>
        )}

        {/* Bin Overview Cards */}
        {(activeSection === 'all' || activeSection === 'bins') && (
          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-200">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-0">
                <div className="space-y-1">
                  <h3 className="relative pl-3.5 font-bold text-base sm:text-lg text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
                    Area Monitoring Details ({totalBins} Bins Total)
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
                  <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30 shrink-0">
                    <button
                      onClick={() => setViewMode('details')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-all whitespace-nowrap cursor-pointer ${viewMode === 'details' ? 'bg-gradient-to-r from-[#0BB8A1] to-[#08B7C2] text-white shadow-[0_2px_8px_rgba(8,183,194,0.3)]' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      Smart Bins
                    </button>
                    <button
                      onClick={() => setViewMode('map')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-all whitespace-nowrap cursor-pointer ${viewMode === 'map' ? 'bg-gradient-to-r from-[#0BB8A1] to-[#08B7C2] text-white shadow-[0_2px_8px_rgba(8,183,194,0.3)]' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      Optimized Path
                    </button>
                  </div>

                  {/* Real Grid | Table Switch (C-01, C-06) */}
                  <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDisplayMode('grid');
                        setViewMode('details');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        viewMode === 'details' && displayMode === 'grid'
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
                      onClick={() => {
                        setDisplayMode('table');
                        setViewMode('details');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        viewMode === 'details' && displayMode === 'table'
                          ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                      title="Table View"
                    >
                      <TableIcon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Table</span>
                    </button>
                  </div>

                  <Button size="sm" className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white shadow-[0_3px_12px_rgba(8,183,194,0.28)] shrink-0 transition-all cursor-pointer" onClick={() => navigate('/device-management/provisioning', { state: { deviceType: 'dustbin' } })}>
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 transition-transform group-hover:rotate-90" />
                    Create Bin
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
            {viewMode === 'details' ? (
              <>
                {currentBinData.length === 0 && !loading && (
                  <EmptyState
                    icon={Trash2}
                    title="No Bins Found"
                    description={selectedColony ? `No smart bins registered in ${selectedColony}, ${selectedCity}.` : "Please select a City and Area from the filters above to view smart bins."}
                    actionLabel="Provision Bin"
                    actionHref="/device-management/provisioning"
                  />
                )}

                {currentBinData.length > 0 && displayMode === 'table' && (
                  <div className="rounded-lg border border-border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground">
                          <tr>
                            <th className="px-4 py-3 text-left font-semibold">Device</th>
                            <th className="px-4 py-3 text-left font-semibold">Status</th>
                            <th className="px-4 py-3 text-left font-semibold">Fill Level</th>
                            <th className="px-4 py-3 text-left font-semibold">Height</th>
                            <th className="px-4 py-3 text-left font-semibold">Temp</th>
                            <th className="px-4 py-3 text-left font-semibold">Battery</th>
                            <th className="px-4 py-3 text-left font-semibold">Collection Rate</th>
                            <th className="px-4 py-3 text-right font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {currentBinData.map((bin) => {
                            return (
                              <tr key={bin.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-foreground">{bin.title}</div>
                                  <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                                    <span>{bin.id}</span>
                                    <button
                                      type="button"
                                      onClick={(e) => handleCopyDeviceId(bin.id, e)}
                                      className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                      title="Copy Device ID"
                                    >
                                      {copiedId === bin.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <Badge className={`font-semibold uppercase text-[10px] ${bin.sensorStatus === 'online' ? 'bg-[#0ea5e9] text-white' : 'bg-destructive text-white'}`}>
                                    {bin.sensorStatus === 'online' ? 'Online' : 'Offline'}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 font-semibold tabular-nums">
                                  <span className={bin.currentLevel > 90 ? 'text-destructive' : bin.currentLevel > 70 ? 'text-warning' : 'text-foreground'}>
                                    {bin.currentLevel.toFixed(1)}%
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground text-xs tabular-nums">
                                  {bin.filledHeightCm} / {bin.bin_height} cm
                                </td>
                                <td className="px-4 py-3 tabular-nums">
                                  <span className={bin.temperature > bin.fireThreshold ? 'text-destructive font-semibold' : 'text-foreground'}>
                                    {bin.temperature.toFixed(1)}°C
                                  </span>
                                </td>
                                <td className="px-4 py-3 tabular-nums">
                                  <span className={getBatteryColor(bin.batteryLevel)}>
                                    {bin.batteryLevel.toFixed(1)}%
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground tabular-nums">
                                  {bin.avgFullToEmptyTime > 0 ? `${(168 / bin.avgFullToEmptyTime).toFixed(1)}/wk` : 'N/A'}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <AlertDialog>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-500 hover:text-slate-900 cursor-pointer">
                                          <MoreVertical className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="w-36 bg-card border-border shadow-lg z-50">
                                        <SmartBinDialog
                                          mode="edit"
                                          binData={{
                                            id: bin.id,
                                            title: bin.title,
                                            city: bin.city,
                                            area: bin.area,
                                            bin_height: bin.bin_height,
                                            location: bin.locationObject,
                                            fire_alert_threshold_celsius: bin.fireThreshold,
                                            device_id: bin.id,
                                          }}
                                          onSubmit={(formData) => handleEditBin(bin.id, formData)}
                                          onSendDownlink={handleSendDownlink}
                                          trigger={
                                            <div className="w-full">
                                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer gap-2">
                                                <Edit className="h-3.5 w-3.5 text-slate-600" />
                                                <span>Edit Config</span>
                                              </DropdownMenuItem>
                                            </div>
                                          }
                                        />
                                        <AlertDialogTrigger asChild>
                                          <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer gap-2">
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>Delete</span>
                                          </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                      </DropdownMenuContent>
                                    </DropdownMenu>

                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure you want to delete this bin?</AlertDialogTitle>
                                        <AlertDialogDescription className="space-y-2">
                                          <p>This action cannot be undone.</p>
                                          <p><strong>Bin Name:</strong> {bin.title}</p>
                                          <p><strong>Device EUI:</strong> {bin.id}</p>
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteBin(bin.id)}>
                                          Delete Bin
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {currentBinData.length > 0 && displayMode === 'grid' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
                    {currentBinData.map((bin) => {
                      const isBinAbnormal = bin.currentLevel >= 90 || bin.fireAlert || bin.temperature > bin.fireThreshold;

                      const cardClassName = [
                        'border border-[rgba(8,166,195,0.22)] bg-[linear-gradient(180deg,#FFFFFF_0%,rgba(240,253,250,0.35)_100%)] shadow-[0_4px_18px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] rounded-[14px] hover:border-[rgba(8,183,194,0.45)] hover:shadow-[0_10px_28px_-4px_rgba(8,183,194,0.2),0_4px_12px_-2px_rgba(0,0,0,0.06)]',
                        'dark:rounded-[14px] dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] transition-[box-shadow,border-color] duration-200 overflow-hidden h-full flex flex-col justify-between',
                        isBinAbnormal
                          ? 'border-2 !border-rose-400 shadow-[0_0_8px_rgba(248,113,113,0.2)] dark:!border-rose-500/80 dark:shadow-[0_0_16px_rgba(244,63,94,0.3)]'
                          : 'dark:border dark:border-[#0096C7]/50 dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] dark:hover:border-[#00D2FF]/80',
                      ].join(' ');

                      const level = bin.currentLevel;
                      const fillColor =
                        level > 90 ? '#15803d'
                          : level > 70 ? '#166534'
                            : level > 30 ? '#15803d'
                              : level > 0 ? '#16a34a'
                                : '#64748b';

                      const cardNode = (
                        <Card className={cardClassName}>
                          <div className="flex flex-row p-3 sm:p-3.5 gap-2 sm:gap-2.5 h-full items-center">

                            {/* LEFT SIDE: Realistic 3D Green Smart Dustbin + Fill Level */}
                            <div className="w-[78px] sm:w-[84px] shrink-0 flex flex-col items-center justify-center">
                              <SmartBinVisualization
                                level={level}
                                status={bin.status}
                                id={bin.id}
                              />

                              <div className="mt-1 text-center flex flex-col items-center justify-center">
                                <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                                  Fill Level
                                </span>
                                <span className="text-base sm:text-lg font-bold tracking-tight leading-tight mt-0.5 tabular-nums dark:!text-white" style={{ color: fillColor }}>
                                  {level.toFixed(1)}%
                                </span>
                              </div>
                            </div>

                            {/* RIGHT SIDE: Details & Actions */}
                            <div className="flex-1 flex flex-col min-w-0 h-full justify-between py-0.5">
                              <div>
                                {/* Header Row: Title & Actions Top Right */}
                                <div className="flex items-start justify-between gap-1.5 min-h-[38px] mb-1">
                                  <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-white line-clamp-2 leading-snug break-words flex-1 min-w-0" title={bin.title}>
                                    {bin.title}
                                  </h3>
                                  <div className="shrink-0 -mr-1 -mt-0.5">
                                    <AlertDialog>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer" title="Device Actions">
                                            <MoreVertical className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-40 bg-card border-border shadow-lg z-50">
                                          <SmartBinDialog
                                            mode="edit"
                                            binData={{
                                              id: bin.id,
                                              title: bin.title,
                                              city: bin.city,
                                              area: bin.area,
                                              bin_height: bin.bin_height,
                                              location: bin.locationObject,
                                              fire_alert_threshold_celsius: bin.fireThreshold,
                                              device_id: bin.id,
                                            }}
                                            onSubmit={(formData) => handleEditBin(bin.id, formData)}
                                            onSendDownlink={handleSendDownlink}
                                            trigger={
                                              <div className="w-full">
                                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer gap-2">
                                                  <Edit className="h-3.5 w-3.5 text-slate-600" />
                                                  <span>Edit Config</span>
                                                </DropdownMenuItem>
                                              </div>
                                            }
                                          />
                                          <AlertDialogTrigger asChild>
                                            <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer gap-2">
                                              <Trash2 className="h-3.5 w-3.5" />
                                              <span>Delete Bin</span>
                                            </DropdownMenuItem>
                                          </AlertDialogTrigger>
                                        </DropdownMenuContent>
                                      </DropdownMenu>

                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Are you sure you want to delete this bin?</AlertDialogTitle>
                                          <AlertDialogDescription className="space-y-2">
                                            <p>This action cannot be undone.</p>
                                            <p><strong>Bin Name:</strong> {bin.title}</p>
                                            <p><strong>Device EUI:</strong> {bin.id}</p>
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteBin(bin.id)}>
                                            Delete Bin
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </div>
                                </div>

                                {/* Secondary Copyable ID & Badges */}
                                <div className="space-y-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] sm:text-xs font-mono text-slate-500 dark:text-slate-400 truncate" title={`EUI: ${bin.id}`}>
                                      {bin.id}
                                    </span>
                                  <button
                                    type="button"
                                    onClick={(e) => handleCopyDeviceId(bin.id, e)}
                                    className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                                    title="Copy Device ID"
                                  >
                                    {copiedId === bin.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </div>
                                <div className="pt-1.5 flex flex-wrap items-center gap-1.5 min-w-0">
                                  <Badge className={`py-0.5 font-bold uppercase rounded-md shadow-sm shrink-0 ${bin.sensorStatus === 'online' ? 'px-1.5 text-[10px] sm:text-[11px] tracking-normal bg-gradient-to-r from-[#0BB8A1] via-[#08B7C2] to-[#0E7390] text-white shadow-[0_2px_8px_rgba(8,183,194,0.35)] dark:bg-emerald-500/20 dark:text-[#10B981] dark:border dark:border-emerald-500/40 dark:shadow-none' : 'px-1.5 text-[10px] sm:text-[11px] tracking-tight bg-destructive text-white'}`}>
                                    {bin.sensorStatus === 'online' ? 'Online' : 'Disconnected'}
                                  </Badge>
                                  <Badge variant="outline" className="px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-tight rounded-md shadow-sm whitespace-nowrap shrink-0 dark:border-slate-700/80 dark:text-slate-300" title={`${bin.filledHeightCm} / ${bin.bin_height}cm`}>
                                    {bin.filledHeightCm} / {bin.bin_height}cm
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            {/* Metrics Row with Units (C-04) */}
                            <div className="grid grid-cols-3 gap-1 sm:gap-1.5 mt-auto pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80">
                              <div className="flex flex-col items-center justify-center p-1 sm:p-1.5 rounded-lg bg-[rgba(8,183,194,0.05)] hover:bg-[rgba(8,183,194,0.1)] border border-[rgba(8,166,195,0.15)] hover:border-[rgba(8,166,195,0.3)] dark:bg-[#071920]/80 dark:border-[#00E5FF]/20 dark:hover:border-[#00E5FF]/45 transition-colors min-w-0 overflow-hidden text-center" title="Temperature (°C)">
                                <Thermometer className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#08B7C2] dark:text-[#00E5FF] mb-1 shrink-0" />
                                <span className={`font-bold text-[10px] sm:text-xs tracking-tight whitespace-nowrap overflow-hidden text-ellipsis w-full tabular-nums ${bin.temperature > bin.fireThreshold ? 'text-destructive font-bold' : 'text-slate-700 dark:text-[#00E5FF]'}`}>
                                  {bin.temperature.toFixed(1)}°C
                                </span>
                              </div>
                              <div className="flex flex-col items-center justify-center p-1 sm:p-1.5 rounded-lg bg-[rgba(8,183,194,0.05)] hover:bg-[rgba(8,183,194,0.1)] border border-[rgba(8,166,195,0.15)] hover:border-[rgba(8,166,195,0.3)] dark:bg-[#071920]/80 dark:border-[#00E5FF]/20 dark:hover:border-[#00E5FF]/45 transition-colors min-w-0 overflow-hidden text-center" title="Battery Level (%)">
                                <BatteryMedium className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#08B7C2] dark:text-[#00E5FF] mb-1 shrink-0" />
                                <span className={`font-bold text-[10px] sm:text-xs tracking-tight whitespace-nowrap overflow-hidden text-ellipsis w-full tabular-nums ${getBatteryColor(bin.batteryLevel)} dark:!text-emerald-400`}>
                                  {bin.batteryLevel.toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex flex-col items-center justify-center p-1 sm:p-1.5 rounded-lg bg-[rgba(8,183,194,0.05)] hover:bg-[rgba(8,183,194,0.1)] border border-[rgba(8,166,195,0.15)] hover:border-[rgba(8,166,195,0.3)] dark:bg-[#071920]/80 dark:border-[#00E5FF]/20 dark:hover:border-[#00E5FF]/45 transition-colors min-w-0 overflow-hidden text-center" title="Collection Frequency (per week)">
                                <Repeat className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#08B7C2] dark:text-[#00E5FF] mb-1 shrink-0" />
                                <span className="font-bold text-[10px] sm:text-xs tracking-tight whitespace-nowrap overflow-hidden text-ellipsis w-full tabular-nums text-slate-700 dark:text-slate-200">
                                  {bin.avgFullToEmptyTime > 0 ? `${(168 / bin.avgFullToEmptyTime).toFixed(1)}/wk` : 'N/A'}
                                </span>
                              </div>
                            </div>

                          </div>
                        </div>
                      </Card>
                    );

                    return (
                      <div key={bin.id} className="h-full">
                        {cardNode}
                      </div>
                    );
                    })}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-6 pt-4 border-t">
                    <Pagination>
                      <PaginationContent>
                        {currentPage > 1 && (
                          <PaginationItem>
                            <PaginationPrevious onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} />
                          </PaginationItem>
                        )}

                        {[...Array(totalPages)].map((_, i) => {
                          const pageNum = i + 1;
                          if (pageNum === 1 || pageNum === totalPages || (pageNum >= currentPage - 2 && pageNum <= currentPage + 2)) {
                            return (
                              <PaginationItem key={i}>
                                <PaginationLink onClick={() => setCurrentPage(pageNum)} isActive={currentPage === pageNum}>
                                  {pageNum}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          }
                          if (pageNum === currentPage - 3 || pageNum === currentPage + 3) {
                            return <PaginationItem key={`ellipsis-${i}`}><span className="px-2 py-1">...</span></PaginationItem>;
                          }
                          return null;
                        })}

                        {currentPage < totalPages && (
                          <PaginationItem>
                            <PaginationNext onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} />
                          </PaginationItem>
                        )}
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-[600px] relative rounded-md overflow-hidden border">
                {isRouteLoading && (
                  <div className="absolute inset-0 bg-background/50 z-10 flex items-center justify-center backdrop-blur-sm">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-2"></div>
                      <p className="app-body-text font-medium text-foreground shadow-sm">Calculating Optimized Route...</p>
                    </div>
                  </div>
                )}
                <MapboxMap
                  locations={mapLocations}
                  routePath={routePath || undefined}
                  deviceType="bin"
                  height="100%"
                />
              </div>
            )}
            </div>
          </div>
        )}

        {/* Stats */}
        {(activeSection === 'all' || activeSection === 'diagnostics') && (
          <div className="monitoring-stats-kpi-grid grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-8 pb-4">
            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-250">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#10B981]">{dashboardStats.activeBins}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <Trash2 className="h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Active Bins (Page)</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Online & Operational</p>
            </div>

            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-amber-500/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-amber-400 hover:border-t-[#0BB8A1] dark:hover:border-amber-400/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(245,158,11,0.18)] transition-all duration-250">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F59E0B]">{dashboardStats.fullAlerts}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Full/Overflow Alerts</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Bins needing collection on this page</p>
            </div>

            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-rose-500/60 border-t-[3.5px] border-t-[#F87171] dark:border-t-2 dark:border-t-rose-500 hover:border-t-rose-400 dark:hover:border-rose-400 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(244,63,94,0.25)] transition-all duration-250">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F87171] dark:text-[#FDA4AF]">{dashboardStats.fireAlerts}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <Flame className="h-4 w-4 shrink-0 text-[#F87171]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Fire Alerts</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Bins with detected fire risk</p>
            </div>

            <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-250">
              <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#08B7C2]">{dashboardStats.normalSensors}</p>
              <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
                <Shield className="h-4 w-4 shrink-0 text-[#08B7C2]" strokeWidth={2} />
                <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Normal Sensors</h3>
              </div>
              <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Bins with normal tilt/tamper status</p>
            </div>
          </div>
        )}
      </TooltipProvider>

    </div>
  );
};

export default SmartBinSystem;
