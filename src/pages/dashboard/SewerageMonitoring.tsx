import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import SmartSystemFilter from "@/components/SmartSystemFilter";
import GlassIconDefs from "@/components/common/GlassIconDefs";
import SewerManholeVisualization from "@/components/SewerManholeVisualization";
import { TimeRange, TimeRangeFilter } from "@/components/TimeRangeFilter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { BASE_URL, SEWERAGE_BASE_URL } from "@/helper/base_url";
import { apiFetch } from "@/lib/auth";
import {
  createSewerInspection,
  createSewerManhole,
  fetchSewerInspections,
  fetchSewerMaintenancePriorities,
  fetchSewerManholes,
  fetchSewerageOverview,
  fetchSewerageStatusDistribution,
  fetchSewerageTrend,
  updateSewerInspection,
  type AccumulationLevel,
  type MaintenanceActivity,
  type MaintenanceStatus,
  type ManholeCondition,
  type SewerAssessment,
  type SewerInspectionRecord,
  type SewerManholeDashboard,
  type SewerOverviewAnalytics,
  type SewerTrendPoint,
} from "@/lib/api/sewerageApi";
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Droplets,
  LayoutGrid,
  Plus,
  ShieldAlert,
  Sparkles,
  Table as TableIcon,
  TrendingUp,
  Waves,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

interface WardSummaryMeta {
  ward_no: number;
  ward_name: string;
  municipality: string;
  population_total: number;
  sewer_connections: number;
  sewer_pipeline_length_km: number;
}

const PANEL_CARD_CLASS =
  "relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_20px_rgba(0,160,230,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200";

const SECTION_HEADING_CLASS =
  "relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]";

const RISK_BADGE_CLASS: Record<string, string> = {
  Critical: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40",
  Warning: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40",
  Normal: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40",
};

const MAINTENANCE_LABELS: Record<string, string> = {
  none: "No Action",
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
};

const ACTIVITY_LABELS: Record<string, string> = {
  inspection: "Inspection",
  cleaning: "Sewer Cleaning",
  desilting: "Desilting",
  blockage_removal: "Blockage Removal",
  repair: "Structural Repair",
};

const TREND_VIEW_MAP: Record<TimeRange, string> = {
  "1d": "daily",
  "7d": "weekly",
  "1m": "monthly",
};

const DEFAULT_OVERVIEW: SewerOverviewAnalytics = {
  city: "Mangalagiri-Tadepalli",
  total_manholes: 0,
  active_devices: 0,
  offline_devices: 0,
  normal_count: 0,
  warning_count: 0,
  critical_count: 0,
  suspected_blockages: 0,
  abnormal_rising_count: 0,
  pending_maintenance: 0,
  avg_sewage_level_percent: 0,
};

const formatShortDate = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

interface SewerKPICardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue: React.ReactNode;
}

const SewerKPICard: React.FC<SewerKPICardProps> = ({ icon, label, value, subValue }) => (
  <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl p-4 sm:p-5 min-h-[150px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 transition-all duration-200 min-w-0">
    <div className="flex flex-col items-start justify-start text-left min-w-0 w-full">
      <div className="flex items-center justify-start gap-2.5 mb-1.5 min-w-0 w-full h-8 sm:h-9">
        <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
          {icon}
        </div>
        <h3 className="m-0 font-bold text-sm sm:text-[15px] xl:text-[15.5px] tracking-tight text-[#0E7390] dark:text-[#A0C4E8] whitespace-nowrap truncate" title={label}>
          {label}
        </h3>
      </div>
      <p className="m-0 font-extrabold text-[1.85rem] sm:text-[2rem] xl:text-[2.15rem] tracking-tight text-[#0F172A] dark:text-[#F8FAFC] my-1 leading-none whitespace-nowrap">
        {value}
      </p>
    </div>
    <div className="flex flex-col items-start justify-start text-left min-w-0 w-full mt-auto pt-2.5 border-t border-slate-100 dark:border-[#0096C7]/20">
      <div className="text-xs sm:text-[13px] font-semibold leading-tight m-0 whitespace-nowrap truncate w-full text-muted-foreground">
        {subValue}
      </div>
    </div>
  </div>
);

const SewerageMonitoring: React.FC = () => {
  const location = useLocation();
  const navState = location.state as { selectedCity?: string; selectedArea?: string } | null;

  const [selectedCity, setSelectedCity] = useState<string>(navState?.selectedCity || "Mangalagiri-Tadepalli");
  const [selectedArea, setSelectedArea] = useState<string>(navState?.selectedArea || "All Areas");
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  const [sensorView, setSensorView] = useState<"grid" | "table">("grid");
  const [queueView, setQueueView] = useState<"grid" | "table">("grid");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [overview, setOverview] = useState<SewerOverviewAnalytics>(DEFAULT_OVERVIEW);
  const [distribution, setDistribution] = useState({ normal: 0, warning: 0, critical: 0, blocked: 0 });
  const [trendPoints, setTrendPoints] = useState<SewerTrendPoint[]>([]);
  const [manholes, setManholes] = useState<SewerManholeDashboard[]>([]);
  const [totalManholes, setTotalManholes] = useState<number>(0);
  const [assessments, setAssessments] = useState<SewerAssessment[]>([]);
  const [inspections, setInspections] = useState<SewerInspectionRecord[]>([]);
  const [wardsMeta, setWardsMeta] = useState<WardSummaryMeta[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Add Manhole Dialog State
  const [addOpen, setAddOpen] = useState<boolean>(false);
  const [newManholeId, setNewManholeId] = useState("");
  const [newManholeTitle, setNewManholeTitle] = useState("");
  const [newManholeArea, setNewManholeArea] = useState("");
  const [newManholeDepth, setNewManholeDepth] = useState("250");

  // Log Inspection & Maintenance Dialog State
  const [inspOpen, setInspOpen] = useState<boolean>(false);
  const [inspDeviceId, setInspDeviceId] = useState<string>("");
  const [inspCondition, setInspCondition] = useState<ManholeCondition>("Good");
  const [inspSilt, setInspSilt] = useState<AccumulationLevel>("none");
  const [inspSiltCm, setInspSiltCm] = useState<string>("0");
  const [inspGrease, setInspGrease] = useState<AccumulationLevel>("none");
  const [inspBlockage, setInspBlockage] = useState<boolean>(false);
  const [inspBlockLoc, setInspBlockLoc] = useState<string>("");
  const [inspActivity, setInspActivity] = useState<MaintenanceActivity>("inspection");
  const [inspMaintStatus, setInspMaintStatus] = useState<MaintenanceStatus>("scheduled");
  const [inspCleaned, setInspCleaned] = useState<boolean>(false);
  const [inspNotes, setInspNotes] = useState<string>("");

  const handleFilterChange = useCallback((city: string | null, area: string | null) => {
    const nextCity = city || "Mangalagiri-Tadepalli";
    setSelectedCity(nextCity);
    setSelectedArea(nextCity === "All Cities" ? "All Areas" : area || "All Areas");
    setCurrentPage(1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`${BASE_URL}/wards?format=full`)
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) setWardsMeta(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const areaParam = selectedArea && selectedArea !== "All Areas" ? selectedArea : undefined;
    const cityParam = selectedCity || "Mangalagiri-Tadepalli";
    const offset = (currentPage - 1) * itemsPerPage;

    try {
      const [ovRes, distRes, trendRes, mhRes, prioRes, inspRes] = await Promise.all([
        fetchSewerageOverview(cityParam, areaParam),
        fetchSewerageStatusDistribution(cityParam, areaParam),
        fetchSewerageTrend(cityParam, areaParam, TREND_VIEW_MAP[timeRange]),
        fetchSewerManholes(cityParam, areaParam, itemsPerPage, offset),
        fetchSewerMaintenancePriorities(cityParam, areaParam),
        fetchSewerInspections({ city: cityParam, area: areaParam, limit: 60 }),
      ]);

      if (ovRes.ok) setOverview(await ovRes.json());
      else setOverview(DEFAULT_OVERVIEW);

      if (distRes.ok) {
        const d = await distRes.json();
        setDistribution(d.distribution || { normal: 0, warning: 0, critical: 0, blocked: 0 });
      }
      if (trendRes.ok) {
        const t = await trendRes.json();
        setTrendPoints(t.trend || []);
      }
      if (mhRes.ok) {
        const m = await mhRes.json();
        setManholes(m.data || []);
        setTotalManholes(Number(m.total || 0));
      } else {
        setManholes([]);
        setTotalManholes(0);
      }
      if (prioRes.ok) {
        const p = await prioRes.json();
        setAssessments(p.assessments || []);
      } else {
        setAssessments([]);
      }
      if (inspRes.ok) {
        setInspections(await inspRes.json());
      } else {
        setInspections([]);
      }
    } catch (err) {
      console.error("Failed to load sewerage monitoring data:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedCity, selectedArea, timeRange, currentPage]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success(`Copied Device ID: ${id}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openInspectionModal = (deviceId?: string) => {
    const defaultId = deviceId || assessments[0]?.device_id || manholes[0]?.device_id || "";
    setInspDeviceId(defaultId);
    setInspCondition("Good");
    setInspSilt("none");
    setInspSiltCm("0");
    setInspGrease("none");
    setInspBlockage(false);
    setInspBlockLoc("");
    setInspActivity("inspection");
    setInspMaintStatus("scheduled");
    setInspCleaned(false);
    setInspNotes("");
    setInspOpen(true);
  };

  const handleSubmitManhole = async (e: React.FormEvent) => {
    e.preventDefault();
    const areaToUse = newManholeArea.trim() || (selectedArea !== "All Areas" ? selectedArea : "Rajarajeswari Nagar");
    if (!newManholeId.trim() || !newManholeTitle.trim()) {
      toast.error("Please enter a Manhole ID and Name.");
      return;
    }
    try {
      const res = await createSewerManhole({
        device_id: newManholeId.trim(),
        title: newManholeTitle.trim(),
        city: selectedCity === "All Cities" ? "Mangalagiri-Tadepalli" : selectedCity,
        area: areaToUse,
        manhole_depth: Number(newManholeDepth) || 250,
        warning_level_percent: 70,
        critical_level_percent: 85,
        location: { latitude: 16.4819, longitude: 80.6097 },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to add manhole sensor.");
      }
      toast.success(`Manhole "${newManholeTitle.trim()}" added.`);
      setAddOpen(false);
      setNewManholeId("");
      setNewManholeTitle("");
      setNewManholeArea("");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add manhole sensor.");
    }
  };

  const handleSubmitInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspDeviceId) {
      toast.error("Please select a manhole.");
      return;
    }
    try {
      const res = await createSewerInspection(inspDeviceId, {
        manhole_condition: inspCondition,
        silt_level: inspSilt,
        silt_depth_cm: Number(inspSiltCm) || 0,
        grease_debris_level: inspGrease,
        blockage_observed: inspBlockage,
        blockage_location: inspBlockLoc.trim() || undefined,
        maintenance_activity: inspActivity,
        maintenance_status: inspCleaned ? "completed" : inspMaintStatus,
        cleaning_performed: inspCleaned,
        notes: inspNotes.trim() || undefined,
      });
      if (!res.ok) throw new Error("Failed to save inspection record.");
      toast.success("Inspection and maintenance record saved.");
      setInspOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save inspection.");
    }
  };

  const handleMarkCleanedQuick = async (deviceId: string, title: string) => {
    try {
      const res = await createSewerInspection(deviceId, {
        manhole_condition: "Good",
        silt_level: "none",
        silt_depth_cm: 0,
        grease_debris_level: "none",
        blockage_observed: false,
        maintenance_activity: "desilting",
        maintenance_status: "completed",
        cleaning_performed: true,
        notes: `Blockage cleared and manhole desilted (${title}).`,
      });
      if (!res.ok) throw new Error("Failed to mark manhole cleaned.");
      toast.success(`"${title}" cleared and marked as cleaned.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update maintenance status.");
    }
  };

  const handleUpdateMaintenanceStatus = async (inspectionId: string, nextStatus: MaintenanceStatus) => {
    try {
      const res = await updateSewerInspection(inspectionId, {
        maintenance_status: nextStatus,
        cleaning_performed: nextStatus === "completed",
      });
      if (!res.ok) throw new Error("Failed to update maintenance status.");
      toast.success(`Maintenance status updated to ${MAINTENANCE_LABELS[nextStatus]}.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update maintenance status.");
    }
  };

  const riskDonutData = useMemo(
    () => [
      { name: "Normal", value: distribution.normal, color: "#22c55e" },
      { name: "Warning", value: distribution.warning, color: "#f59e0b" },
      { name: "Critical", value: distribution.critical, color: "#ef4444" },
      { name: "Blocked", value: distribution.blocked, color: "#a855f7" },
    ],
    [distribution]
  );

  const totalDonutCount = useMemo(
    () => riskDonutData.reduce((acc, item) => acc + item.value, 0),
    [riskDonutData]
  );

  const formattedTrend = useMemo(
    () =>
      trendPoints.map((pt) => ({
        dateLabel: new Date(`${pt.timestamp}T00:00:00`).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        sewageLevel: pt.average_sewage_level_percent ?? 0,
      })),
    [trendPoints]
  );

  const priorityChartData = useMemo(
    () =>
      assessments.slice(0, 8).map((item) => ({
        name: item.title.length > 16 ? `${item.title.slice(0, 14)}…` : item.title,
        urgency_score: item.risk_score,
        risk_class: item.overflow_risk_class,
      })),
    [assessments]
  );

  const activeWardMeta = useMemo(() => {
    if (!selectedArea || selectedArea === "All Areas") return null;
    const norm = selectedArea.trim().toLowerCase();
    return (
      wardsMeta.find(
        (w) =>
          w.ward_name.trim().toLowerCase() === norm &&
          (selectedCity === "All Cities" ||
            w.municipality.trim().toLowerCase() === selectedCity.trim().toLowerCase())
      ) || null
    );
  }, [wardsMeta, selectedArea, selectedCity]);

  const activeScopeLabel =
    selectedArea && selectedArea !== "All Areas"
      ? `${selectedArea}, ${selectedCity}`
      : selectedCity;

  const totalPages = Math.max(1, Math.ceil(totalManholes / itemsPerPage));

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <GlassIconDefs />

      {/* Header matching Smart Systems pages */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <PageHeader
          title="Sewerage Monitoring"
          titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
          subtitle={
            <>
              Continuous manhole-level telemetry, blockage identification, and overflow prevention across{" "}
              <span className="font-semibold text-foreground">{activeScopeLabel}</span>.
            </>
          }
        />
        <div className="w-full lg:w-auto shrink-0">
          <SmartSystemFilter
            type="both"
            onFilterChange={handleFilterChange}
            apiBaseUrl={`${SEWERAGE_BASE_URL}/devices/sewerages`}
            initialCity={navState?.selectedCity}
            initialArea={navState?.selectedArea}
            includeAllWards={true}
            defaultAllAreas={true}
          />
        </div>
      </div>

      {/* 5 Smart Systems KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3">
        <SewerKPICard
          icon={<Waves />}
          label="Monitored Manholes"
          value={loading ? "—" : String(overview.total_manholes)}
          subValue={
            <>
              <span className="text-emerald-500">{overview.normal_count} Normal</span>
              <span className="text-muted-foreground"> • </span>
              <span className="text-rose-500">{overview.critical_count} Critical</span>
            </>
          }
        />
        <SewerKPICard
          icon={<ShieldAlert />}
          label="Overflow Risk"
          value={loading ? "—" : String(overview.critical_count + overview.warning_count)}
          subValue={
            <>
              <span className="text-rose-500">{overview.critical_count} Critical</span>
              <span className="text-muted-foreground"> • </span>
              <span className="text-amber-500">{overview.warning_count} Warning</span>
            </>
          }
        />
        <SewerKPICard
          icon={<AlertTriangle />}
          label="Suspected Blockages"
          value={loading ? "—" : String(overview.suspected_blockages)}
          subValue="Threshold & stagnation analysis"
        />
        <SewerKPICard
          icon={<TrendingUp />}
          label="Abnormal Rising"
          value={loading ? "—" : String(overview.abnormal_rising_count)}
          subValue={`Avg fill ${overview.avg_sewage_level_percent.toFixed(1)}%`}
        />
        <SewerKPICard
          icon={<Wrench />}
          label="Pending Maintenance"
          value={loading ? "—" : String(overview.pending_maintenance)}
          subValue="Cleaning, desilting & repair"
        />
      </div>

      {/* Analytics Header + Ward Civic Metadata */}
      <div className="flex flex-col mt-2 mb-1 gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={SECTION_HEADING_CLASS}>Overflow &amp; Blockage Analytics</h2>
          {activeWardMeta && (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#08A6C3]/25 dark:border-[#0096C7]/40 bg-[#08B7C2]/10 dark:bg-[#071F3B] px-3 py-1 text-xs font-semibold text-[#0E7390] dark:text-[#38bdf8]">
              <span>Ward #{activeWardMeta.ward_no}</span>
              <span className="text-muted-foreground">•</span>
              <span>{Number(activeWardMeta.sewer_pipeline_length_km).toFixed(2)} km Sewers</span>
              <span className="text-muted-foreground">•</span>
              <span>{activeWardMeta.sewer_connections.toLocaleString()} Connections</span>
              <span className="text-muted-foreground">•</span>
              <span>{activeWardMeta.population_total.toLocaleString()} Residents</span>
            </div>
          )}
        </div>
        <p className="app-body-text text-muted-foreground">
          Real-time sewage levels and overflow risk classification for{" "}
          <span className="font-semibold text-foreground">{activeScopeLabel}</span>.
        </p>
      </div>

      {/* 3 Analytics Charts: Donut | Sewage Level Trend | Priority Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Overflow Risk Classification Donut */}
        <div className={`${PANEL_CARD_CLASS} flex flex-col`}>
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
            <h3 className={`${SECTION_HEADING_CLASS} text-base`}>Overflow Risk Classification</h3>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5 pl-3.5">
              Normal, Warning, Critical, and Blocked manholes.
            </p>
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col items-center justify-center min-h-[250px]">
            <div className="w-full h-[180px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskDonutData}
                    cx="50%"
                    cy="50%"
                    innerRadius="58%"
                    outerRadius="85%"
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                    stroke="transparent"
                  >
                    {riskDonutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "rgba(9, 23, 41, 0.96)",
                      borderColor: "rgba(0, 150, 199, 0.4)",
                      borderRadius: "8px",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-foreground tabular-nums">{totalDonutCount}</span>
                <span className="text-[11px] font-semibold text-muted-foreground">Manholes</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs mt-2">
              {riskDonutData.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-muted-foreground">{item.name}:</span>
                  <span className="font-bold text-foreground tabular-nums">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sewage Level Trend */}
        <div className={`${PANEL_CARD_CLASS} flex flex-col`}>
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20 flex items-center justify-between gap-2">
            <div>
              <h3 className={`${SECTION_HEADING_CLASS} text-base`}>Sewage Level Trend</h3>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5 pl-3.5">
                Average sewage fill percentage over time.
              </p>
            </div>
            <TimeRangeFilter value={timeRange} onChange={setTimeRange} />
          </div>
          <div className="p-4 sm:p-5 flex-1 min-h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={formattedTrend} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="sewageFillGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#08B7C2" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#08B7C2" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "rgba(9, 23, 41, 0.96)",
                    borderColor: "rgba(0, 150, 199, 0.4)",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sewageLevel"
                  name="Sewage Level (%)"
                  stroke="#08B7C2"
                  strokeWidth={2.5}
                  fill="url(#sewageFillGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Maintenance Manholes Chart */}
        <div className={`${PANEL_CARD_CLASS} flex flex-col`}>
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
            <h3 className={`${SECTION_HEADING_CLASS} text-base`}>Maintenance Priority</h3>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5 pl-3.5">
              Manholes ranked by urgency for inspection &amp; cleaning.
            </p>
          </div>
          <div className="p-4 sm:p-5 flex-1 min-h-[250px]">
            {priorityChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No manhole assessments found for {activeScopeLabel}.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityChartData} margin={{ top: 8, right: 10, left: -16, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-18} textAnchor="end" interval={0} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "rgba(9, 23, 41, 0.96)",
                      borderColor: "rgba(0, 150, 199, 0.4)",
                      borderRadius: "8px",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="urgency_score" name="Urgency Score" radius={[5, 5, 0, 0]} barSize={22}>
                    {priorityChartData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          entry.risk_class === "Critical"
                            ? "#ef4444"
                            : entry.risk_class === "Warning"
                            ? "#f59e0b"
                            : "#08B7C2"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 1: Manhole-Level Monitoring Cards / Table */}
      <div className={PANEL_CARD_CLASS}>
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <h3 className={`${SECTION_HEADING_CLASS} text-base sm:text-lg`}>
              Manhole-Level Monitoring ({totalManholes} Sensors Total)
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] pl-3.5">
              Live ultrasonic sewage depth, rising patterns, and overflow risk across{" "}
              <span className="font-semibold text-foreground">{activeScopeLabel}</span>.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30">
              <button
                type="button"
                onClick={() => setSensorView("grid")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  sensorView === "grid"
                    ? "bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setSensorView("table")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  sensorView === "table"
                    ? "bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>

            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white cursor-pointer">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Manhole
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Register Sewer Manhole Sensor</DialogTitle>
                  <DialogDescription>
                    Add an ultrasonic manhole sensor to monitor sewage levels and detect blockages.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitManhole} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="mh-id">Sensor ID</Label>
                    <Input id="mh-id" placeholder="e.g. sew_mh_101" value={newManholeId} onChange={(e) => setNewManholeId(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="mh-title">Manhole Name</Label>
                    <Input id="mh-title" placeholder="e.g. MH-12 Main Bazaar Junction" value={newManholeTitle} onChange={(e) => setNewManholeTitle(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="mh-area">Ward / Area</Label>
                      <Input
                        id="mh-area"
                        placeholder={selectedArea !== "All Areas" ? selectedArea : "Rajarajeswari Nagar"}
                        value={newManholeArea}
                        onChange={(e) => setNewManholeArea(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="mh-depth">Manhole Depth (cm)</Label>
                      <Input id="mh-depth" type="number" min="50" max="1000" value={newManholeDepth} onChange={(e) => setNewManholeDepth(e.target.value)} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                    <Button type="submit">Save Manhole</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {manholes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#08A6C3]/25 dark:border-[#0096C7]/35 p-10 text-center text-sm text-muted-foreground">
              No manhole sensors registered for {activeScopeLabel}.
            </div>
          ) : sensorView === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
              {manholes.map((m) => {
                const level = m.real_time_kpis.sewage_level_percent;
                const risk = m.real_time_kpis.overflow_risk_class;
                const blocked = m.historical_kpis.is_blockage_detected;
                const riseRate = m.historical_kpis.rate_of_rise_percent_per_min;
                const filledCm = Math.round((level / 100) * m.manhole_depth);
                const sensorStatus = (m.raw_metrics.device_status || "online").toLowerCase();

                const borderTone =
                  risk === "Critical" || blocked
                    ? "border-2 !border-rose-400 shadow-[0_0_8px_rgba(248,113,113,0.2)] dark:!border-rose-400/90"
                    : risk === "Warning"
                    ? "border border-amber-400/60"
                    : "border border-[#08A6C3]/20 dark:border-[#0096C7]/50";

                return (
                  <Card
                    key={m.device_id}
                    className={`bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] rounded-[14px] dark:rounded-[16px] overflow-hidden ${borderTone}`}
                  >
                    <div className="flex flex-row p-3.5 gap-3 h-full items-center">
                      <div className="w-[82px] shrink-0 flex flex-col items-center justify-center">
                        <SewerManholeVisualization
                          level={level}
                          warningThreshold={m.warning_level_percent}
                          criticalThreshold={m.critical_level_percent}
                          riskClass={risk}
                          manholeDepth={m.manhole_depth}
                          sensorStatus={sensorStatus}
                          id={m.device_id}
                        />
                        <span className="text-[10px] font-medium text-muted-foreground mt-1">Sewage Fill</span>
                        <span className="text-base font-extrabold tabular-nums text-foreground">
                          {level.toFixed(1)}%
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between h-full space-y-2">
                        <div>
                          <div className="flex items-start justify-between gap-1.5">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1" title={m.title || m.device_id}>
                              {m.title || m.device_id}
                            </h4>
                            <Badge variant="outline" className={`shrink-0 text-[10px] font-bold ${RISK_BADGE_CLASS[risk] || ""}`}>
                              {risk}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground">
                            <span className="truncate">{m.area}</span>
                            <span>•</span>
                            <button
                              type="button"
                              onClick={() => handleCopyId(m.device_id)}
                              className="inline-flex items-center gap-1 font-mono hover:text-foreground cursor-pointer"
                              title="Copy Sensor ID"
                            >
                              <span>{m.device_id}</span>
                              {copiedId === m.device_id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {filledCm}/{Math.round(m.manhole_depth)} cm
                            </Badge>
                            {blocked && (
                              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                Blockage Suspected
                              </Badge>
                            )}
                            {m.real_time_kpis.is_abnormal_rise && (
                              <Badge className="text-[10px] px-1.5 py-0 bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40">
                                Abnormal Rise
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-center pt-2 border-t border-slate-100 dark:border-slate-800/70">
                          <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 p-1.5">
                            <span className="block text-[10px] text-muted-foreground">Depth Filled</span>
                            <span className="text-[11px] font-bold tabular-nums text-foreground">
                              {filledCm} cm
                            </span>
                          </div>
                          <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 p-1.5">
                            <span className="block text-[10px] text-muted-foreground">Rise Rate</span>
                            <span className={`text-[11px] font-bold tabular-nums ${riseRate > 2 ? "text-amber-500" : "text-foreground"}`}>
                              {riseRate.toFixed(2)}%/m
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-[#08A6C3]/20 dark:border-[#0096C7]/30 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-[#071F3B]/90 border-b border-slate-200 dark:border-[#0096C7]/30 text-xs uppercase text-slate-600 dark:text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3 text-left font-bold">Manhole &amp; Ward</th>
                      <th className="px-4 py-3 text-left font-bold">Sewage Level</th>
                      <th className="px-4 py-3 text-left font-bold">Depth / Limit</th>
                      <th className="px-4 py-3 text-left font-bold">Rise Rate</th>
                      <th className="px-4 py-3 text-left font-bold">Overflow Risk</th>
                      <th className="px-4 py-3 text-left font-bold">Blockage</th>
                      <th className="px-4 py-3 text-right font-bold">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#0096C7]/20">
                    {manholes.map((m) => (
                      <tr key={m.device_id} className="hover:bg-[#08B7C2]/5 dark:hover:bg-[#0D2038]/60">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-foreground">{m.title || m.device_id}</div>
                          <div className="text-xs text-muted-foreground">{m.area}</div>
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums">
                          {m.real_time_kpis.sewage_level_percent.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {Math.round((m.real_time_kpis.sewage_level_percent / 100) * m.manhole_depth)} / {Math.round(m.manhole_depth)} cm
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          {m.historical_kpis.rate_of_rise_percent_per_min.toFixed(2)}%/min
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={RISK_BADGE_CLASS[m.real_time_kpis.overflow_risk_class] || ""}>
                            {m.real_time_kpis.overflow_risk_class}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          {m.historical_kpis.is_blockage_detected ? (
                            <span className="text-rose-600 dark:text-rose-400">Suspected</span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">Clear</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs cursor-pointer" onClick={() => openInspectionModal(m.device_id)}>
                            Log Inspection
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#0096C7]/20">
              <Pagination>
                <PaginationContent>
                  {currentPage > 1 && (
                    <PaginationItem>
                      <PaginationPrevious onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="cursor-pointer" />
                    </PaginationItem>
                  )}
                  {[...Array(totalPages)].map((_, idx) => {
                    const page = idx + 1;
                    if (page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1) {
                      return (
                        <PaginationItem key={page}>
                          <PaginationLink isActive={currentPage === page} onClick={() => setCurrentPage(page)} className="cursor-pointer">
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    }
                    return null;
                  })}
                  {currentPage < totalPages && (
                    <PaginationItem>
                      <PaginationNext onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="cursor-pointer" />
                    </PaginationItem>
                  )}
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Sewer Blockage, Inspection & Maintenance Prioritisation */}
      <div className={PANEL_CARD_CLASS}>
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h3 className={`${SECTION_HEADING_CLASS} text-base sm:text-lg`}>
              Sewer Inspection, Blockage &amp; Maintenance Prioritisation
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] pl-3.5">
              Ranked manholes requiring preventive desilting, cleaning, blockage removal, or repair in{" "}
              <span className="font-semibold text-foreground">{activeScopeLabel}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30">
              <button
                type="button"
                onClick={() => setQueueView("grid")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  queueView === "grid"
                    ? "bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setQueueView("table")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  queueView === "table"
                    ? "bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>

            <Button
              size="sm"
              className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white cursor-pointer"
              onClick={() => openInspectionModal()}
            >
              <ClipboardCheck className="h-4 w-4 mr-1.5" />
              Log Inspection &amp; Work
            </Button>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <Tabs defaultValue="priority" className="w-full">
            <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 bg-slate-100 dark:bg-[#071F3B]">
              <TabsTrigger value="priority" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                <Wrench className="h-3.5 w-3.5" />
                Maintenance Queue ({assessments.length})
              </TabsTrigger>
              <TabsTrigger value="inspections" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                <ClipboardCheck className="h-3.5 w-3.5" />
                Inspections &amp; Work Log ({inspections.length})
              </TabsTrigger>
            </TabsList>

            {/* Maintenance Priority Queue */}
            <TabsContent value="priority" className="mt-4">
              {assessments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#08A6C3]/25 p-10 text-center text-sm text-muted-foreground">
                  No manholes monitored in {activeScopeLabel}.
                </div>
              ) : queueView === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
                  {assessments.map((item) => {
                    const isCritical = item.overflow_risk_class === "Critical";
                    const isWarning = item.overflow_risk_class === "Warning";
                    const cardTone = isCritical
                      ? "border-2 !border-rose-400 shadow-[0_0_10px_rgba(248,113,113,0.18)] dark:!border-rose-500/80"
                      : isWarning
                      ? "border border-amber-400/50 border-t-2 border-t-amber-500 dark:border-amber-500/60"
                      : "border border-[#08A6C3]/20 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2]";

                    return (
                      <div
                        key={item.device_id}
                        className={`bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] rounded-xl p-4 flex flex-col justify-between gap-3 ${cardTone}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#0E7390]/10 dark:bg-[#00D2FF]/15 text-[#0E7390] dark:text-[#00D2FF] tabular-nums">
                                Priority #{item.priority_rank}
                              </span>
                              {item.is_blockage_detected && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                  <AlertTriangle className="h-3 w-3" />
                                  Blocked
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate" title={item.title}>
                              {item.title}
                            </h4>
                            <p className="text-xs text-muted-foreground truncate">
                              {item.area} • Condition: {item.manhole_condition}
                            </p>
                          </div>
                          <Badge variant="outline" className={`shrink-0 font-semibold ${RISK_BADGE_CLASS[item.overflow_risk_class] || ""}`}>
                            {item.overflow_risk_class}
                          </Badge>
                        </div>

                        <div className="space-y-2.5 text-xs">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-muted-foreground">Urgency Score</span>
                              <span className="font-bold tabular-nums text-foreground">{item.risk_score}/100</span>
                            </div>
                            <Progress value={item.risk_score} className="h-1.5" />
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-1">
                            <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 p-2 text-center">
                              <span className="block text-[10px] uppercase font-semibold text-muted-foreground">Sewage</span>
                              <span className="font-bold tabular-nums">{item.sewage_level_percent.toFixed(1)}%</span>
                            </div>
                            <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 p-2 text-center">
                              <span className="block text-[10px] uppercase font-semibold text-muted-foreground">Silt</span>
                              <span className="font-bold capitalize">{item.silt_level}</span>
                            </div>
                            <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 p-2 text-center">
                              <span className="block text-[10px] uppercase font-semibold text-muted-foreground">Grease</span>
                              <span className="font-bold capitalize">{item.grease_debris_level}</span>
                            </div>
                          </div>

                          <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]" title={item.blockage_reason || item.recommended_action}>
                            {item.blockage_reason || item.recommended_action}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-[#0096C7]/20 text-xs gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-foreground block truncate">
                              {ACTIVITY_LABELS[item.maintenance_activity] || item.maintenance_activity}:{" "}
                              {MAINTENANCE_LABELS[item.maintenance_status] || item.maintenance_status}
                            </span>
                            <span className="text-[11px] text-muted-foreground block truncate">
                              Cleaned: {formatShortDate(item.last_cleaned_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs cursor-pointer"
                              onClick={() => openInspectionModal(item.device_id)}
                            >
                              Inspect
                            </Button>
                            {item.overflow_risk_class !== "Normal" && (
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 px-2 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                                onClick={() => handleMarkCleanedQuick(item.device_id, item.title)}
                              >
                                <Sparkles className="h-3 w-3 mr-1" />
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-[#08A6C3]/20 dark:border-[#0096C7]/30 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-[#071F3B]/90 border-b border-slate-200 dark:border-[#0096C7]/30 text-xs uppercase text-slate-600 dark:text-[#94A3B8]">
                        <tr>
                          <th className="px-3.5 py-3 text-left font-bold">Priority</th>
                          <th className="px-3.5 py-3 text-left font-bold">Manhole &amp; Ward</th>
                          <th className="px-3.5 py-3 text-left font-bold">Overflow Risk</th>
                          <th className="px-3.5 py-3 text-left font-bold">Urgency</th>
                          <th className="px-3.5 py-3 text-left font-bold">Condition &amp; Silt</th>
                          <th className="px-3.5 py-3 text-left font-bold">Finding &amp; Action</th>
                          <th className="px-3.5 py-3 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#0096C7]/20">
                        {assessments.map((item) => (
                          <tr key={item.device_id} className="hover:bg-[#08B7C2]/5 dark:hover:bg-[#0D2038]/60">
                            <td className="px-3.5 py-3 font-bold tabular-nums">#{item.priority_rank}</td>
                            <td className="px-3.5 py-3">
                              <div className="font-semibold text-foreground">{item.title}</div>
                              <div className="text-xs text-muted-foreground">{item.area}</div>
                            </td>
                            <td className="px-3.5 py-3">
                              <Badge variant="outline" className={RISK_BADGE_CLASS[item.overflow_risk_class] || ""}>
                                {item.overflow_risk_class}
                              </Badge>
                            </td>
                            <td className="px-3.5 py-3 min-w-[110px]">
                              <div className="text-xs font-semibold tabular-nums mb-1">{item.risk_score}/100</div>
                              <Progress value={item.risk_score} className="h-1.5" />
                            </td>
                            <td className="px-3.5 py-3 text-xs">
                              <div className="font-semibold">{item.manhole_condition}</div>
                              <div className="text-muted-foreground capitalize">
                                Silt: {item.silt_level} • Grease: {item.grease_debris_level}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 text-xs max-w-[260px]">
                              <p className="line-clamp-2 text-muted-foreground">
                                {item.blockage_reason || item.recommended_action}
                              </p>
                            </td>
                            <td className="px-3.5 py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                <Button size="sm" variant="outline" className="h-7 px-2 text-xs cursor-pointer" onClick={() => openInspectionModal(item.device_id)}>
                                  Inspect
                                </Button>
                                {item.overflow_risk_class !== "Normal" && (
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    className="h-7 px-2 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                                    onClick={() => handleMarkCleanedQuick(item.device_id, item.title)}
                                  >
                                    Clear
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Physical Inspections & Maintenance Log */}
            <TabsContent value="inspections" className="mt-4">
              <div className="rounded-xl border border-[#08A6C3]/20 dark:border-[#0096C7]/30 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-[#071F3B]/90 border-b border-slate-200 dark:border-[#0096C7]/30 text-xs uppercase text-slate-600 dark:text-[#94A3B8]">
                      <tr>
                        <th className="px-3.5 py-3 text-left font-bold">Date</th>
                        <th className="px-3.5 py-3 text-left font-bold">Manhole &amp; Inspector</th>
                        <th className="px-3.5 py-3 text-left font-bold">Condition &amp; Buildup</th>
                        <th className="px-3.5 py-3 text-left font-bold">Blockage / Notes</th>
                        <th className="px-3.5 py-3 text-left font-bold">Risk</th>
                        <th className="px-3.5 py-3 text-left font-bold">Maintenance Work</th>
                        <th className="px-3.5 py-3 text-right font-bold">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#0096C7]/20">
                      {inspections.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground text-sm">
                            No sewer inspection records logged yet for {activeScopeLabel}.
                          </td>
                        </tr>
                      ) : (
                        inspections.map((insp) => (
                          <tr key={insp.id} className="hover:bg-[#08B7C2]/5 dark:hover:bg-[#0D2038]/60">
                            <td className="px-3.5 py-3 text-xs whitespace-nowrap text-muted-foreground">
                              {formatShortDate(insp.inspected_at)}
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="font-semibold text-foreground">{insp.manhole_title || insp.device_id}</div>
                              <div className="text-xs text-muted-foreground">
                                {insp.area} • By {insp.inspector_name}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 text-xs">
                              <div>Condition: <strong>{insp.manhole_condition}</strong></div>
                              <div className="capitalize text-muted-foreground">
                                Silt: {insp.silt_level} ({insp.silt_depth_cm} cm) • Grease: {insp.grease_debris_level}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 text-xs max-w-[230px]">
                              <div className="font-semibold">
                                {insp.blockage_observed ? (
                                  <span className="text-rose-600 dark:text-rose-400">Blockage Observed</span>
                                ) : (
                                  <span className="text-emerald-600 dark:text-emerald-400">Flow Clear</span>
                                )}
                              </div>
                              {insp.blockage_location && (
                                <div className="text-muted-foreground truncate">{insp.blockage_location}</div>
                              )}
                              {insp.notes && (
                                <div className="text-muted-foreground line-clamp-1" title={insp.notes}>{insp.notes}</div>
                              )}
                            </td>
                            <td className="px-3.5 py-3">
                              <Badge variant="outline" className={`text-xs ${RISK_BADGE_CLASS[insp.observed_risk_class] || ""}`}>
                                {insp.observed_risk_class}
                              </Badge>
                            </td>
                            <td className="px-3.5 py-3 text-xs">
                              <div className="font-semibold">
                                {ACTIVITY_LABELS[insp.maintenance_activity] || insp.maintenance_activity} •{" "}
                                {MAINTENANCE_LABELS[insp.maintenance_status] || insp.maintenance_status}
                              </div>
                              {insp.cleaned_at && (
                                <div className="text-muted-foreground">
                                  {formatShortDate(insp.cleaned_at)} {insp.cleaned_by ? `(${insp.cleaned_by})` : ""}
                                </div>
                              )}
                            </td>
                            <td className="px-3.5 py-3 text-right">
                              {insp.maintenance_status !== "completed" ? (
                                <div className="inline-flex items-center gap-1.5">
                                  {insp.maintenance_status === "scheduled" && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2 text-xs cursor-pointer"
                                      onClick={() => handleUpdateMaintenanceStatus(insp.id, "in_progress")}
                                    >
                                      Start
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    className="h-7 px-2 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                                    onClick={() => handleUpdateMaintenanceStatus(insp.id, "completed")}
                                  >
                                    Complete
                                  </Button>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Done
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Log Physical Sewer Inspection & Maintenance Dialog */}
      <Dialog open={inspOpen} onOpenChange={setInspOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Log Sewer Inspection &amp; Maintenance Activity</DialogTitle>
            <DialogDescription>
              Record physical manhole condition, blockage findings, desilting, cleaning, or repair work.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitInspection} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Manhole</Label>
              <Select value={inspDeviceId} onValueChange={setInspDeviceId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select manhole" />
                </SelectTrigger>
                <SelectContent>
                  {assessments.map((a) => (
                    <SelectItem key={a.device_id} value={a.device_id}>
                      {a.title} ({a.area})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Manhole Condition</Label>
                <Select value={inspCondition} onValueChange={(v) => setInspCondition(v as ManholeCondition)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Good">Good</SelectItem>
                    <SelectItem value="Fair">Fair</SelectItem>
                    <SelectItem value="Damaged">Damaged</SelectItem>
                    <SelectItem value="Structural Defect">Structural Defect</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Maintenance Activity</Label>
                <Select value={inspActivity} onValueChange={(v) => setInspActivity(v as MaintenanceActivity)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="inspection">Inspection</SelectItem>
                    <SelectItem value="cleaning">Sewer Cleaning</SelectItem>
                    <SelectItem value="desilting">Desilting</SelectItem>
                    <SelectItem value="blockage_removal">Blockage Removal</SelectItem>
                    <SelectItem value="repair">Structural Repair</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Silt Level</Label>
                <Select value={inspSilt} onValueChange={(v) => setInspSilt(v as AccumulationLevel)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="severe">Severe</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Silt Depth (cm)</Label>
                <Input type="number" min="0" max="500" value={inspSiltCm} onChange={(e) => setInspSiltCm(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Grease / Debris</Label>
                <Select value={inspGrease} onValueChange={(v) => setInspGrease(v as AccumulationLevel)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="severe">Severe</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="text-sm font-semibold">Blockage Observed</Label>
                <p className="text-xs text-muted-foreground">Flag visible obstruction inside chamber or outlet pipe.</p>
              </div>
              <Switch checked={inspBlockage} onCheckedChange={setInspBlockage} />
            </div>

            {inspBlockage && (
              <div className="space-y-1.5">
                <Label>Blockage Location</Label>
                <Input
                  placeholder="e.g. Downstream outlet pipe (3m)"
                  value={inspBlockLoc}
                  onChange={(e) => setInspBlockLoc(e.target.value)}
                />
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="text-sm font-semibold">Cleaning / Blockage Removal Completed</Label>
                <p className="text-xs text-muted-foreground">Marks work completed and clears related active alerts.</p>
              </div>
              <Switch checked={inspCleaned} onCheckedChange={setInspCleaned} />
            </div>

            {!inspCleaned && (
              <div className="space-y-1.5">
                <Label>Maintenance Status</Label>
                <Select value={inspMaintStatus} onValueChange={(v) => setInspMaintStatus(v as MaintenanceStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Action Required</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Field Observations &amp; Notes</Label>
              <Textarea
                rows={3}
                placeholder="Observations on sewage flow, silt/grease accumulation, or repairs..."
                value={inspNotes}
                onChange={(e) => setInspNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInspOpen(false)}>Cancel</Button>
              <Button type="submit">Save Record</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SewerageMonitoring;
