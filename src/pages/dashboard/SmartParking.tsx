import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Car, TrendingUp, Clock, Users, AlertTriangle, CalendarClock, Plus, Edit, Trash2, IndianRupee, LayoutGrid, Table as TableIcon, Activity, Copy, Check, MoreVertical } from 'lucide-react';
import SmartSystemFilter from '@/components/SmartSystemFilter';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import PageHeader from '@/components/PageHeader';
// import { BookingDialog } from '@/components/BookingDialog'; // REMOVED

import { PARKING_BASE_URL } from '@/helper/base_url';
import { format } from 'date-fns';
import { fetchParkingDataApi, createSlot, deleteZone } from '@/lib/api/parkingApi';
import { TooltipProvider } from '@/components/ui/tooltip';
import SmartParkingAnalytics from '@/components/SmartParkingAnalytics';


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
import { toast } from 'sonner';
import { ParkingSlotFormDialog, ManageZoneDialog, type SlotFormData } from '@/components/ParkingDialog';

interface Location {
  latitude: number;
  longitude: number;
}

interface ZoneApiData {
  city: string;
  area: string;
  zone: string;
  location: { latitude: number; longitude: number };
  parking_tariff_per_hour: number;
  date: string;
  kpis: {
    total_slots: number;
    available_slots: number;
    partially_booked_slots: number;
    occupied_slots: number;
    current_occupancy_percent: number;
    peak_hour_utilization: string;
  };
}

interface ParkingAreaUIState {
  id: string;
  city: string;
  area: string;
  name: string;
  ratePerHour: number;
  date: string;
  totalSpots: number;
  occupiedSpots: number;
  partiallyBookedSpots: number;
  availableSpots: number;
  occupancyRate: number;
  status: 'available' | 'nearly-full' | 'full' | 'unknown';
  peakHours: string;
  vehiclesEntered: number;
  vehiclesExited: number;
  avgStayTime: string;
  batteryLevel: number;
  sensorStatus: string;
  connectivity: string;
  violationRate: number;
  sensorAccuracy: number;
  tiltTamper: { x: number; y: number; z: number; status: string };
  historicalDwellTime: number;
  locationObject: Location;
}

const BASE_URL = PARKING_BASE_URL;

