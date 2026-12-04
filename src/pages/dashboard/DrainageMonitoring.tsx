import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, TrendingUp, Activity, Bell, WifiOff, BatteryMedium, Plus, Edit, Trash2, Shield, CheckCircle, XCircle, Gauge, Repeat, Droplet, Clock3, MapPin, LayoutGrid, Table as TableIcon, Copy, Check, MoreVertical, ClipboardCheck } from 'lucide-react';
import { DrainageIcon } from '@/components/icons/DrainageIcon';
import DrainagePipeVisualization from '@/components/DrainagePipeVisualization';
import DrainConditionPanel from '@/components/DrainConditionPanel';
import { toast } from 'sonner';
import SmartSystemFilter from '@/components/SmartSystemFilter';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import DrainageAnalytics from '@/components/DrainageAnalytics';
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
import { DrainageDialog, DrainageFormData } from '@/components/DrainageDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DRAINAGE_BASE_URL } from '@/helper/base_url';
import { subscribeToDrainageArea } from '@/lib/websocket/drainage';
import { WsManager } from '@/lib/websocket/wsManager';
import { createDrainage, updateDrainage, deleteDrainage, sendDrainageDownlink } from '@/lib/api/drainageApi';


// --- 1. TypeScript Interfaces ---

interface Location {
  latitude: number;
  longitude: number;
}

interface RawMetrics {
  distance_cm: number;
  temperature_celsius: number;
  tilt_tamper: string;
  battery_percent: number;
  device_status: string;
  node_type: string;
  timestamp: string;
}

interface RealTimeKPIs {
  water_level_percent: number;
  is_critical_breach: boolean;
  is_flood_warning: boolean;
}

interface HistoricalKPIs {
  rate_of_rise_percent_per_min: number;
  is_blockage_detected: boolean;
  battery_life_forecast_days: number;
}

interface DrainageDashboard {
  device_id: string;
  title?: string;
  drain_height: number;
  critical_level_percent: number;
  city: string;
  area: string;
  location: Location;
  raw_metrics: RawMetrics;
  real_time_kpis: RealTimeKPIs;
  historical_kpis: HistoricalKPIs;
}

interface FrontendDrainageData {
  id: string;
  title: string;
  location: string;
  currentLevel: number;
  drainHeight: number;
  filledHeightCm: number;
  currentDistance: number;
  status: 'critical' | 'high' | 'normal' | 'low';
  criticalThreshold: number;
  temperature: number;
  batteryLevel: number;
  sensorStatus: 'online' | 'disconnected' | 'unknown';
  criticalBreach: boolean;
  floodWarning: boolean;
  blockageDetected: boolean;
  tiltTamperStatus: string;
  riseRate: number;
  batteryForecast: number;
  city: string;
  area: string;
  locationObject: Location;
}


// --- 2. API Configuration and Mappers ---

const API_BASE_URL = `${DRAINAGE_BASE_URL}/devices/drainages`;

const getStatusByLevel = (level: number, critical: number): 'critical' | 'high' | 'normal' | 'low' => {
  if (level >= critical) return 'critical';
  if (level > (critical * 0.75)) return 'high';
  if (level > 20) return 'normal';
  return 'low';
};

