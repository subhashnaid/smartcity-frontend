import { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  Sparkles,
  Table as TableIcon,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchDrainConditionPriorities,
  fetchDrainInspections,
  createDrainInspection,
  updateDrainInspection,
  DrainConditionAssessment,
  DrainConditionOverview,
  DrainInspectionRecord,
  MaintenanceStatus,
} from '@/lib/api/drainageApi';

interface DrainConditionPanelProps {
  city: string;
  area?: string;
  syncAreaFilter?: boolean;
  hideSummaryStrip?: boolean;
  onDataChanged?: () => void;
}

const CONDITION_BADGE_CLASS: Record<string, string> = {
  Critical: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40',
  Warning: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40',
  Normal: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
};

const LEVEL_BADGE_CLASS: Record<string, string> = {
  severe: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
  moderate: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  low: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
  none: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
};

const MAINTENANCE_LABELS: Record<string, string> = {
  none: 'No Action',
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Cleaned',
};

const formatShortDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function DrainConditionPanel({
  city,
  area,
  syncAreaFilter = false,
  hideSummaryStrip = false,
  onDataChanged,
}: DrainConditionPanelProps) {
  const effectiveCity = city || 'Mangalagiri-Tadepalli';
  const [scopeToArea, setScopeToArea] = useState(
    syncAreaFilter && Boolean(area && area !== 'All Areas')
  );
  const [displayMode, setDisplayMode] = useState<'grid' | 'table'>('grid');

  const [overview, setOverview] = useState<DrainConditionOverview>({
    total_drains: 0,
    normal_count: 0,
    warning_count: 0,
    critical_count: 0,
    suspected_blockages: 0,
    pending_maintenance: 0,
    active_condition_alerts: 0,
  });
  const [assessments, setAssessments] = useState<DrainConditionAssessment[]>([]);
  const [inspections, setInspections] = useState<DrainInspectionRecord[]>([]);

  const activeArea = syncAreaFilter
    ? (area && area !== 'All Areas' ? area : undefined)
    : (scopeToArea && area && area !== 'All Areas' ? area : undefined);

  const loadConditionData = useCallback(async () => {
    try {
      const [prioRes, inspRes] = await Promise.all([
        fetchDrainConditionPriorities(effectiveCity, activeArea),
        fetchDrainInspections({ city: effectiveCity, area: activeArea, limit: 40 }),
      ]);

      if (prioRes.ok) {
        const prioData = await prioRes.json();
        setOverview(prioData.overview);
        setAssessments(prioData.assessments || []);
      } else {
        setAssessments([]);
      }
      if (inspRes.ok) {
        setInspections(await inspRes.json());
      } else {
        setInspections([]);
      }
    } catch (err) {
      console.error('Failed to fetch drain condition data:', err);
      setAssessments([]);
      setInspections([]);
    }
  }, [effectiveCity, activeArea]);

  useEffect(() => {
    loadConditionData();
  }, [loadConditionData]);

  const handleMarkCleanedQuick = async (deviceId: string, deviceTitle: string) => {
    try {
      const res = await createDrainInspection(deviceId, {
        silt_level: 'none',
        silt_depth_cm: 0,
        solid_waste_level: 'none',
        blockage_observed: false,
        maintenance_status: 'completed',
        cleaning_performed: true,
        notes: `Drain desilted and cleared (${deviceTitle}).`,
      });
      if (!res.ok) throw new Error('Failed to mark drain as cleaned.');
      toast.success(`"${deviceTitle}" marked as cleaned.`);
      await loadConditionData();
      onDataChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update maintenance status.');
    }
  };

  const handleUpdateMaintenanceStatus = async (inspectionId: string, nextStatus: MaintenanceStatus) => {
    try {
      const res = await updateDrainInspection(inspectionId, {
        maintenance_status: nextStatus,
        cleaning_performed: nextStatus === 'completed',
      });
      if (!res.ok) throw new Error('Update failed.');
      toast.success(`Maintenance status updated to ${MAINTENANCE_LABELS[nextStatus]}.`);
      await loadConditionData();
      onDataChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  return (
    <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] border border-[#08A6C3]/20 dark:border-2 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_20px_rgba(0,160,230,0.2),inset_0_1px_0_rgba(255,255,255,0.08)]">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#0096C7]/20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h3 className="relative pl-3.5 font-bold text-base sm:text-lg text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
            Drain Condition, Blockage &amp; Maintenance Prioritisation
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] pl-3.5">
            Live drain condition assessment, silt &amp; waste records, and cleaning schedules across{' '}
            <span className="font-semibold text-foreground">
              {activeArea ? `${activeArea}, ${effectiveCity}` : effectiveCity}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!syncAreaFilter && area && area !== 'All Areas' && (
            <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30">
              <button
                type="button"
                onClick={() => setScopeToArea(false)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  !scopeToArea
                    ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                City-wide ({effectiveCity})
              </button>
              <button
                type="button"
                onClick={() => setScopeToArea(true)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  scopeToArea
                    ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {area}
              </button>
            </div>
          )}

          {/* Grid | Table View Switcher matching WaterTank & SmartBinSystem */}
          <div className="flex bg-slate-100 dark:bg-[#071F3B] p-1 rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30 shrink-0">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                displayMode === 'grid'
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
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                displayMode === 'table'
                  ? 'bg-white dark:bg-[#0E2A4F] text-[#0E7390] dark:text-[#00E5FF] shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Table View"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {!hideSummaryStrip && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071F3B]/60 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Monitored</div>
              <div className="text-2xl font-extrabold text-foreground mt-1 tabular-nums">{overview.total_drains}</div>
            </div>
            <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/20 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">Critical Drains</div>
              <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1 tabular-nums">{overview.critical_count}</div>
            </div>
            <div className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Warning Drains</div>
              <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{overview.warning_count}</div>
            </div>
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Normal Drains</div>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{overview.normal_count}</div>
            </div>
            <div className="rounded-lg border border-orange-200 dark:border-orange-500/30 bg-orange-50/60 dark:bg-orange-950/20 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Suspected Blockages</div>
              <div className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 mt-1 tabular-nums">{overview.suspected_blockages}</div>
            </div>
            <div className="rounded-lg border border-cyan-200 dark:border-cyan-500/30 bg-cyan-50/60 dark:bg-cyan-950/20 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0E7390] dark:text-[#38bdf8]">Pending Cleaning</div>
              <div className="text-2xl font-extrabold text-[#0E7390] dark:text-[#38bdf8] mt-1 tabular-nums">{overview.pending_maintenance}</div>
            </div>
          </div>
        )}

        <Tabs defaultValue="priority" className="w-full">
          <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 bg-slate-100 dark:bg-[#071F3B]">
            <TabsTrigger value="priority" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
              <Wrench className="h-3.5 w-3.5" />
              Maintenance Queue ({assessments.length})
            </TabsTrigger>
            <TabsTrigger value="inspections" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
              <ClipboardCheck className="h-3.5 w-3.5" />
              Inspections ({inspections.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: MAINTENANCE PRIORITISATION */}
          <TabsContent value="priority" className="mt-4">
            {assessments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#08A6C3]/25 dark:border-[#0096C7]/35 p-10 text-center text-sm text-muted-foreground">
                No drainage locations monitored in {activeArea ? `${activeArea}, ${effectiveCity}` : effectiveCity}.
              </div>
            ) : displayMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
                {assessments.map((item) => {
                  const isCritical = item.condition_class === 'Critical';
                  const isWarning = item.condition_class === 'Warning';
                  const cardTone = isCritical
                    ? 'border-2 !border-rose-400 shadow-[0_0_10px_rgba(248,113,113,0.18)] dark:!border-rose-500/80'
                    : isWarning
                    ? 'border border-amber-400/50 border-t-2 border-t-amber-500 dark:border-amber-500/60'
                    : 'border border-[#08A6C3]/20 dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-[#00A3FF] shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)]';

                  return (
                    <div
                      key={item.device_id}
                      className={`relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] rounded-xl dark:rounded-[16px] p-4 flex flex-col justify-between gap-3 transition-all duration-200 ${cardTone}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 mb-1">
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
                          <p className="text-xs text-muted-foreground truncate">{item.area}</p>
                        </div>
                        <Badge variant="outline" className={`shrink-0 font-semibold ${CONDITION_BADGE_CLASS[item.condition_class] || ''}`}>
                          {item.condition_class}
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
                          <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 dark:border-[#0096C7]/30 p-2 text-center">
                            <span className="block text-[10px] font-semibold uppercase text-muted-foreground">Water</span>
                            <span className="font-bold tabular-nums text-foreground">{item.water_level_percent.toFixed(1)}%</span>
                          </div>
                          <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 dark:border-[#0096C7]/30 p-2 text-center">
                            <span className="block text-[10px] font-semibold uppercase text-muted-foreground">Silt</span>
                            <span className="font-bold capitalize text-foreground">{item.silt_level}</span>
                          </div>
                          <div className="rounded-lg bg-[#08B7C2]/[0.06] dark:bg-[#071F3B]/80 border border-[#08A6C3]/15 dark:border-[#0096C7]/30 p-2 text-center">
                            <span className="block text-[10px] font-semibold uppercase text-muted-foreground">Waste</span>
                            <span className="font-bold capitalize text-foreground">{item.solid_waste_level}</span>
                          </div>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]" title={item.blockage_reason || item.recommended_action}>
                          {item.blockage_reason || item.recommended_action}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-[#0096C7]/20 text-xs">
                        <div>
                          <span className="font-semibold text-foreground block">
                            {MAINTENANCE_LABELS[item.maintenance_status] || item.maintenance_status}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            Cleaned: {formatShortDate(item.last_cleaned_at)}
                          </span>
                        </div>
                        {item.condition_class !== 'Normal' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-7 px-2.5 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                            onClick={() => handleMarkCleanedQuick(item.device_id, item.title)}
                          >
                            <Sparkles className="h-3 w-3 mr-1" />
                            Mark Cleaned
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-[#08A6C3]/20 dark:border-[#0096C7]/30 bg-white dark:bg-[#091729] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-[#071F3B]/90 border-b border-slate-200 dark:border-[#0096C7]/30 text-xs uppercase text-slate-600 dark:text-[#94A3B8]">
                      <tr>
                        <th className="px-3.5 py-3 text-left font-bold">Priority</th>
                        <th className="px-3.5 py-3 text-left font-bold">Drain &amp; Ward</th>
                        <th className="px-3.5 py-3 text-left font-bold">Condition</th>
                        <th className="px-3.5 py-3 text-left font-bold">Urgency</th>
                        <th className="px-3.5 py-3 text-left font-bold">Silt / Waste</th>
                        <th className="px-3.5 py-3 text-left font-bold">Water Level &amp; Finding</th>
                        <th className="px-3.5 py-3 text-left font-bold">Maintenance</th>
                        <th className="px-3.5 py-3 text-right font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#0096C7]/20">
                      {assessments.map((item) => (
                        <tr key={item.device_id} className="hover:bg-[#08B7C2]/5 dark:hover:bg-[#0D2038]/60 transition-colors">
                          <td className="px-3.5 py-3 font-bold tabular-nums text-foreground">
                            #{item.priority_rank}
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="font-semibold text-foreground">{item.title}</div>
                            <div className="text-xs text-muted-foreground">{item.area}</div>
                          </td>
                          <td className="px-3.5 py-3">
                            <Badge variant="outline" className={`font-semibold ${CONDITION_BADGE_CLASS[item.condition_class] || ''}`}>
                              {item.condition_class}
                            </Badge>
                          </td>
                          <td className="px-3.5 py-3 min-w-[120px]">
                            <div className="flex items-center justify-between text-xs font-semibold mb-1 tabular-nums">
                              <span>{item.risk_score}/100</span>
                            </div>
                            <Progress value={item.risk_score} className="h-1.5" />
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="flex flex-wrap gap-1">
                              <Badge variant="outline" className={`text-[11px] capitalize ${LEVEL_BADGE_CLASS[item.silt_level] || ''}`}>
                                Silt: {item.silt_level} {item.silt_depth_cm > 0 ? `(${item.silt_depth_cm}cm)` : ''}
                              </Badge>
                              <Badge variant="outline" className={`text-[11px] capitalize ${LEVEL_BADGE_CLASS[item.solid_waste_level] || ''}`}>
                                Waste: {item.solid_waste_level}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-3.5 py-3 max-w-[260px]">
                            <div className="flex items-center gap-1.5 text-xs font-medium">
                              <span className="tabular-nums font-semibold">{item.water_level_percent.toFixed(1)}%</span>
                              {item.is_blockage_detected && (
                                <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                  Blockage Suspected
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2" title={item.blockage_reason || item.recommended_action}>
                              {item.blockage_reason || item.recommended_action}
                            </p>
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="text-xs font-semibold text-foreground">
                              {MAINTENANCE_LABELS[item.maintenance_status] || item.maintenance_status}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              Cleaned: {formatShortDate(item.last_cleaned_at)}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {item.condition_class !== 'Normal' ? (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="h-7 px-2.5 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                                  onClick={() => handleMarkCleanedQuick(item.device_id, item.title)}
                                >
                                  <Sparkles className="h-3 w-3 mr-1" />
                                  Mark Cleaned
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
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

          {/* TAB 2: INSPECTION & CLEANING HISTORY */}
          <TabsContent value="inspections" className="mt-4">
            <div className="rounded-xl border border-[#08A6C3]/20 dark:border-[#0096C7]/30 bg-white dark:bg-[#091729] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-[#071F3B]/90 border-b border-slate-200 dark:border-[#0096C7]/30 text-xs uppercase text-slate-600 dark:text-[#94A3B8]">
                    <tr>
                      <th className="px-3.5 py-3 text-left font-bold">Date</th>
                      <th className="px-3.5 py-3 text-left font-bold">Drain &amp; Inspector</th>
                      <th className="px-3.5 py-3 text-left font-bold">Silt &amp; Waste</th>
                      <th className="px-3.5 py-3 text-left font-bold">Blockage / Location</th>
                      <th className="px-3.5 py-3 text-left font-bold">Condition</th>
                      <th className="px-3.5 py-3 text-left font-bold">Maintenance</th>
                      <th className="px-3.5 py-3 text-right font-bold">Update</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#0096C7]/20">
                    {inspections.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground text-sm">
                          No physical inspections recorded yet.
                        </td>
                      </tr>
                    ) : (
                      inspections.map((insp) => (
                        <tr key={insp.id} className="hover:bg-[#08B7C2]/5 dark:hover:bg-[#0D2038]/60 transition-colors">
                          <td className="px-3.5 py-3 text-xs whitespace-nowrap text-muted-foreground">
                            {formatShortDate(insp.inspected_at)}
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="font-semibold text-foreground">{insp.drain_title || insp.device_id}</div>
                            <div className="text-xs text-muted-foreground">
                              {insp.area} • By {insp.inspector_name}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 text-xs">
                            <div>Silt: <strong className="capitalize">{insp.silt_level}</strong> ({insp.silt_depth_cm} cm)</div>
                            <div>Solid Waste: <strong className="capitalize">{insp.solid_waste_level}</strong></div>
                          </td>
                          <td className="px-3.5 py-3 max-w-[240px] text-xs">
                            <div className="font-semibold">
                              {insp.blockage_observed ? (
                                <span className="text-rose-600 dark:text-rose-400">Blockage Observed</span>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400">No Blockage</span>
                              )}
                            </div>
                            {insp.blockage_location && (
                              <div className="text-muted-foreground truncate" title={insp.blockage_location}>
                                {insp.blockage_location}
                              </div>
                            )}
                            {insp.notes && (
                              <div className="text-muted-foreground line-clamp-1" title={insp.notes}>
                                {insp.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3">
                            <Badge variant="outline" className={`text-xs ${CONDITION_BADGE_CLASS[insp.observed_condition] || ''}`}>
                              {insp.observed_condition}
                            </Badge>
                          </td>
                          <td className="px-3.5 py-3 text-xs">
                            <div className="font-semibold">{MAINTENANCE_LABELS[insp.maintenance_status] || insp.maintenance_status}</div>
                            {insp.cleaned_at && (
                              <div className="text-muted-foreground">
                                {formatShortDate(insp.cleaned_at)} {insp.cleaned_by ? `(${insp.cleaned_by})` : ''}
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            {insp.maintenance_status !== 'completed' ? (
                              <div className="inline-flex items-center gap-1.5">
                                {insp.maintenance_status === 'scheduled' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-xs cursor-pointer"
                                    onClick={() => handleUpdateMaintenanceStatus(insp.id, 'in_progress')}
                                  >
                                    Start
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="h-7 px-2 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                                  onClick={() => handleUpdateMaintenanceStatus(insp.id, 'completed')}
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
  );
}
