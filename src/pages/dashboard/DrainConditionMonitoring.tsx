import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import SmartSystemFilter from "@/components/SmartSystemFilter";
import GlassIconDefs from "@/components/common/GlassIconDefs";
import DrainConditionPanel from "@/components/DrainConditionPanel";
import { BASE_URL, DRAINAGE_BASE_URL } from "@/helper/base_url";
import { apiFetch } from "@/lib/auth";
import {
  fetchDrainConditionPriorities,
  type DrainConditionAssessment,
  type DrainConditionOverview,
} from "@/lib/api/drainageApi";
import {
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
import {
  Activity,
  AlertTriangle,
  Droplets,
  ShieldAlert,
  Wrench,
} from "lucide-react";

interface WardSummaryMeta {
  ward_no: number;
  ward_name: string;
  municipality: string;
  population_total: number;
  builtup_percentage: number;
  drainage_length_km: number;
}

const PANEL_CARD_CLASS =
  "relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_20px_rgba(0,160,230,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200";

const SECTION_HEADING_CLASS =
  "relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]";

interface ConditionKPICardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue: React.ReactNode;
}

const ConditionKPICard: React.FC<ConditionKPICardProps> = ({ icon, label, value, subValue }) => (
  <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl p-4 sm:p-5 min-h-[150px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 transition-all duration-200 min-w-0">
    <div className="flex flex-col items-start justify-start text-left min-w-0 w-full">
      <div className="flex items-center justify-start gap-2.5 mb-1.5 min-w-0 w-full h-8 sm:h-9">
        <div className="flex items-center justify-center shrink-0 text-[#0E7390] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-[22px] sm:[&>svg]:h-[22px] [&>svg]:glass-icon-3d dark:w-8 dark:h-8 sm:dark:w-9 sm:dark:h-9 dark:rounded-full dark:bg-[#00D2FF]/15 dark:border dark:border-[#00D2FF]/30 dark:text-[#00D2FF] dark:[&>svg]:h-4 dark:[&>svg]:w-4 sm:dark:[&>svg]:h-[18px] sm:dark:[&>svg]:w-[18px]">
          {icon}
        </div>
        <h3
          className="m-0 font-bold text-sm sm:text-[15px] xl:text-[15.5px] tracking-tight text-[#0E7390] dark:text-[#A0C4E8] whitespace-nowrap truncate"
          title={label}
        >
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

const DEFAULT_OVERVIEW: DrainConditionOverview = {
  total_drains: 0,
  normal_count: 0,
  warning_count: 0,
  critical_count: 0,
  suspected_blockages: 0,
  pending_maintenance: 0,
  active_condition_alerts: 0,
};

const DrainConditionMonitoring: React.FC = () => {
  const location = useLocation();
  const navState = location.state as { selectedCity?: string; selectedArea?: string } | null;

  const [selectedCity, setSelectedCity] = useState<string>(
    navState?.selectedCity || "Mangalagiri-Tadepalli"
  );
  const [selectedArea, setSelectedArea] = useState<string>(navState?.selectedArea || "");
  const [overview, setOverview] = useState<DrainConditionOverview>(DEFAULT_OVERVIEW);
  const [assessments, setAssessments] = useState<DrainConditionAssessment[]>([]);
  const [wardsMeta, setWardsMeta] = useState<WardSummaryMeta[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const handleFilterChange = useCallback((city: string | null, area: string | null) => {
    const nextCity = city || "Mangalagiri-Tadepalli";
    setSelectedCity(nextCity);
    setSelectedArea(nextCity === "All Cities" ? "All Areas" : area || "All Areas");
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`${BASE_URL}/wards?format=full`)
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) {
          setWardsMeta(rows);
        }
      })
      .catch(() => {
        // Ward metadata is optional context
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const areaParam =
        selectedArea && selectedArea !== "All Areas" ? selectedArea : undefined;
      const res = await fetchDrainConditionPriorities(
        selectedCity || "Mangalagiri-Tadepalli",
        areaParam
      );
      if (res.ok) {
        const data = await res.json();
        setOverview(data.overview || DEFAULT_OVERVIEW);
        setAssessments(data.assessments || []);
      } else {
        setOverview(DEFAULT_OVERVIEW);
        setAssessments([]);
      }
    } catch (err) {
      console.error("Failed to load drain condition analytics:", err);
      setOverview(DEFAULT_OVERVIEW);
      setAssessments([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCity, selectedArea]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const conditionDonutData = useMemo(
    () => [
      { name: "Normal", value: overview.normal_count, color: "#22c55e" },
      { name: "Warning", value: overview.warning_count, color: "#f59e0b" },
      { name: "Critical", value: overview.critical_count, color: "#ef4444" },
    ],
    [overview]
  );

  const totalDonutCount = useMemo(
    () => conditionDonutData.reduce((acc, item) => acc + item.value, 0),
    [conditionDonutData]
  );

  const topPriorityChartData = useMemo(
    () =>
      assessments.slice(0, 8).map((a) => ({
        name: a.title.length > 16 ? `${a.title.slice(0, 14)}…` : a.title,
        fullTitle: a.title,
        urgency_score: a.risk_score,
        water_level: Number(a.water_level_percent || 0),
        condition_class: a.condition_class,
      })),
    [assessments]
  );

  const avgSiltCm = useMemo(() => {
    if (assessments.length === 0) return 0;
    const sum = assessments.reduce((acc, a) => acc + Number(a.silt_depth_cm || 0), 0);
    return sum / assessments.length;
  }, [assessments]);

  const highSiltCount = useMemo(
    () =>
      assessments.filter(
        (a) =>
          a.silt_level === "high" ||
          a.silt_level === "severe" ||
          a.solid_waste_level === "high" ||
          a.solid_waste_level === "severe"
      ).length,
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

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <GlassIconDefs />

      {/* Header matching WaterTank & DrainageMonitoring */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <PageHeader
          title="Drain Condition Monitoring"
          titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
          subtitle={
            <>
              Real-time drain health, blockage tracking, and maintenance scheduling across{" "}
              <span className="font-semibold text-foreground">{activeScopeLabel}</span>.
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
            includeAllWards={true}
            defaultAllAreas={true}
          />
        </div>
      </div>

      {/* 5 Smart Systems KPI Cards */}
      <section className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3">
          <ConditionKPICard
            icon={<Droplets />}
            label="Total Drains"
            value={loading ? "—" : String(overview.total_drains)}
            subValue={
              <>
                <span className="text-emerald-500">{overview.normal_count} Normal</span>
                <span className="text-muted-foreground"> • </span>
                <span className="text-rose-500">{overview.critical_count} Critical</span>
              </>
            }
          />
          <ConditionKPICard
            icon={<ShieldAlert />}
            label="Needs Attention"
            value={loading ? "—" : String(overview.critical_count + overview.warning_count)}
            subValue={
              <>
                <span className="text-rose-500">{overview.critical_count} Critical</span>
                <span className="text-muted-foreground"> • </span>
                <span className="text-amber-500">{overview.warning_count} Warning</span>
              </>
            }
          />
          <ConditionKPICard
            icon={<AlertTriangle />}
            label="Suspected Blockages"
            value={loading ? "—" : String(overview.suspected_blockages)}
            subValue="Flow obstruction detected"
          />
          <ConditionKPICard
            icon={<Activity />}
            label="Average Silt Depth"
            value={loading ? "—" : `${avgSiltCm.toFixed(1)} cm`}
            subValue={`${highSiltCount} high-silt drains`}
          />
          <ConditionKPICard
            icon={<Wrench />}
            label="Pending Cleaning"
            value={loading ? "—" : String(overview.pending_maintenance)}
            subValue="Queued for maintenance"
          />
        </div>

        {/* Analytics Section Header */}
        <div className="flex flex-col mt-4 mb-2 gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={SECTION_HEADING_CLASS}>Condition Analytics</h2>
            {activeWardMeta && (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#08A6C3]/25 dark:border-[#0096C7]/40 bg-[#08B7C2]/10 dark:bg-[#071F3B] px-3 py-1 text-xs font-semibold text-[#0E7390] dark:text-[#38bdf8]">
                <span>Ward #{activeWardMeta.ward_no}</span>
                <span className="text-muted-foreground">•</span>
                <span>{Number(activeWardMeta.drainage_length_km).toFixed(2)} km Drains</span>
                <span className="text-muted-foreground">•</span>
                <span>{Number(activeWardMeta.builtup_percentage).toFixed(1)}% Built-Up</span>
                <span className="text-muted-foreground">•</span>
                <span>{activeWardMeta.population_total.toLocaleString()} Residents</span>
              </div>
            )}
          </div>
          <p className="app-body-text text-muted-foreground">
            Condition classification and cleaning urgency across{" "}
            <span className="font-semibold text-foreground">{activeScopeLabel}</span>.
          </p>
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Condition Classification Donut */}
          <div className={`${PANEL_CARD_CLASS} flex flex-col`}>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
              <h3 className={`${SECTION_HEADING_CLASS} text-base`}>
                Condition Classification
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5 pl-3.5">
                Normal, Warning, and Critical status across monitored drains.
              </p>
            </div>
            <div className="p-4 sm:p-5 flex-1 flex flex-col items-center justify-center min-h-[260px]">
              <div className="w-full h-[190px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={conditionDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="85%"
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="name"
                      stroke="transparent"
                    >
                      {conditionDonutData.map((entry) => (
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
                  <span className="text-2xl font-extrabold text-foreground tabular-nums">
                    {totalDonutCount}
                  </span>
                  <span className="text-[11px] font-semibold text-muted-foreground">Drains</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs mt-2">
                {conditionDonutData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-muted-foreground">{item.name}:</span>
                    <span className="font-bold text-foreground tabular-nums">{item.value}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-[#071F3B] text-slate-500 dark:text-[#00D2FF]">
                      {totalDonutCount > 0 ? Math.round((item.value / totalDonutCount) * 100) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Priority Maintenance Drains Chart */}
          <div className={`${PANEL_CARD_CLASS} flex flex-col`}>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20">
              <h3 className={`${SECTION_HEADING_CLASS} text-base`}>
                Priority Maintenance Drains
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5 pl-3.5">
                Drains ranked by urgency for inspection and desilting.
              </p>
            </div>
            <div className="p-4 sm:p-5 flex-1 min-h-[260px]">
              {topPriorityChartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No priority drain assessments found for {activeScopeLabel}.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topPriorityChartData} margin={{ top: 8, right: 10, left: -12, bottom: 20 }}>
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
                    <Bar dataKey="urgency_score" name="Urgency Score" radius={[5, 5, 0, 0]} barSize={24}>
                      {topPriorityChartData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.condition_class === "Critical"
                              ? "#ef4444"
                              : entry.condition_class === "Warning"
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
      </section>

      {/* Drain Condition, Blockage & Maintenance Prioritisation */}
      <DrainConditionPanel
        city={selectedCity}
        area={selectedArea}
        syncAreaFilter={true}
        hideSummaryStrip={true}
        onDataChanged={loadAnalytics}
      />
    </div>
  );
};

export default DrainConditionMonitoring;