const mapBackendToFrontend = (drainage: DrainageDashboard): FrontendDrainageData => {
  const drainHeightCm = drainage.drain_height || 0;
  const distanceCm = drainage.raw_metrics?.distance_cm;

  let currentLevel: number = 0;
  if (distanceCm != null && drainHeightCm > 0) {
    const rawFill = ((drainHeightCm - distanceCm) / drainHeightCm) * 100;
    currentLevel = parseFloat(Math.min(100, Math.max(0, rawFill)).toFixed(1));
  } else if (drainage.real_time_kpis?.water_level_percent != null) {
    currentLevel = parseFloat(drainage.real_time_kpis.water_level_percent.toFixed(1));
  }

  const criticalThreshold = drainage.critical_level_percent || 90;
  const isActuallyCritical = currentLevel >= criticalThreshold;
  const filledHeightCm = Math.round((currentLevel / 100) * drainHeightCm);
  const rawTemperature = drainage.raw_metrics?.temperature_celsius ?? 0;
  const rawBatteryPercent = drainage.raw_metrics?.battery_percent ?? 100;
  const devStatus = (drainage.raw_metrics?.device_status || 'online').toLowerCase();
  const tiltStatus = (drainage.raw_metrics?.tilt_tamper || 'NORMAL').toUpperCase();

  return {
    id: drainage.device_id,
    title: drainage.title || drainage.device_id,
    location: `${drainage.area || ''}, ${drainage.city || ''}`,
    currentLevel,
    drainHeight: drainHeightCm,
    filledHeightCm,
    currentDistance: distanceCm ?? drainHeightCm,
    status: getStatusByLevel(currentLevel, criticalThreshold),
    criticalThreshold,
    temperature: parseFloat(rawTemperature.toFixed(1)),
    batteryLevel: parseFloat(rawBatteryPercent.toFixed(1)),
    sensorStatus: devStatus === 'online' ? 'online' : 'disconnected',
    criticalBreach: isActuallyCritical,
    floodWarning: Boolean(drainage.real_time_kpis?.is_flood_warning) || isActuallyCritical,
    blockageDetected: Boolean(drainage.historical_kpis?.is_blockage_detected),
    tiltTamperStatus: tiltStatus,
    riseRate: parseFloat((drainage.historical_kpis?.rate_of_rise_percent_per_min ?? 0).toFixed(2)),
    batteryForecast: Math.floor(drainage.historical_kpis?.battery_life_forecast_days ?? 180),
    city: drainage.city || '',
    area: drainage.area || '',
    locationObject: drainage.location || { latitude: 0, longitude: 0 },
  };
};


// --- 3. Component ---