const SmartParking = () => {
  const location = useLocation();
  const navState = location.state as { selectedCity?: string; selectedArea?: string } | null;

  const [activeSection, setActiveSection] = useState<'all' | 'analytics' | 'zones' | 'diagnostics'>('all');
  const [selectedCity, setSelectedCity] = useState<string>(navState?.selectedCity || '');
  const [selectedColony, setSelectedColony] = useState<string>(navState?.selectedArea || '');
  const [timeRange, setTimeRange] = useState('24h');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
    toast.success(`Copied Zone ID: ${id}`);
    setTimeout(() => setCopiedId(null), 2000);
  };



  const [parkingAreas, setParkingAreas] = useState<ParkingAreaUIState[]>([]);

  const mapApiDataToUiState = (apiData: ZoneApiData[]): ParkingAreaUIState[] => {
    return apiData.map(zoneData => {
      const { zone, location, parking_tariff_per_hour, kpis, area } = zoneData;
      const totalSpots = kpis?.total_slots ?? 0;
      const occupiedSpots = kpis?.occupied_slots ?? 0;
      const partiallyBookedSpots = kpis?.partially_booked_slots ?? 0;
      const availableSpots = Math.max(0, totalSpots - occupiedSpots);
      const occupancyRate = kpis?.current_occupancy_percent ?? 0;

      let status: 'available' | 'nearly-full' | 'full' | 'unknown';
      if (occupancyRate >= 90) {
        status = 'full';
      } else if (occupancyRate >= 70) {
        status = 'nearly-full';
      } else {
        status = 'available';
      }

      return {
        id: zone,
        city: zoneData.city,
        area,
        name: `${area}, ${zoneData.city}`,
        ratePerHour: parking_tariff_per_hour,
        date: zoneData.date,
        totalSpots,
        occupiedSpots,
        partiallyBookedSpots,
        availableSpots,
        occupancyRate,
        vehiclesEntered: Math.floor(Math.random() * 50) + 20,
        vehiclesExited: Math.floor(Math.random() * 40) + 15,
        status: status,
        peakHours: kpis?.peak_hour_utilization || 'N/A',
        avgStayTime: `${(Math.random() * 10 + 2).toFixed(1)} hrs`,
        batteryLevel: 20 + Math.random() * 80,
        sensorStatus: Math.random() > 0.85 ? 'disconnected' : 'online',
        connectivity: Math.random() > 0.9 ? 'slow' : 'good',
        violationRate: Math.random() * 10,
        sensorAccuracy: 85 + Math.random() * 15,
        tiltTamper: {
          x: Math.random() * 4,
          y: Math.random() * 4,
          z: 8 + Math.random() * 2,
          status: Math.random() > 0.7 ? 'NOT NORMAL' : 'NORMAL'
        },
        historicalDwellTime: Math.random() * 10 + 2,
        locationObject: location,
      } as ParkingAreaUIState;
    });
  };

  const fetchParkingData = useCallback(async () => {
    if (!selectedCity || !selectedColony) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetchParkingDataApi(selectedCity, selectedColony);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: ZoneApiData[] = await response.json();
      const uiData = mapApiDataToUiState(data);
      setParkingAreas(uiData);
    } catch (e: any) {
      console.error("Failed to fetch parking data:", e);
      setError(`Failed to fetch data: ${e.message}. Check API server and CORS settings.`);
      setParkingAreas([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCity, selectedColony]);

  useEffect(() => {
    fetchParkingData();
  }, [fetchParkingData]);

  const handleCreateSlot = async (data: SlotFormData) => {
    try {
      const response = await createSlot({
        device_id: data.devEUI,
        title: data.title,
        city: data.city,
        area: data.area,
        zone: data.zone,
        parking_tariff_per_hour: data.parking_tariff_per_hour,
        location: { latitude: data.latitude, longitude: data.longitude },
        devEUI: data.devEUI,
        appEUI: data.appEUI,
        appKey: data.appKey,
        deviceTemplateId: Number(data.deviceTemplateId),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Failed to create slot.');
      toast.success(`Slot '${data.devEUI}' created.`);
      if (data.city !== selectedCity || data.area !== selectedColony) {
        setSelectedCity(data.city);
        setSelectedColony(data.area);
      } else {
        fetchParkingData();
      }
    } catch (e: any) {
      toast.error(`Creation failed: ${e.message}`);
    }
  };

  const handleDeleteZone = async (zone: ParkingAreaUIState) => {
    try {
      const response = await deleteZone(zone.city, zone.area, zone.id);
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Failed to delete zone.');
      toast.success(result.message || `Zone '${zone.id}' deleted.`);
      fetchParkingData();
    } catch (e: any) {
      toast.error(`Deletion failed: ${e.message}`);
    }
  };

  const currentParkingData = parkingAreas;

  const totalPages = Math.ceil(currentParkingData.length / itemsPerPage);
  const paginatedData = currentParkingData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleFilterChange = useCallback((city: string | null, colony: string | null) => {
    setSelectedCity(city || '');
    setSelectedColony(colony || '');
    setCurrentPage(1);
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return (
          <Badge variant="outline" className="px-2 py-0.5 app-metadata-text font-semibold bg-[rgba(8,183,194,0.12)] text-[#0E7390] dark:text-[#2DD4BF] border-[rgba(8,166,195,0.3)] parking-status-badge parking-status-available">
            Available
          </Badge>
        );
      case 'nearly-full':
        return (
          <Badge variant="outline" className="px-2 py-0.5 app-metadata-text font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 parking-status-badge parking-status-nearly-full">
            Nearly Full
          </Badge>
        );
      case 'full':
        return (
          <Badge variant="outline" className="px-2 py-0.5 app-metadata-text font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 parking-status-badge parking-status-full">
            Full
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="px-2 py-0.5 app-metadata-text font-semibold bg-muted text-muted-foreground border-border/40 parking-status-badge parking-status-unknown">
            Unknown
          </Badge>
        );
    }
  };

  const generateParkingGrid = (total: number, occupied: number, partiallyBooked: number) => {
    const spots = [];
    const maxGridSpots = 40;
    const scaleFactor = Math.min(total, maxGridSpots) / (total || 1);
    const spotsToDisplay = Math.min(total, maxGridSpots);
    const occupiedToDisplay = Math.round(occupied * scaleFactor);
    const partiallyBookedToDisplay = Math.round(partiallyBooked * scaleFactor);

    for (let i = 0; i < spotsToDisplay; i++) {
      const colorClass =
        i < occupiedToDisplay
          ? 'bg-[#F87171] border-[rgba(248,113,113,0.4)]'
          : i < occupiedToDisplay + partiallyBookedToDisplay
            ? 'bg-[#f59e0b] border-[rgba(245,158,11,0.4)]'
            : 'bg-[#10b981] border-[rgba(16,185,129,0.4)]';
      spots.push(
        <div
          key={i}
          className={`w-3 h-3 rounded-[3px] aspect-square transition-all duration-200 hover:scale-125 hover:z-10 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.12)] border border-white/20 ${colorClass}`}
          title={`Slot ${i + 1}`}
        />
      );
    }
    return spots;
  };

  const totalCapacity = currentParkingData.reduce((sum, area) => sum + area.totalSpots, 0);
  const totalOccupied = currentParkingData.reduce((sum, area) => sum + area.occupiedSpots, 0);
  const avgStayTime = currentParkingData.length > 0
    ? (currentParkingData.reduce((sum, area) => sum + area.historicalDwellTime, 0) / currentParkingData.length).toFixed(1)
    : '0.0';
  const estimatedRevenue = Math.floor(totalOccupied * 30);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <PageHeader
          title="Smart Parking Management"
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
            apiBaseUrl={`${BASE_URL}/devices/parking`}
            initialCity={navState?.selectedCity}
            initialArea={navState?.selectedArea}
          />
        </div>
      </div>

      {/* Analytics Section housing KPI cards */}
      {(activeSection === 'all' || activeSection === 'analytics') && (
        <SmartParkingAnalytics city={selectedCity} area={selectedColony}>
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
        </SmartParkingAnalytics>
      )}

      {/* Parking Zones & Bays Card */}
      {(activeSection === 'all' || activeSection === 'zones') && (
        <TooltipProvider>
          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-200">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-0">
                <div className="space-y-1">
                  <h3 className="relative pl-3.5 font-bold text-base sm:text-lg text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
                    Area Monitoring Details ({currentParkingData.length} Zones Total)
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

                  <Button size="sm" className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white shadow-[0_3px_12px_rgba(8,183,194,0.28)] shrink-0 transition-all cursor-pointer" onClick={() => navigate('/device-management/provisioning', { state: { deviceType: 'parking' } })}>
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 transition-transform group-hover:rotate-90" />
                    Create Zone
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

              {loading && (
                <Alert className="mt-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>Loading parking zone data...</AlertDescription>
                </Alert>
              )}
              {error && (
                <Alert variant="destructive" className="mt-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {!loading && currentParkingData.length === 0 && !error && (
                <EmptyState
                  icon={Car}
                  title="No Parking Zones Found"
                  description={selectedColony ? `No parking zones registered in ${selectedColony}, ${selectedCity}.` : "Please select a City and Area from the filters above to view parking zones."}
                  actionLabel="Provision Zone"
                  actionHref="/device-management/provisioning"
                />
              )}

              {!loading && currentParkingData.length > 0 && displayMode === 'table' && (
                <div className="rounded-lg border border-border overflow-hidden mt-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 text-left font-semibold">Zone</th>
                          <th className="px-4 py-3 text-left font-semibold">Status</th>
                          <th className="px-4 py-3 text-left font-semibold">Total Slots</th>
                          <th className="px-4 py-3 text-left font-semibold">Available</th>
                          <th className="px-4 py-3 text-left font-semibold">Occupied</th>
                          <th className="px-4 py-3 text-left font-semibold">Tariff</th>
                          <th className="px-4 py-3 text-left font-semibold">Peak Utilization</th>
                          <th className="px-4 py-3 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {paginatedData.map((area) => (
                          <tr key={area.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-foreground">{area.id}</div>
                              <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                                <span>{area.name || area.id}</span>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyDeviceId(area.id, e)}
                                  className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                  title="Copy Zone ID"
                                >
                                  {copiedId === area.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {getStatusBadge(area.status)}
                            </td>
                            <td className="px-4 py-3 font-semibold tabular-nums text-foreground">
                              {area.totalSpots}
                            </td>
                            <td className="px-4 py-3 tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                              {area.availableSpots}
                            </td>
                            <td className={`px-4 py-3 tabular-nums font-semibold ${area.occupiedSpots === 0 ? 'text-slate-600 dark:text-slate-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {area.occupiedSpots}
                            </td>
                            <td className="px-4 py-3 tabular-nums text-foreground font-medium">
                              ₹{area.ratePerHour}/hr
                            </td>
                            <td className="px-4 py-3 text-xs text-muted-foreground" title={area.peakHours || "No Occupancy Data"}>
                              {area.peakHours || "—"}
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
                                    <ManageZoneDialog
                                      city={area.city}
                                      area={area.area}
                                      zone={area.id}
                                      onSlotChanged={fetchParkingData}
                                      trigger={
                                        <div className="w-full">
                                          <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer gap-2">
                                            <Edit className="h-3.5 w-3.5 text-slate-600" />
                                            <span>Edit Zone</span>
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
                                    <AlertDialogTitle>Are you sure you want to delete this parking zone?</AlertDialogTitle>
                                    <AlertDialogDescription className="space-y-2">
                                      <p>This deletes every slot device in this zone. This action cannot be undone.</p>
                                      <p><strong>Zone Name:</strong> {area.id}</p>
                                      <p><strong>Location:</strong> {area.area}, {area.city}</p>
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteZone(area)}>
                                      Delete Zone
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {!loading && currentParkingData.length > 0 && displayMode === 'grid' && (
                <>
                  <div className="pr-2 mt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
                      {paginatedData.map((area) => (
                        <Card key={area.id} className="border border-[rgba(8,166,195,0.22)] bg-[linear-gradient(180deg,#FFFFFF_0%,rgba(240,253,250,0.35)_100%)] shadow-[0_4px_18px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] rounded-[14px] hover:border-[rgba(8,183,194,0.45)] hover:shadow-[0_10px_28px_-4px_rgba(8,183,194,0.2),0_4px_12px_-2px_rgba(0,0,0,0.06)] dark:rounded-[12px] dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] dark:border dark:border-[#0096C7]/50 dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] dark:hover:border-[#00D2FF]/80 transition-[box-shadow,border-color] duration-200 flex flex-col justify-between overflow-hidden">
                          <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3 flex-1 flex flex-col justify-between">
                            {/* 1. Header: Icon + Title + Actions */}
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className="w-[38px] h-[38px] min-w-[38px] min-h-[38px] rounded-[9px] flex items-center justify-center bg-[linear-gradient(135deg,#0BB8A1_0%,#08B7C2_50%,#0E7390_100%)] text-white shadow-[0_4px_12px_rgba(8,183,194,0.35)] border border-white/25 shrink-0 transition-transform hover:scale-105">
                                    <Car className="h-5 w-5 text-white stroke-[2.2]" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="text-foreground text-sm sm:text-base font-bold line-clamp-2 leading-snug break-words" title={area.id}>
                                      {area.id}
                                    </h3>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="text-xs font-mono text-muted-foreground truncate" title={area.name || area.id}>
                                        {area.name || area.id}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => handleCopyDeviceId(area.id, e)}
                                        className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                                        title="Copy Zone ID"
                                      >
                                        {copiedId === area.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* 3-dot overflow menu (C-05) */}
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <AlertDialog>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer" title="Zone Actions">
                                          <MoreVertical className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="w-40 bg-card border-border shadow-lg z-50">
                                        <ManageZoneDialog
                                          city={area.city}
                                          area={area.area}
                                          zone={area.id}
                                          onSlotChanged={fetchParkingData}
                                          trigger={
                                            <div className="w-full">
                                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer gap-2">
                                                <Edit className="h-3.5 w-3.5 text-slate-600" />
                                                <span>Edit Zone</span>
                                              </DropdownMenuItem>
                                            </div>
                                          }
                                        />
                                        <AlertDialogTrigger asChild>
                                          <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer gap-2">
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>Delete Zone</span>
                                          </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                      </DropdownMenuContent>
                                    </DropdownMenu>

                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure you want to delete this parking zone?</AlertDialogTitle>
                                        <AlertDialogDescription className="space-y-2">
                                          <p>This deletes every slot device in this zone. This action cannot be undone.</p>
                                          <p><strong>Zone Name:</strong> {area.id}</p>
                                          <p><strong>Location:</strong> {area.area}, {area.city}</p>
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteZone(area)}>
                                          Delete Zone
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </div>

                              {/* Status Badge + Date */}
                              <div className="flex items-center justify-between pt-0.5 gap-1.5 flex-wrap">
                                {getStatusBadge(area.status)}
                                <span className="text-[11px] sm:text-xs text-muted-foreground whitespace-nowrap">
                                  Today, {area.date ? format(new Date(`${area.date}T00:00:00`), 'MMM d') : '—'}
                                </span>
                              </div>
                            </div>

                            {/* 2. Soft Occupancy KPI Metrics */}
                            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                              {/* Available KPI */}
                              <div className="flex flex-col items-center justify-center py-2 px-2.5 rounded-[9px] bg-[rgba(8,183,194,0.05)] hover:bg-[rgba(8,183,194,0.12)] border border-[rgba(8,166,195,0.16)] hover:border-[rgba(8,166,195,0.32)] text-center transition-colors min-w-0">
                                <span className="text-[11px] sm:text-xs text-muted-foreground font-semibold uppercase tracking-wider truncate w-full">
                                  Available
                                </span>
                                <span className="text-base sm:text-lg font-bold tracking-tight text-[#0E7390] dark:text-[#2DD4BF] mt-0.5 tabular-nums">
                                  {area.availableSpots}
                                </span>
                              </div>

                              {/* Occupied KPI: neutral when 0 spots per C-08 */}
                              <div className="flex flex-col items-center justify-center py-2 px-2.5 rounded-[9px] bg-[rgba(8,183,194,0.05)] hover:bg-[rgba(8,183,194,0.12)] border border-[rgba(8,166,195,0.16)] hover:border-[rgba(8,166,195,0.32)] text-center transition-colors min-w-0">
                                <span className="text-[11px] sm:text-xs text-muted-foreground font-semibold uppercase tracking-wider truncate w-full">
                                  Occupied
                                </span>
                                <span className={`text-base sm:text-lg font-bold tracking-tight ${area.occupiedSpots === 0 ? 'text-slate-600 dark:text-slate-400' : 'text-rose-600 dark:text-rose-400'} mt-0.5 tabular-nums`}>
                                  {area.occupiedSpots}
                                </span>
                              </div>
                            </div>

                            {/* 3. Parking Layout Section */}
                            <div className="p-2.5 rounded-[10px] bg-[rgba(8,183,194,0.04)] border border-[rgba(8,166,195,0.15)] flex flex-col gap-2 my-0.5">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs sm:text-sm font-semibold text-foreground whitespace-nowrap">
                                  Parking Layout
                                </span>
                                <Badge variant="outline" className="px-1.5 py-0 text-[10px] sm:text-[11px] font-normal text-muted-foreground rounded-sm border-border/40 bg-transparent whitespace-nowrap shrink-0">
                                  {area.totalSpots} Total Slots
                                </Badge>
                              </div>

                              <div className="grid grid-cols-10 gap-1 justify-center justify-items-center py-0.5 max-w-[220px] mx-auto">
                                {generateParkingGrid(area.totalSpots, area.occupiedSpots, area.partiallyBookedSpots)}
                              </div>

                              <div className="flex items-center justify-center gap-2 sm:gap-3 pt-1.5 border-t border-[rgba(8,166,195,0.12)] text-[10px] sm:text-[11px] text-muted-foreground flex-wrap">
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 rounded-[2px] bg-[#10b981] shrink-0" />
                                  <span className="whitespace-nowrap">Available</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 rounded-[2px] bg-[#f59e0b] shrink-0" />
                                  <span className="whitespace-nowrap">Partial</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 rounded-[2px] bg-[#F87171] shrink-0" />
                                  <span className="whitespace-nowrap">Occupied</span>
                                </div>
                              </div>
                            </div>

                            {/* 4. Peak Utilization Row (prevent truncation with tooltip C-08) */}
                            <div className="px-2 py-1.5 flex items-center justify-between gap-2 min-w-0 rounded-md bg-[rgba(8,183,194,0.04)] border border-[rgba(8,166,195,0.1)]">
                              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground shrink-0">
                                <TrendingUp className="h-3.5 w-3.5 text-[#08B7C2] shrink-0" />
                                <span>Peak Utilization</span>
                              </div>
                              <span className="text-[11px] sm:text-xs font-semibold text-foreground truncate text-right max-w-[55%]" title={area.peakHours || "No Occupancy Data"}>
                                {area.peakHours || "No Occupancy Data"}
                              </span>
                            </div>

                            {/* 5. Book Parking Spot CTA Button */}
                            <Button
                              size="sm"
                              className="w-full h-9 px-3.5 gap-2 rounded-lg text-[0.82rem] tracking-tight font-semibold flex items-center justify-center bg-[linear-gradient(135deg,#0BB8A1_0%,#08B7C2_100%)] text-white shadow-[0_2px_8px_rgba(8,183,194,0.3)] hover:shadow-[0_4px_14px_rgba(8,183,194,0.45)] hover:brightness-105 cursor-pointer transition-all border-none"
                              onClick={() => navigate('/parking/book', {
                                state: {
                                  zoneName: area.name,
                                  city: area.city,
                                  area: area.area,
                                  zone: area.id,
                                  ratePerHour: area.ratePerHour,
                                  availableSpots: area.availableSpots
                                }
                              })}
                            >
                              <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                              <span>Book Parking Spot</span>
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {totalPages > 1 && (
                <Pagination className="pt-4">
                  <PaginationContent>
                    {currentPage > 1 && (
                      <PaginationItem>
                        <PaginationPrevious onClick={() => setCurrentPage(p => p - 1)} />
                      </PaginationItem>
                    )}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <PaginationItem key={page}>
                        <PaginationLink
                          onClick={() => setCurrentPage(page)}
                          isActive={currentPage === page}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    {currentPage < totalPages && (
                      <PaginationItem>
                        <PaginationNext onClick={() => setCurrentPage(p => p + 1)} />
                      </PaginationItem>
                    )}
                  </PaginationContent>
                </Pagination>
              )}
            </div>
          </div>
        </TooltipProvider>
      )}

      {/* Statistics & Insights */}
      {(activeSection === 'all' || activeSection === 'diagnostics') && (
        <div className="monitoring-stats-kpi-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 mb-8 pb-4">
          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-250">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#08B7C2]">{totalCapacity}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <Users className="h-4 w-4 shrink-0 text-[#08B7C2]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Total Capacity</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Parking Spots (Across {currentParkingData.length} zones)</p>
          </div>

          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-amber-500/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-amber-400 hover:border-t-[#0BB8A1] dark:hover:border-amber-400/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(245,158,11,0.18)] transition-all duration-250">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#F59E0B]">{totalOccupied}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <Car className="h-4 w-4 shrink-0 text-[#F59E0B]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Currently Occupied</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">{totalCapacity > 0 ? ((totalOccupied / totalCapacity) * 100).toFixed(1) : 0}% occupancy</p>
          </div>

          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-250">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#0B8FAB]">{avgStayTime}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <Clock className="h-4 w-4 shrink-0 text-[#0B8FAB]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Avg. Stay Time</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Hours across all zones</p>
          </div>

          <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-emerald-500/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-emerald-400 hover:border-t-[#0BB8A1] dark:hover:border-emerald-400/80 rounded-[14px] p-5 flex flex-col items-center justify-center text-center shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(16,185,129,0.18)] transition-all duration-250">
            <p className="order-1 font-extrabold text-[2.35rem] leading-none mb-1.5 text-center tracking-[-0.02em] text-[#10B981]">₹{estimatedRevenue.toLocaleString()}</p>
            <div className="order-2 flex items-center justify-center text-center gap-1.5 mb-0.5">
              <IndianRupee className="h-4 w-4 shrink-0 text-[#10B981]" />
              <h3 className="uppercase tracking-[0.06em] text-[0.78rem] font-bold text-slate-500 dark:text-[#A0C4E8] m-0 text-center">Revenue Today</h3>
            </div>
            <p className="order-3 text-[0.75rem] text-[#0B8FAB] dark:text-[#8EA3BE] font-medium mt-1 text-center">Parking Fees (Based on ₹30/vehicle)</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartParking;