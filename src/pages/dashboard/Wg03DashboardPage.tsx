import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MapPin,
  Play,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import PageHeader from '@/components/PageHeader';
import GlassIconDefs from '@/components/common/GlassIconDefs';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_PRIMARY_BTN_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from '@/components/ProvenanceBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { /* useWg01WardGeoJson, */ useWg01Wards } from '@/hooks/useWg01Data';
import {
  WG03_QUERY_KEYS,
  useWg03Alerts,
  useWg03Categories,
  useWg03Complaints,
  useWg03Hotspots,
  useWg03Kpis,
  useWg03Mutations,
  useWg03SummaryComplaints,
  useWg03Trends,
  useWg03WardCorrelation,
} from '@/hooks/useWg03Data';
import { SeverityBadge } from '@/components/Wg03Badges';
import { Wg03AlertsTab } from '@/components/Wg03AlertsTab';
import { Wg03ClustersTable } from '@/components/Wg03ClustersTable';
import { Wg03ComplaintsTab } from '@/components/Wg03ComplaintsTab';
// import { Wg03HotspotMap } from '@/components/Wg03HotspotMap';
import { Wg03VolumeAndCorrelation } from '@/components/Wg03VolumeAndCorrelation';
import { Wg03WardDrawer } from '@/components/Wg03WardDrawer';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  formatCategoryName,
  formatIstDateTime,
  formatLocalityName,
  resolveWg03UserRole,
} from '@/utils/wg03Labels';
import type {
  Wg03ComplaintCreatePayload,
  Wg03ComplaintPatchPayload,
  Wg03Hotspot,
  Wg03RiskSeverity,
} from '@/lib/api/wg03Types';

interface GrievanceKpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subValue: string;
}