const DrainageMonitoring = () => {
  const location = useLocation();
  const navState = location.state as { selectedCity?: string; selectedArea?: string } | null;

  const [activeSection, setActiveSection] = useState<'all' | 'analytics' | 'sensors' | 'condition' | 'diagnostics'>('all');
  const [selectedCity, setSelectedCity] = useState<string>(navState?.selectedCity || '');
  const [selectedColony, setSelectedColony] = useState<string>(navState?.selectedArea || '');
  const [timeRange, setTimeRange] = useState('24h');
  const [currentPage, setCurrentPage] = useState(1);
  const [drainageData, setDrainageData] = useState<FrontendDrainageData[]>([]);
  const [loading, setLoading] = useState(false);
  const [ws, setWs] = useState<WsManager<any> | null>(null);
  const itemsPerPage = 8;
  const navigate = useNavigate();
  const [totalSensors, setTotalSensors] = useState(0);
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

  const handleCopyDeviceId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success(`Copied Device ID: ${id}`);
    setTimeout(() => setCopiedId(null), 2000);
  };


  // --- WebSocket Connection ---
  const connectAndSubscribe = useCallback((city: string, area: string, limit: number, offset: number) => {
    let intentionallyClosed = false;

    const manager = subscribeToDrainageArea<{ data: DrainageDashboard[], total: number }>(city, area, limit, offset, {
      onMessage: (parsed) => {
        setDrainageData(parsed.data.map(mapBackendToFrontend));
        setTotalSensors(parsed.total);
        setLoading(false);
      },
      onError: (error) => {
        if (intentionallyClosed) return;
        console.error('WebSocket Error:', error);
        toast.error("WebSocket connection error. Check server status.");
        setLoading(false);
      },
      onClose: () => {
        if (intentionallyClosed) return;
        console.log('WebSocket Disconnected.');
      }
    });

    setWs(manager);

    return () => {
      intentionallyClosed = true;
      manager.disconnect();
    };
  }, [setWs, setLoading]);

  useEffect(() => {
    const offset = (currentPage - 1) * itemsPerPage;
    setLoading(true);
    const cleanup = connectAndSubscribe(selectedCity, selectedColony, itemsPerPage, offset);
    return cleanup;
  }, [selectedCity, selectedColony, currentPage, itemsPerPage, connectAndSubscribe]);

  const reSubscribe = useCallback(() => {
    const offset = (currentPage - 1) * itemsPerPage;
    if (ws) ws.disconnect();
    connectAndSubscribe(selectedCity, selectedColony, itemsPerPage, offset);
  }, [selectedCity, selectedColony, currentPage, itemsPerPage, connectAndSubscribe, ws]);

  const handleFilterChange = useCallback((city: string | null, colony: string | null) => {
    setSelectedCity(city || '');
    setSelectedColony(colony || '');
    setCurrentPage(1);
  }, []);



  // --- CRUD Handlers ---

  const handleCreateDrainage = async (formData: DrainageFormData) => {
    try {
      const response = await createDrainage({
        device_id: formData.devEUI,
        title: formData.deviceName,
        city: formData.city,
        area: formData.area,
        drain_height: formData.drain_height,
        critical_level_percent: formData.critical_level_percent,
        location: {
          latitude: formData.latitude,
          longitude: formData.longitude,
        },
        // LoRaWAN OTAA fields — backend registers with LORIOT then discards these
        devEUI: formData.devEUI,
        appEUI: formData.appEUI,
        appKey: formData.appKey,
        deviceTemplateId: formData.deviceTemplateId,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `HTTP error! status: ${response.status}`);
      toast.success(`Sensor "${formData.deviceName}" created and registered on LORIOT.`);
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

  const handleEditDrainage = async (deviceId: string, formData: DrainageFormData) => {
    try {
      const response = await updateDrainage(deviceId, {
        title: formData.deviceName,
        city: formData.city,
        area: formData.area,
        drain_height: formData.drain_height,
        critical_level_percent: formData.critical_level_percent,
        location: {
          latitude: formData.latitude,
          longitude: formData.longitude,
        },
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || `Failed to update sensor ${deviceId}.`);
      }
      const result = await response.json();
      toast.success(result.message || `Sensor ${deviceId} updated successfully.`);
      reSubscribe();
    } catch (error) {
      toast.error(`Error updating sensor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDeleteDrainage = async (deviceId: string) => {
    try {
      const response = await deleteDrainage(deviceId);
      if (response.status === 204 || response.ok) {
        toast.success(`${deviceId} deleted successfully.`);
        reSubscribe();
        return;
      }
      const result = await response.json();
      throw new Error(result.detail || `HTTP error! status: ${response.status}`);
    } catch (error: unknown) {
      toast.error(`Deletion failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleSendDownlink = async (
    devEUI: string,
    port: number,
    priority: number,
    payloadHex: string,
    confirmed: boolean
  ) => {
    try {
      const response = await sendDrainageDownlink(devEUI, { port, priority, confirmed, data: payloadHex });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `HTTP error! status: ${response.status}`);
      toast.success(result.message || `Downlink enqueued for ${devEUI}.`);
    } catch (error: unknown) {
      toast.error(`Downlink failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  };


  // --- UI Logic & Calculations ---
  const currentDrainageData = drainageData;
  const totalPages = Math.ceil(totalSensors / itemsPerPage);

  const getFillHex = (level: number, critical: number) => {
    if (level >= critical) return '#F87171';
    if (level >= critical * 0.8) return '#f97316';
    if (level > 20) return '#3b82f6';
    return '#22c55e';
  };

  const drainageLocations = useMemo(
    () => currentDrainageData.map(d => d.locationObject),
    [currentDrainageData]
  );

  const getBatteryColor = (level: number) => {
    if (level > 80) return 'text-success';
    if (level > 50) return 'text-warning';
    return 'text-destructive';
  };

  const dashboardStats = useMemo(() => ({
    activeSensors: currentDrainageData.filter(d => d.sensorStatus === 'online').length,
    criticalAlerts: currentDrainageData.filter(d => d.criticalBreach || d.floodWarning).length,
    blockageAlerts: currentDrainageData.filter(d => d.blockageDetected).length,
    normalSensors: currentDrainageData.filter(d => d.tiltTamperStatus === 'NORMAL').length,
  }), [currentDrainageData]);

  const historicalData = [
    { time: '6AM', sensorA: 85, sensorB: 55, sensorC: 78, sensorD: 25 },
    { time: '9AM', sensorA: 87, sensorB: 58, sensorC: 82, sensorD: 28 },
    { time: '12PM', sensorA: 90, sensorB: 62, sensorC: 85, sensorD: 30 },
    { time: '3PM', sensorA: 93, sensorB: 65, sensorC: 87, sensorD: 32 },
    { time: '6PM', sensorA: 95, sensorB: 67, sensorC: 89, sensorD: 34 },
  ];


  const dynamicSubtitle = (!selectedCity || selectedCity === 'All Cities')
    ? 'All Cities'
    : (!selectedColony || selectedColony === 'All Areas')
      ? selectedCity
      : `${selectedColony}, ${selectedCity}`;

  // --- Render ---
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <PageHeader
          title="Drainage Monitoring"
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
            apiBaseUrl={`${DRAINAGE_BASE_URL}/devices/drainages`}
            initialCity={navState?.selectedCity}
            initialArea={navState?.selectedArea}
          />
        </div>
      </div>

      {/* Drainage Analytics Section */}
      {(activeSection === 'all' || activeSection === 'analytics') && (
        <DrainageAnalytics city={selectedCity} area={selectedColony}>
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
        </DrainageAnalytics>
      )}

      {/* Drainage Sensor Cards */}
      {(activeSection === 'all' || activeSection === 'sensors') && (
        <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_20px_rgba(0,160,230,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-0">
              <div className="space-y-1">
                <h3 className="relative pl-3.5 font-bold text-base sm:text-lg text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
                  Area Monitoring Details ({totalSensors} Sensors Total)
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

                <Button size="sm" className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white shadow-[0_3px_12px_rgba(8,183,194,0.28)] shrink-0 transition-all cursor-pointer" onClick={() => navigate('/device-management/provisioning', { state: { deviceType: 'drainage' } })}>
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 transition-transform group-hover:rotate-90" />
                  Create Sensor
                </Button>
                {totalPages > 1 && (
                  <Badge variant="outline" className="text-xs px-2.5 py-1 font-semibold rounded-md bg-[#08B7C2]/10 dark:bg-[#00D2FF]/15 text-[#08B7C2] dark:text-[#00D2FF] border border-[#08A6C3]/20 dark:border-[#00D2FF]/25 whitespace-nowrap shrink-0">
                    Page {currentPage} of {totalPages}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
          <>
            {currentDrainageData.length === 0 && !loading && (
              <EmptyState
                icon={DrainageIcon}
                title="No Drainage Sensors Found"
                description={selectedColony ? `No drainage sensors registered in ${selectedColony}, ${selectedCity}.` : "Please select a City and Area from the filters above to view drainage sensors."}
                actionLabel="Provision Sensor"
                actionHref="/device-management/provisioning"
              />
            )}

            {currentDrainageData.length > 0 && displayMode === 'table' && (
              <div className="rounded-lg border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold">Device</th>
                        <th className="px-4 py-3 text-left font-semibold">Status</th>
                        <th className="px-4 py-3 text-left font-semibold">Water Level</th>
                        <th className="px-4 py-3 text-left font-semibold">Depth / Height</th>
                        <th className="px-4 py-3 text-left font-semibold">Rise Rate</th>
                        <th className="px-4 py-3 text-left font-semibold">Battery</th>
                        <th className="px-4 py-3 text-left font-semibold">Blockage</th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {currentDrainageData.map((drainage) => {
                        return (
                          <tr key={drainage.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-foreground">{drainage.title}</div>
                              <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                                <span>{drainage.id}</span>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyDeviceId(drainage.id, e)}
                                  className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                  title="Copy Device ID"
                                >
                                  {copiedId === drainage.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <Badge className={`font-semibold uppercase text-[10px] ${drainage.sensorStatus === 'online' ? 'bg-[#0ea5e9] text-white' : 'bg-destructive text-white'}`}>
                                {drainage.sensorStatus === 'online' ? 'Online' : 'Offline'}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 font-semibold tabular-nums">
                              <span style={{ color: getFillHex(drainage.currentLevel, drainage.criticalThreshold) }}>
                                {drainage.currentLevel.toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground text-xs tabular-nums">
                              {drainage.filledHeightCm} / {drainage.drainHeight} cm
                            </td>
                            <td className="px-4 py-3 tabular-nums">
                              <span className={drainage.riseRate > 1 ? 'text-destructive font-semibold' : 'text-foreground'}>
                                {drainage.riseRate.toFixed(2)}%/min
                              </span>
                            </td>
                            <td className="px-4 py-3 tabular-nums">
                              <span className={getBatteryColor(drainage.batteryLevel)}>
                                {drainage.batteryLevel.toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs font-semibold ${drainage.blockageDetected ? 'text-destructive' : 'text-success'}`}>
                                {drainage.blockageDetected ? 'Blocked' : 'Clear'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <AlertDialog>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-500 hover:text-slate-900 cursor-pointer">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-44 bg-card border-border shadow-lg z-50">
                                      <DrainageDialog
                                      mode="edit"
                                      drainData={{
                                        id: drainage.id,
                                        title: drainage.title,
                                        city: drainage.city,
                                        area: drainage.area,
                                        drain_height: drainage.drainHeight,
                                        critical_level_percent: drainage.criticalThreshold,
                                        location: drainage.locationObject,
                                        device_id: drainage.id,
                                      }}
                                      onSubmit={(formData) => handleEditDrainage(drainage.id, formData)}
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
                                    <AlertDialogTitle>Are you sure you want to delete this sensor?</AlertDialogTitle>
                                    <AlertDialogDescription className="space-y-2">
                                      <p>This action cannot be undone.</p>
                                      <p><strong>Sensor Name:</strong> {drainage.title}</p>
                                      <p><strong>Device ID:</strong> {drainage.id}</p>
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteDrainage(drainage.id)}>
                                      Delete Sensor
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

            {currentDrainageData.length > 0 && displayMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
                {currentDrainageData.map((drainage) => {
                  const isDrainageAbnormal = drainage.blockageDetected || drainage.currentLevel >= drainage.criticalThreshold;
                  const cardClassName = [
                    'border border-[rgba(8,166,195,0.22)] bg-[linear-gradient(180deg,#FFFFFF_0%,rgba(240,253,250,0.35)_100%)] shadow-[0_4px_18px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] rounded-[14px] hover:border-[rgba(8,183,194,0.45)] hover:shadow-[0_10px_28px_-4px_rgba(8,183,194,0.2),0_4px_12px_-2px_rgba(0,0,0,0.06)]',
                    'dark:rounded-[16px] dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] dark:border dark:border-[#0096C7]/50 dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200 overflow-hidden',
                    isDrainageAbnormal
                      ? 'border-2 !border-rose-400 shadow-[0_0_8px_rgba(248,113,113,0.2)] dark:!border-rose-400/90 dark:shadow-[0_0_10px_rgba(248,113,113,0.25)]'
                      : '',
                  ].join(' ');

                  const level = drainage.currentLevel;
                  const fillColor = getFillHex(level, drainage.criticalThreshold);

                  const cardNode = (
                    <Card className={cardClassName + ' overflow-hidden'}>
                      <div className="flex flex-row p-3 sm:p-3.5 gap-2 sm:gap-2.5 h-full items-center">

                        {/* LEFT SIDE: Realistic Animated Stormwater Catch Basin Sump */}
                        <div className="w-[78px] sm:w-[84px] shrink-0 flex flex-col items-center justify-center">
                          <DrainagePipeVisualization
                            level={level}
                            criticalThreshold={drainage.criticalThreshold}
                            status={drainage.status}
                            id={drainage.id}
                            drainHeight={drainage.drainHeight}
                            sensorStatus={drainage.sensorStatus}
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
                        <div className="flex-1 flex flex-col min-w-0 h-full py-0.5 justify-between">

                          {/* Actions Top Right: 3-dot overflow menu (C-05) */}
                          <div className="flex justify-end gap-1 mb-0.5">
                            <AlertDialog>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="icon" variant="ghost" className="h-6 w-6 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer" title="Device Actions">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-44 bg-card border-border shadow-lg z-50">
                                  <DrainageDialog
                                    mode="edit"
                                    drainData={{
                                      id: drainage.id,
                                      title: drainage.title,
                                      city: drainage.city,
                                      area: drainage.area,
                                      drain_height: drainage.drainHeight,
                                      critical_level_percent: drainage.criticalThreshold,
                                      location: drainage.locationObject,
                                      device_id: drainage.id,
                                    }}
                                    onSubmit={(formData) => handleEditDrainage(drainage.id, formData)}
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
                                      <span>Delete Sensor</span>
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                </DropdownMenuContent>
                              </DropdownMenu>

                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Are you sure you want to delete this sensor?</AlertDialogTitle>
                                  <AlertDialogDescription className="space-y-2">
                                    <p>This action cannot be undone.</p>
                                    <p><strong>Sensor Name:</strong> {drainage.title}</p>
                                    <p><strong>Device ID:</strong> {drainage.id}</p>
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteDrainage(drainage.id)}>
                                    Delete Sensor
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>

                          {/* Prominent Title + Secondary Copyable ID (C-04) */}
                          <div className="space-y-0.5 mt-[-6px] min-w-0">
                            <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 line-clamp-1 leading-snug break-words" title={drainage.title}>
                              {drainage.title}
                            </h3>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] sm:text-xs font-mono text-slate-500 dark:text-slate-400 truncate" title={`EUI: ${drainage.id}`}>
                                {drainage.id}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleCopyDeviceId(drainage.id, e)}
                                className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                                title="Copy Device ID"
                              >
                                {copiedId === drainage.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                            <div className="pt-1 flex flex-wrap items-center gap-1.5 min-w-0">
                              <Badge className={`py-0.5 font-bold uppercase rounded-md shadow-sm shrink-0 ${drainage.sensorStatus === 'online' ? 'px-1.5 text-[10px] sm:text-[11px] tracking-normal bg-gradient-to-r from-[#0BB8A1] via-[#08B7C2] to-[#0E7390] text-white shadow-[0_2px_8px_rgba(8,183,194,0.35)]' : 'px-1.5 text-[10px] sm:text-[11px] tracking-tight bg-destructive text-white'}`}>
                                {drainage.sensorStatus === 'online' ? 'Online' : 'Disconnected'}
                              </Badge>
                              <Badge variant="outline" className="px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-tight rounded-md shadow-sm whitespace-nowrap shrink-0" title={`${drainage.filledHeightCm} / ${drainage.drainHeight}cm`}>
                                {drainage.filledHeightCm} / {drainage.drainHeight}cm
                              </Badge>
                            </div>
                          </div>

                          {/* Metrics Row with Units (C-04) - Wide, full visibility with NO truncation */}
                          <div className="grid grid-cols-3 gap-1 sm:gap-1.5 mt-auto pt-2 border-t border-slate-100 dark:border-slate-800/60 w-full min-w-0">
                            <div className="flex flex-col items-center justify-center py-1.5 px-0.5 sm:px-1 rounded-lg bg-[rgba(8,183,194,0.06)] hover:bg-[rgba(8,183,194,0.1)] border border-[rgba(8,166,195,0.18)] hover:border-[rgba(8,166,195,0.3)] dark:bg-[rgba(8,183,194,0.1)] dark:border-[rgba(8,166,195,0.25)] transition-colors min-w-0 text-center" title="Rate of Rise (%/min)">
                              <Activity className="h-3.5 w-3.5 text-[#08B7C2] mb-0.5 shrink-0" />
                              <span className={`font-bold text-[10px] sm:text-[11px] tracking-tight tabular-nums whitespace-nowrap ${drainage.riseRate > 1 ? 'text-destructive' : 'text-slate-700 dark:text-slate-200'}`}>
                                {`${drainage.riseRate.toFixed(2)}%/m`}
                              </span>
                            </div>
                            <div className="flex flex-col items-center justify-center py-1.5 px-0.5 sm:px-1 rounded-lg bg-[rgba(8,183,194,0.06)] hover:bg-[rgba(8,183,194,0.1)] border border-[rgba(8,166,195,0.18)] hover:border-[rgba(8,166,195,0.3)] dark:bg-[rgba(8,183,194,0.1)] dark:border-[rgba(8,166,195,0.25)] transition-colors min-w-0 text-center" title="Battery Level (%)">
                              <BatteryMedium className="h-3.5 w-3.5 text-[#08B7C2] mb-0.5 shrink-0" />
                              <span className={`font-bold text-[10px] sm:text-[11px] tracking-tight tabular-nums whitespace-nowrap ${getBatteryColor(drainage.batteryLevel)}`}>
                                {drainage.batteryLevel.toFixed(1)}%
                              </span>
                            </div>
                            <div className="flex flex-col items-center justify-center py-1.5 px-0.5 sm:px-1 rounded-lg bg-[rgba(8,183,194,0.06)] hover:bg-[rgba(8,183,194,0.1)] border border-[rgba(8,166,195,0.18)] hover:border-[rgba(8,166,195,0.3)] dark:bg-[rgba(8,183,194,0.1)] dark:border-[rgba(8,166,195,0.25)] transition-colors min-w-0 text-center" title="Blockage Status">
                              <Droplet className="h-3.5 w-3.5 text-[#08B7C2] mb-0.5 shrink-0" />
                              <span className={`font-bold text-[10px] sm:text-[11px] tracking-tight whitespace-nowrap ${drainage.blockageDetected ? 'text-destructive' : 'text-emerald-500 dark:text-emerald-400'}`}>
                                {drainage.blockageDetected ? 'BLOCKED' : 'CLEAR'}
                              </span>
                            </div>
                          </div>

                        </div>
                      </div>
                    </Card>
                  );

                  return (
                    <div key={drainage.id} className="h-full">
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
                        <PaginationPrevious onClick={() => setCurrentPage(p => Math.max(1, p - 1))} />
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
                        <PaginationNext onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} />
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

      {/* UF-03: Drain Condition Assessment, Inspections & Maintenance Prioritisation */}
      {(activeSection === 'all' || activeSection === 'condition') && (
        <DrainConditionPanel
          city={selectedCity || 'Mangalagiri-Tadepalli'}
          area={selectedColony}
        />
      )}

      {/* Statistics */}
      {(activeSection === 'all' || activeSection === 'diagnostics') && (
        <div className="monitoring-stats-kpi-grid grid grid-cols-2 md:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 mb-8 pb-4">
          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-t-[#00D2FF] rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#10B981]">{dashboardStats.activeSensors}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <DrainageIcon className="h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={2} />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Active Sensors (Page)</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Online & Operational</p>
          </div>

          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border-rose-500/60 border-t-[3.5px] border-t-[#F87171] dark:border-t-2 dark:border-t-rose-500/80 hover:border-t-rose-400 dark:hover:border-rose-400 rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(244,63,94,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:shadow-[0_0_22px_rgba(244,63,94,0.35)] transition-all duration-200">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F59E0B]">{dashboardStats.criticalAlerts}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Critical/Flood Alerts</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Sensors needing immediate attention</p>
          </div>

          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border-rose-500/60 border-t-[3.5px] border-t-[#F87171] dark:border-t-2 dark:border-t-rose-500/80 hover:border-t-rose-400 dark:hover:border-rose-400 rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(244,63,94,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:shadow-[0_0_22px_rgba(244,63,94,0.35)] transition-all duration-200">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F87171] dark:text-[#FDA4AF]">{dashboardStats.blockageAlerts}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <Droplet className="h-4 w-4 shrink-0 text-[#F87171]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Blockage Alerts</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Potential blockages detected</p>
          </div>

          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-t-[#00D2FF] rounded-[14px] dark:rounded-[18px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.3)] transition-all duration-200">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#08B7C2]">{dashboardStats.normalSensors}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <Shield className="h-4 w-4 shrink-0 text-[#08B7C2]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Normal Tamper Status</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Sensors with normal tilt/tamper status</p>
          </div>
        </div>
      )}

    </div>
  );
};

export default DrainageMonitoring;