const GrievanceKpiCard: React.FC<GrievanceKpiCardProps> = ({ icon, label, value, subValue }) => (
  <div className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl p-4 sm:p-5 min-h-[146px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 transition-all duration-200 min-w-0">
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
      <p className="m-0 font-extrabold text-[1.85rem] sm:text-[2rem] xl:text-[2.15rem] tracking-tight text-[#0F172A] dark:text-[#F8FAFC] my-1 leading-none whitespace-nowrap tabular-nums">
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

const SEVERITY_ORDER: Record<Wg03RiskSeverity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

function getWarningTitle(hotspot: Wg03Hotspot): string {
  const cat = hotspot.category_code;
  if (cat === 'DIRTY_WATER' || cat === 'CONTAMINATION') {
    return `${formatCategoryName(cat, hotspot.category_label)} Cluster`;
  }
  if (cat === 'NO_WATER') {
    return 'Repeated No-Water Complaints';
  }
  if (hotspot.signal_type === 'RECURRENCE_AFTER_RESOLUTION') {
    return `Recurring ${formatCategoryName(cat, hotspot.category_label)}`;
  }
  return `${formatCategoryName(cat, hotspot.category_label)} Cluster`;
}

function getRecommendedAction(hotspot: Wg03Hotspot): string {
  const cat = hotspot.category_code;
  if (hotspot.health_risk || cat === 'DIRTY_WATER' || cat === 'CONTAMINATION') {
    return 'Prioritise field inspection and water sample testing.';
  }
  if (cat === 'PIPE_LEAK') {
    return 'Dispatch pipeline maintenance crew to inspect distribution line.';
  }
  if (cat === 'NO_WATER' || cat === 'LOW_PRESSURE' || cat === 'IRREGULAR_SUPPLY') {
    return 'Inspect local supply valves and distribution schedule.';
  }
  return 'Review local ward tickets and assign field verification.';
}

const CategoryBarTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-lg border border-[#08A6C3]/25 dark:border-[#0096C7]/40 bg-white dark:bg-[#071F3B] px-3 py-2 shadow-lg text-xs">
      <p className="font-bold text-slate-900 dark:text-white">{item?.fullName ?? item?.name}</p>
      <p className="text-muted-foreground tabular-nums mt-0.5">{item?.count ?? 0} complaints</p>
    </div>
  );
};

const Wg03DashboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const userRole = useMemo(() => resolveWg03UserRole(), []);
  const canOperate = userRole === 'operator' || userRole === 'admin';
  const canEvaluate = userRole === 'admin';

  const [wardFilter, setWardFilter] = useState<number | undefined>(undefined);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState<string>('ALL');
  const [customFromDate, setCustomFromDate] = useState<string>('');
  const [customToDate, setCustomToDate] = useState<string>('');
  const [trendGranularity, setTrendGranularity] = useState<'day' | 'week' | 'month'>('day');
  const [activeTab, setActiveTab] = useState<'overview' | 'clusters' | 'alerts' | 'complaints'>('overview');

  const [correlationWardOverride, setCorrelationWardOverride] = useState<number | null>(null);
  const [drawerWardNo, setDrawerWardNo] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busyAlertId, setBusyAlertId] = useState<number | null>(null);
  const [lastEvaluatedAt, setLastEvaluatedAt] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  const wardsQuery = useWg01Wards();
  // const geoQuery = useWg01WardGeoJson();
  const categoriesQuery = useWg03Categories();
  const kpisQuery = useWg03Kpis();
  const hotspotsQuery = useWg03Hotspots(wardFilter);
  const alertsQuery = useWg03Alerts(undefined, wardFilter);

  const asOfIso = kpisQuery.data?.as_of ?? new Date().toISOString();
  const categoryParam = categoryFilter === 'ALL' ? undefined : categoryFilter;
  const statusParam = complaintStatusFilter === 'ALL' ? undefined : complaintStatusFilter;

  const trendsQuery = useWg03Trends(
    trendGranularity,
    wardFilter,
    categoryParam,
    customFromDate || undefined,
    customToDate || undefined
  );

  // Separate unfiltered ward query for summary cards & action tracking + filtered query for Complaints tab
  const summaryComplaintsQuery = useWg03SummaryComplaints(wardFilter);

  const complaintsQuery = useWg03Complaints({
    wardNo: wardFilter,
    category: categoryParam,
    status: statusParam,
    from: customFromDate || undefined,
    to: customToDate || undefined,
    limit: 200,
  });

  const allHotspots = useMemo(() => hotspotsQuery.data ?? [], [hotspotsQuery.data]);
  const allAlerts = useMemo(() => alertsQuery.data?.items ?? [], [alertsQuery.data]);
  const summaryComplaints = useMemo(
    () => summaryComplaintsQuery.data?.items ?? [],
    [summaryComplaintsQuery.data]
  );
  const allComplaints = useMemo(() => complaintsQuery.data?.items ?? [], [complaintsQuery.data]);

  const activeCorrelationWardNo = useMemo(() => {
    if (wardFilter !== undefined) return wardFilter;
    if (correlationWardOverride !== null) return correlationWardOverride;
    return allHotspots[0]?.ward_no ?? 1;
  }, [wardFilter, correlationWardOverride, allHotspots]);

  const correlationQuery = useWg03WardCorrelation(activeCorrelationWardNo, 14);
  const mutations = useWg03Mutations();
  const wardList = wardsQuery.wardAvailability;

  const selectedWardLabel = useMemo(() => {
    if (wardFilter === undefined) return 'All 64 Wards · City Overview';
    const match = wardList.find((w) => w.ward_no === wardFilter);
    return match ? `Ward ${match.ward_no} · ${match.ward_name}` : `Ward ${wardFilter}`;
  }, [wardFilter, wardList]);

  const lastUpdatedLabel = useMemo(() => {
    if (lastEvaluatedAt) return formatIstDateTime(lastEvaluatedAt);
    const latestRaised = allAlerts
      .map((a) => a.raised_at)
      .sort()
      .at(-1);
    return formatIstDateTime(latestRaised ?? kpisQuery.data?.as_of);
  }, [lastEvaluatedAt, allAlerts, kpisQuery.data?.as_of]);

  // 4 Core KPI metrics (city-wide from /kpis, or ward-scoped when filtered)
  const kpiCards = useMemo(() => {
    const k = kpisQuery.data;
    const isWardScoped = wardFilter !== undefined;

    const totalComplaints = isWardScoped
      ? (summaryComplaintsQuery.data?.total ?? summaryComplaints.length)
      : (k?.total_complaints ?? summaryComplaintsQuery.data?.total ?? 0);

    const openAlerts = allAlerts.filter((a) => a.status === 'OPEN' || a.status === 'ACK');
    const activeWarnings = isWardScoped
      ? openAlerts.length
      : (k?.open_risk_alerts ?? openAlerts.length);

    const highCritCount = isWardScoped
      ? openAlerts.filter((a) => a.severity === 'HIGH' || a.severity === 'CRITICAL').length
      : (k?.critical_or_high_alerts ??
        openAlerts.filter((a) => a.severity === 'HIGH' || a.severity === 'CRITICAL').length);

    const hotspotClusters = allHotspots.length;

    const openTicketsCount = isWardScoped
      ? summaryComplaints.filter((c) => c.status === 'OPEN' || c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS').length
      : (k?.open_complaints ?? 0);

    const resolvedTicketsCount = isWardScoped
      ? summaryComplaints.filter((c) => c.status === 'RESOLVED' || c.status === 'CLOSED').length
      : (k?.resolved_complaints ?? 0);

    return [
      {
        label: 'Total Complaints',
        value: totalComplaints.toLocaleString(),
        subValue: `Open: ${openTicketsCount} · Resolved: ${resolvedTicketsCount}`,
        icon: <FileText />,
      },
      {
        label: 'Active Warning Signs',
        value: activeWarnings.toLocaleString(),
        subValue: activeWarnings > 0 ? 'Cluster warnings requiring review' : 'No active cluster warnings',
        icon: <AlertTriangle />,
      },
      {
        label: 'High / Critical Risk',
        value: highCritCount.toLocaleString(),
        subValue: highCritCount > 0 ? 'Priority field inspections needed' : 'No high-severity risk alerts',
        icon: <ShieldAlert />,
      },
      {
        label: 'Hotspot Clusters',
        value: hotspotClusters.toLocaleString(),
        subValue: `${allHotspots.filter((h) => h.health_risk).length} water quality clusters flagged`,
        icon: <MapPin />,
      },
    ];
  }, [kpisQuery.data, wardFilter, summaryComplaintsQuery.data, summaryComplaints, allAlerts, allHotspots]);

  // Complaint Category Distribution (live counts grouped by category)
  const categoryDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    const labelMap = new Map<string, string>();
    for (const cat of categoriesQuery.data ?? []) {
      labelMap.set(cat.category_code, cat.label);
    }
    for (const c of summaryComplaints) {
      counts.set(c.category_code, (counts.get(c.category_code) ?? 0) + 1);
      if (c.category_label && !labelMap.has(c.category_code)) {
        labelMap.set(c.category_code, c.category_label);
      }
    }
    const baseOrder =
      categoriesQuery.data && categoriesQuery.data.length > 0
        ? categoriesQuery.data.map((c) => c.category_code)
        : ['DIRTY_WATER', 'CONTAMINATION', 'NO_WATER', 'LOW_PRESSURE', 'PIPE_LEAK', 'IRREGULAR_SUPPLY'];
    const allCodes = new Set([...baseOrder, ...counts.keys()]);
    const rows = Array.from(allCodes).map((code) => ({
      code,
      name: formatCategoryName(code, labelMap.get(code)),
      fullName: labelMap.get(code) ?? CATEGORY_LABELS[code] ?? formatCategoryName(code),
      count: counts.get(code) ?? 0,
      color: CATEGORY_COLORS[code] ?? '#08B7C2',
    }));
    // Keep categories with data first, sorted descending by count
    return rows.sort((a, b) => b.count - a.count);
  }, [summaryComplaints, categoriesQuery.data]);

  // Locality Risk Overview (top localities from hotspots, sorted by severity then complaint count)
  const localityRisks = useMemo(() => {
    return [...allHotspots]
      .sort((a, b) => {
        const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        if (sevDiff !== 0) return sevDiff;
        return b.complaint_count - a.complaint_count;
      })
      .slice(0, 6);
  }, [allHotspots]);

  // Early Warning Signs (top active clusters with recommended action)
  const earlyWarnings = useMemo(() => {
    return [...allHotspots]
      .sort((a, b) => {
        const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        if (sevDiff !== 0) return sevDiff;
        return b.risk_score - a.risk_score;
      })
      .slice(0, 4);
  }, [allHotspots]);

  // Municipal Action Tracking (status breakdown from live complaints)
  const actionTracking = useMemo(() => {
    const pendingInspection = summaryComplaints.filter((c) => c.status === 'OPEN').length;
    const underInvestigation = summaryComplaints.filter(
      (c) => c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS'
    ).length;
    const resolved = summaryComplaints.filter(
      (c) => c.status === 'RESOLVED' || c.status === 'CLOSED'
    ).length;
    const total = pendingInspection + underInvestigation + resolved;
    return {
      total,
      rows: [
        {
          label: 'Pending inspection',
          cases: pendingInspection,
          dotClass: 'bg-amber-500',
        },
        {
          label: 'Under investigation',
          cases: underInvestigation,
          dotClass: 'bg-[#08B7C2]',
        },
        {
          label: 'Resolved',
          cases: resolved,
          dotClass: 'bg-emerald-500',
        },
      ],
    };
  }, [summaryComplaints]);

  const isRefreshing =
    kpisQuery.isFetching ||
    summaryComplaintsQuery.isFetching ||
    complaintsQuery.isFetching ||
    alertsQuery.isFetching ||
    trendsQuery.isFetching;

  const handleRefreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: WG03_QUERY_KEYS.all });
  };

  const handleSelectWard = (wardNo: number, openDrawer = true) => {
    setCorrelationWardOverride(wardNo);
    if (openDrawer) {
      setDrawerWardNo(wardNo);
      setDrawerOpen(true);
    }
  };

  const handleViewClusterTickets = (wardNo: number, categoryCode: string) => {
    setWardFilter(wardNo);
    setCategoryFilter(categoryCode);
    setCorrelationWardOverride(wardNo);
    setActiveTab('complaints');
  };

  const handleRunDetection = async () => {
    setStatusNotice(null);
    try {
      const res = await mutations.evaluate.mutateAsync();
      setLastEvaluatedAt(res.evaluated_at);
      setStatusNotice({
        tone: 'ok',
        text: `Scan complete (${formatIstDateTime(res.evaluated_at)}): ${res.clusters_detected} clusters identified, ${res.alerts_created} new alerts, ${res.alerts_auto_resolved} resolved.`,
      });
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Complaint scan failed.',
      });
    }
  };

  const handleAckAlert = async (alertId: number) => {
    setBusyAlertId(alertId);
    setStatusNotice(null);
    try {
      await mutations.ackAlert.mutateAsync(alertId);
      setStatusNotice({ tone: 'ok', text: `Warning alert #${alertId} acknowledged.` });
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : `Failed to acknowledge alert #${alertId}.`,
      });
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleResolveAlert = async (alertId: number) => {
    setBusyAlertId(alertId);
    setStatusNotice(null);
    try {
      await mutations.resolveAlert.mutateAsync(alertId);
      setStatusNotice({ tone: 'ok', text: `Warning alert #${alertId} marked resolved.` });
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : `Failed to resolve alert #${alertId}.`,
      });
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleCreateComplaint = async (payload: Wg03ComplaintCreatePayload) => {
    await mutations.createComplaint.mutateAsync(payload);
    setStatusNotice({
      tone: 'ok',
      text: `Citizen complaint logged for Ward ${payload.ward_no ?? 'auto-resolved'}.`,
    });
  };

  const handlePatchComplaint = async (id: number, payload: Wg03ComplaintPatchPayload) => {
    await mutations.patchComplaint.mutateAsync({ id, payload });
    setStatusNotice({ tone: 'ok', text: `Complaint #${id} updated.` });
  };

  const handleUploadCsv = async (csvText: string) => {
    const res = await mutations.batchUploadCsv.mutateAsync(csvText);
    setStatusNotice({
      tone: res.rejected_count > 0 && res.created_count === 0 ? 'err' : 'ok',
      text: `CSV import complete: ${res.created_count} created, ${res.duplicate_count} duplicate, ${res.rejected_count} rejected.`,
    });
    return res;
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-6 animate-fade-in pb-8">
        <GlassIconDefs />

        {/* Header & Filter Toolbar matching Smart Systems tabs */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="space-y-2">
            <PageHeader
              title="Water Grievance & Risk Monitoring"
              titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
              subtitle="Locality-level early warning monitoring across Mangalagiri-Tadepalli."
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-[#00F5A0]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Monitoring
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08B7C2]/10 border border-[#08B7C2]/30 px-2.5 py-0.5 font-semibold text-[#0E7390] dark:text-[#38bdf8]">
                {selectedWardLabel}
              </span>
              <span className="text-muted-foreground">Updated {lastUpdatedLabel}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Select
              value={wardFilter !== undefined ? String(wardFilter) : 'ALL'}
              onValueChange={(v) => {
                const next = v === 'ALL' ? undefined : Number(v);
                setWardFilter(next);
                if (next !== undefined) setCorrelationWardOverride(next);
              }}
            >
              <SelectTrigger className={`h-8 sm:h-9 w-[210px] text-xs ${WG01_FILTER_INPUT_CLASS}`}>
                <SelectValue placeholder="All 64 Wards" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All 64 Wards</SelectItem>
                {wardList.map((w) => (
                  <SelectItem key={w.ward_no} value={String(w.ward_no)}>
                    Ward {w.ward_no} · {w.ward_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Refresh"
                  className={`h-8 w-8 sm:h-9 sm:w-9 ${WG01_FILTER_INPUT_CLASS}`}
                  onClick={handleRefreshAll}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                {isRefreshing ? 'Refreshing…' : 'Refresh'}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button
                    type="button"
                    size="icon"
                    aria-label="Scan Complaints"
                    className={`h-8 w-8 sm:h-9 sm:w-9 ${WG01_PRIMARY_BTN_CLASS}`}
                    disabled={!canEvaluate || mutations.evaluate.isPending}
                    onClick={handleRunDetection}
                  >
                    <Play
                      className={`h-3.5 w-3.5 ${mutations.evaluate.isPending ? 'animate-pulse' : ''}`}
                    />
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                {canEvaluate
                  ? mutations.evaluate.isPending
                    ? 'Scanning complaints…'
                    : 'Scan Complaints — Analyze repeated complaints and cross-check ward water supply'
                  : 'Supervisor permissions required to trigger a scan'}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {statusNotice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-md border px-3.5 py-2 text-xs ${
              statusNotice.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200'
            }`}
          >
            <span className="flex items-center gap-2">
              {statusNotice.tone === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              {statusNotice.text}
            </span>
            <button
              type="button"
              className="text-[11px] font-semibold underline shrink-0"
              onClick={() => setStatusNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Row 1: 4 Core KPI Cards */}
        {kpisQuery.isError ? (
          <ErrorState
            message="Unable to load grievance summary metrics."
            onRetry={() => void kpisQuery.refetch()}
          />
        ) : kpisQuery.isLoading ? (
          <SkeletonLoader variant="kpi" count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {kpiCards.map((card) => (
              <GrievanceKpiCard
                key={card.label}
                icon={card.icon}
                label={card.label}
                value={card.value}
                subValue={card.subValue}
              />
            ))}
          </div>
        )}

        {/* Row 2: Complaint Category Distribution & Locality Risk Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Complaint Category Distribution */}
          <div className={`lg:col-span-6 ${WG01_PANEL_CARD_CLASS}`}>
            <div className={WG01_PANEL_HEADER_CLASS}>
              <h2 className={WG01_SECTION_TITLE_CLASS}>Complaint Category Distribution</h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
                Volume of reported water grievances across issue categories
              </p>
            </div>
            <div className="p-4 sm:p-5 h-[270px]">
              {summaryComplaintsQuery.isLoading ? (
                <SkeletonLoader variant="card" count={1} />
              ) : summaryComplaintsQuery.isError ? (
                <ErrorState
                  message="Unable to load complaint category distribution."
                  onRetry={() => void summaryComplaintsQuery.refetch()}
                  className="h-full my-0"
                />
              ) : summaryComplaints.length === 0 ? (
                <EmptyState
                  title="No complaints in current scope"
                  description="Complaints logged across MTMC wards will appear here by category."
                  className="h-full"
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryDistribution}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="rgba(148,163,184,0.2)"
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      interval={0}
                      tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip content={<CategoryBarTooltip />} />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={20}>
                      {categoryDistribution.map((entry) => (
                        <Cell key={entry.code} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Locality Risk Overview */}
          <div className={`lg:col-span-6 ${WG01_PANEL_CARD_CLASS}`}>
            <div className={`${WG01_PANEL_HEADER_CLASS} flex items-center justify-between gap-2`}>
              <div>
                <h2 className={WG01_SECTION_TITLE_CLASS}>Locality Risk Overview</h2>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
                  Highest-risk localities ranked by repeated complaint severity
                </p>
              </div>
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                {localityRisks.length} flagged
              </span>
            </div>
            <div className="p-4 sm:p-5">
              {hotspotsQuery.isLoading ? (
                <SkeletonLoader variant="table" count={4} />
              ) : localityRisks.length === 0 ? (
                <EmptyState
                  title="No locality risk clusters"
                  description="All localities are below repeated complaint risk thresholds."
                />
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#0096C7]/20">
                  {localityRisks.map((loc) => (
                    <button
                      key={`${loc.ward_no}-${loc.locality_key}-${loc.category_code}`}
                      type="button"
                      onClick={() => handleSelectWard(loc.ward_no, true)}
                      className="w-full flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-lg text-left hover:bg-[#08B7C2]/5 dark:hover:bg-[#0096C7]/10 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {formatLocalityName(loc.locality_key, loc.ward_name)}
                          <span className="font-normal text-muted-foreground">
                            {' '}
                            · Ward {loc.ward_no}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {formatCategoryName(loc.category_code, loc.category_label)} ·{' '}
                          {loc.complaint_count} complaints
                        </p>
                      </div>
                      <SeverityBadge severity={loc.severity} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Early Warning Signs & Municipal Action Tracking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Early Warning Signs */}
          <div className={`lg:col-span-8 ${WG01_PANEL_CARD_CLASS}`}>
            <div className={`${WG01_PANEL_HEADER_CLASS} flex items-center justify-between gap-2`}>
              <div>
                <h2 className={WG01_SECTION_TITLE_CLASS}>Early Warning Signs</h2>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
                  Repeated complaints grouped into emerging locality health and supply warnings
                </p>
              </div>
              {allHotspots.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-xs text-[#0E7390] dark:text-[#38bdf8] h-7"
                  onClick={() => setActiveTab('clusters')}
                >
                  View all ({allHotspots.length})
                </Button>
              )}
            </div>
            <div className="p-4 sm:p-5">
              {hotspotsQuery.isLoading ? (
                <SkeletonLoader variant="card" count={2} />
              ) : earlyWarnings.length === 0 ? (
                <EmptyState
                  title="No early warning signs active"
                  description="Repeated dirty-water or no-water clusters will appear here when detected."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {earlyWarnings.map((h) => (
                    <div
                      key={`${h.ward_no}-${h.locality_key}-${h.category_code}-${h.signal_type}`}
                      onClick={() => handleSelectWard(h.ward_no, true)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleSelectWard(h.ward_no, true);
                      }}
                      className="rounded-xl border border-[#08A6C3]/20 dark:border-[#0096C7]/35 bg-slate-50/70 dark:bg-[#071F3B]/70 p-3.5 space-y-2 hover:border-[#08B7C2]/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {getWarningTitle(h)}
                        </h3>
                        <SeverityBadge severity={h.severity} />
                      </div>
                      <p className="text-xs font-semibold text-[#0E7390] dark:text-[#38bdf8]">
                        {formatLocalityName(h.locality_key, h.ward_name)} · Ward{' '}
                        {String(h.ward_no).padStart(2, '0')}
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {h.complaint_count} complaints detected within 7 days.
                      </p>
                      <div className="pt-2 border-t border-slate-200/70 dark:border-[#0096C7]/20 text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Recommended action:{' '}
                        </span>
                        <span className="text-muted-foreground">{getRecommendedAction(h)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Municipal Action Tracking */}
          <div className={`lg:col-span-4 ${WG01_PANEL_CARD_CLASS} flex flex-col`}>
            <div className={WG01_PANEL_HEADER_CLASS}>
              <h2 className={WG01_SECTION_TITLE_CLASS}>Municipal Action Tracking</h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
                Current inspection and resolution status
              </p>
            </div>
            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-100 dark:border-[#0096C7]/20">
                    <TableHead className="text-xs font-bold text-slate-600 dark:text-[#8EA3BE]">
                      Status
                    </TableHead>
                    <TableHead className="text-xs font-bold text-slate-600 dark:text-[#8EA3BE] text-right">
                      Cases
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {actionTracking.rows.map((row) => (
                    <TableRow
                      key={row.label}
                      className="border-slate-100 dark:border-[#0096C7]/15"
                    >
                      <TableCell className="py-3 text-sm font-medium text-slate-800 dark:text-slate-100">
                        <span className="inline-flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${row.dotClass}`} />
                          {row.label}
                        </span>
                      </TableCell>
                      <TableCell className="py-3 text-right font-extrabold text-sm tabular-nums text-slate-900 dark:text-white">
                        {row.cases}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-[#0096C7]/20 text-xs">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground font-medium">
                  <ClipboardCheck className="h-3.5 w-3.5 text-[#0E7390] dark:text-[#38bdf8]" />
                  {actionTracking.total} total tracked cases
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs text-[#0E7390] dark:text-[#38bdf8]"
                  onClick={() => setActiveTab('complaints')}
                >
                  Manage tickets
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Operational Workspace (Map, Clusters, Alerts, Ticket Management) */}
        <div className={WG01_PANEL_CARD_CLASS}>
          <div className={WG01_PANEL_HEADER_CLASS}>
            <h2 className={WG01_SECTION_TITLE_CLASS}>Ward Mapping, Risk Alerts &amp; Ticket Log</h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
              Inspect geographic ward clusters, acknowledge active warnings, or log and update citizen grievances.
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="w-full">
              <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 lg:grid-cols-4 bg-slate-100 dark:bg-[#071F3B] mb-5 h-auto">
                <TabsTrigger value="overview" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                  <MapPin className="h-3.5 w-3.5" />
                  Trends &amp; Correlation
                </TabsTrigger>
                <TabsTrigger value="clusters" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                  <Activity className="h-3.5 w-3.5" />
                  Cluster Details ({allHotspots.length})
                </TabsTrigger>
                <TabsTrigger value="alerts" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Warning Alerts ({allAlerts.filter((a) => a.status !== 'RESOLVED').length})
                </TabsTrigger>
                <TabsTrigger value="complaints" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                  <FileText className="h-3.5 w-3.5" />
                  Citizen Complaints ({complaintsQuery.data?.total ?? 0})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-0 space-y-5">
                {/* Ward & Locality Hotspot Map (commented out)
                <Wg03HotspotMap
                  geojson={geoQuery.data}
                  hotspots={allHotspots}
                  complaints={summaryComplaints}
                  selectedWardNo={wardFilter ?? activeCorrelationWardNo}
                  isLoading={geoQuery.isLoading || hotspotsQuery.isLoading}
                  isError={geoQuery.isError}
                  onSelectWard={(wno) => handleSelectWard(wno, true)}
                  onRetry={() => void geoQuery.refetch()}
                />
                */}

                <Wg03VolumeAndCorrelation
                  granularity={trendGranularity}
                  onGranularityChange={setTrendGranularity}
                  trends={trendsQuery.data ?? []}
                  trendsLoading={trendsQuery.isLoading}
                  trendsError={trendsQuery.isError}
                  onRetryTrends={() => void trendsQuery.refetch()}
                  selectedWardNo={activeCorrelationWardNo}
                  onSelectCorrelationWard={(wno) => setCorrelationWardOverride(wno)}
                  wards={wardList}
                  hotspots={allHotspots}
                  correlation={correlationQuery.data}
                  corrLoading={correlationQuery.isLoading}
                  corrError={correlationQuery.isError}
                  onRetryCorr={() => void correlationQuery.refetch()}
                  onOpenWardDrawer={(wno) => handleSelectWard(wno, true)}
                />
              </TabsContent>

              <TabsContent value="clusters" className="mt-0">
                <Wg03ClustersTable
                  hotspots={allHotspots}
                  alerts={allAlerts}
                  selectedWardNo={wardFilter ?? activeCorrelationWardNo}
                  isLoading={hotspotsQuery.isLoading}
                  isError={hotspotsQuery.isError}
                  canOperate={canOperate}
                  busyAlertId={busyAlertId}
                  onAckAlert={(id) => void handleAckAlert(id)}
                  onSelectWard={handleSelectWard}
                  onViewComplaints={handleViewClusterTickets}
                  onRetry={() => void hotspotsQuery.refetch()}
                />
              </TabsContent>

              <TabsContent value="alerts" className="mt-0">
                <Wg03AlertsTab
                  alerts={allAlerts}
                  isLoading={alertsQuery.isLoading}
                  isError={alertsQuery.isError}
                  canOperate={canOperate}
                  busyAlertId={busyAlertId}
                  onAckAlert={handleAckAlert}
                  onResolveAlert={handleResolveAlert}
                  onOpenWardDrawer={(wno) => handleSelectWard(wno, true)}
                  onRetry={() => void alertsQuery.refetch()}
                />
              </TabsContent>

              <TabsContent value="complaints" className="mt-0">
                <Wg03ComplaintsTab
                  complaints={allComplaints}
                  total={complaintsQuery.data?.total ?? 0}
                  categories={categoriesQuery.data ?? []}
                  wards={wardList}
                  asOfIso={asOfIso}
                  isLoading={complaintsQuery.isLoading}
                  isError={complaintsQuery.isError}
                  canOperate={canOperate}
                  statusFilter={complaintStatusFilter}
                  categoryFilter={categoryFilter}
                  fromDate={customFromDate}
                  toDate={customToDate}
                  onStatusFilterChange={setComplaintStatusFilter}
                  onCategoryFilterChange={setCategoryFilter}
                  onFromDateChange={setCustomFromDate}
                  onToDateChange={setCustomToDate}
                  onCreateComplaint={handleCreateComplaint}
                  onUploadCsv={handleUploadCsv}
                  onPatchComplaint={handlePatchComplaint}
                  onOpenWardDrawer={(wno) => handleSelectWard(wno, true)}
                  onRetry={() => void complaintsQuery.refetch()}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <Wg03WardDrawer
          wardNo={drawerWardNo}
          windowDays={14}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
        />
      </div>
    </TooltipProvider>
  );
};

export default Wg03DashboardPage;
