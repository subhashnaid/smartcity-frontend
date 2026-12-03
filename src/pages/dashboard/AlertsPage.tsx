import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, AlertOctagon, CheckCircle2, Clock, Filter, Search, Bell, Copy, Check, Info, BarChart3, Thermometer, MapPin, BatteryMedium, Droplet, ChevronDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import PageHeader from '@/components/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { getAlerts, getAlertSummary, resolveAlert, acknowledgeAlert, Alert, AlertSummary } from '@/lib/api/alertsApi';
import { formatStandardDate, formatRelativeTime } from '@/utils/dateFormatter';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [summary, setSummary] = useState<AlertSummary>({ active_alerts: 0, acknowledged: 0, resolved_today: 0, total_alerts: 0 });
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('all');
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const itemsPerPage = 10;

  const getAlertStatus = (alert: Alert): 'active' | 'resolved' | 'acknowledged' => {
    if (alert.resolved_at) return 'resolved';
    if (alert.acknowledge_at || (alert as { acknowledged_at?: string }).acknowledged_at) return 'acknowledged';
    return 'active';
  };

  const getSeverity = (alertTitle: string): 'critical' | 'high' | 'warning' | 'info' => {
    const titleLower = alertTitle.toLowerCase();
    if (titleLower.includes('critical') || titleLower.includes('tamper') || titleLower.includes('overflow') || titleLower.includes('flood')) {
      return 'critical';
    }
    if (titleLower.includes('high') || titleLower.includes('blockage') || titleLower.includes('fire')) {
      return 'high';
    }
    if (titleLower.includes('level') || titleLower.includes('collection') || titleLower.includes('battery') || titleLower.includes('low') || titleLower.includes('warn')) {
      return 'warning';
    }
    return 'info';
  };

  const getAlertTypeMeta = (title: string, message: string) => {
    const combined = (title + ' ' + message).toLowerCase();
    if (combined.includes('temp') || combined.includes('temperature') || combined.includes('heat') || combined.includes('fire')) {
      return {
        icon: <Thermometer className="w-4 h-4 text-rose-600 dark:text-rose-400 stroke-[2.2]" />,
        bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-900/40 text-rose-600 dark:text-rose-400",
        priorityText: "High Temperature",
        priorityIcon: <Thermometer className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
        priorityBadge: "bg-rose-50/90 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/50"
      };
    }
    if (combined.includes('battery') || combined.includes('power') || combined.includes('voltage') || combined.includes('charge')) {
      return {
        icon: <BatteryMedium className="w-4 h-4 text-amber-600 dark:text-amber-400 stroke-[2.2]" />,
        bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-900/40 text-amber-600 dark:text-amber-400",
        priorityText: "Low Battery",
        priorityIcon: <BatteryMedium className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />,
        priorityBadge: "bg-amber-50/90 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/50"
      };
    }
    if (combined.includes('sewer') || combined.includes('sewage') || combined.includes('manhole')) {
      return {
        icon: <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 stroke-[2.2]" />,
        bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-900/40 text-rose-600 dark:text-rose-400",
        priorityText: "Sewer Overflow & Blockage",
        priorityIcon: <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
        priorityBadge: "bg-rose-50/90 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/50"
      };
    }
    if (combined.includes('blockage') || combined.includes('silt') || combined.includes('solid waste') || combined.includes('drain')) {
      return {
        icon: <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 stroke-[2.2]" />,
        bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-900/40 text-rose-600 dark:text-rose-400",
        priorityText: "Blockage & Silt",
        priorityIcon: <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
        priorityBadge: "bg-rose-50/90 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/50"
      };
    }
    if (combined.includes('tamper') || combined.includes('tilt') || combined.includes('leak') || combined.includes('overflow') || combined.includes('flood') || combined.includes('water')) {
      return {
        icon: <Droplet className="w-4 h-4 text-sky-600 dark:text-sky-400 stroke-[2.2]" />,
        bg: "bg-sky-50 dark:bg-sky-950/40 border-sky-200/70 dark:border-sky-900/40 text-sky-600 dark:text-sky-400",
        priorityText: "Tamper",
        priorityIcon: <Droplet className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
        priorityBadge: "bg-rose-50/90 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/50"
      };
    }
    return {
      icon: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 stroke-[2.2]" />,
      bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-900/40 text-amber-600 dark:text-amber-400",
      priorityText: "High Warning",
      priorityIcon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />,
      priorityBadge: "bg-amber-50/90 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/50"
    };
  };

  const renderStatusBadge = (severity: 'critical' | 'high' | 'warning' | 'info') => {
    if (severity === 'critical') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shadow-xs whitespace-nowrap">
          <AlertOctagon className="w-3.5 h-3.5 stroke-[2.5]" />
          CRITICAL
        </span>
      );
    }
    if (severity === 'high') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shadow-xs whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
          HIGH
        </span>
      );
    }
    if (severity === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 shadow-xs whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
          WARNING
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 shadow-xs whitespace-nowrap">
        <Info className="w-3.5 h-3.5 stroke-[2.5]" />
        INFO
      </span>
    );
  };

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success('Device ID copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- Data Fetching Logic ---
  const fetchAlerts = useCallback(async () => {
    try {
      const alertsResponse = await getAlerts();
      setAlerts(alertsResponse.data || []);

      const summaryResponse = await getAlertSummary();
      setSummary(summaryResponse.data || { active_alerts: 0, acknowledged: 0, resolved_today: 0, total_alerts: 0 });
    } catch (error) {
      console.error("Failed to fetch alerts data:", error);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const intervalId = setInterval(fetchAlerts, 10000);
    return () => clearInterval(intervalId);
  }, [fetchAlerts]);

  const handleResolve = async (id: string) => {
    try {
      await resolveAlert(id);
      toast.success(`Alert ${id} resolved successfully`);
      fetchAlerts();
    } catch (error) {
      console.error(`Failed to resolve alert ${id}:`, error);
      toast.error('Failed to resolve alert');
    }
  };

  const handleAcknowledge = async (id: string) => {
    try {
      await acknowledgeAlert(id);
      toast.success(`Alert ${id} acknowledged`);
      fetchAlerts();
    } catch (error) {
      console.error(`Failed to acknowledge alert ${id}:`, error);
      toast.error('Failed to acknowledge alert');
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    const status = getAlertStatus(alert);
    const severity = getSeverity(alert.alert_title);
    const matchesTab = activeTab === 'all' || status === activeTab;
    const matchesCategory = filter === 'all' || alert.node_type === filter;
    const matchesSeverity = severityFilter === 'all' || severity === severityFilter;
    const matchesSearch =
      alert.alert_title.toLowerCase().includes(search.toLowerCase()) ||
      alert.message.toLowerCase().includes(search.toLowerCase()) ||
      alert.area.toLowerCase().includes(search.toLowerCase()) ||
      alert.device_id.toLowerCase().includes(search.toLowerCase());

    return matchesTab && matchesCategory && matchesSeverity && matchesSearch;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, filter, search, severityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAlerts.length / itemsPerPage));
  const paginatedAlerts = filteredAlerts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reconcile alert counts between API summary and loaded alert items
  const alertsResolvedCount = alerts.filter(a => getAlertStatus(a) === 'resolved').length;
  const alertsAckCount = alerts.filter(a => getAlertStatus(a) === 'acknowledged').length;
  const alertsActiveCount = alerts.filter(a => getAlertStatus(a) === 'active').length;

  const resolvedCount = Math.max(summary.resolved_today, alertsResolvedCount);
  const ackCount = Math.max(summary.acknowledged, alertsAckCount);
  const activeCount = alerts.length > 0 && alertsActiveCount > 0 && summary.total_alerts > 0
    ? Math.max(0, summary.total_alerts - ackCount - resolvedCount)
    : (summary.active_alerts || alertsActiveCount);
  const totalCount = Math.max(summary.total_alerts, alerts.length, activeCount + ackCount + resolvedCount);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="System Alerts"
        subtitle="Real-time incident detection and operational resolution workflows"
        titleClassName="text-[#0E7390] dark:text-[#2DD4BF] font-extrabold tracking-[-0.02em]"
      />

      {/* Alert Statistics - Clickable Filter Cards (B-03) */}
      <div className="alerts-kpi-grid grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          {
            id: 'active',
            label: 'Active Alerts',
            count: activeCount,
            icon: <AlertTriangle className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
          },
          {
            id: 'acknowledged',
            label: 'Acknowledged',
            count: ackCount,
            icon: <Clock className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
          },
          {
            id: 'resolved',
            label: 'Resolved',
            count: resolvedCount,
            icon: <CheckCircle2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
          },
          {
            id: 'all',
            label: 'Total Incidents',
            count: totalCount,
            icon: <BarChart3 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
          }
        ].map((stat) => {
          const isActiveAlertCard = stat.id === 'active';
          return (
            <div
              key={stat.id}
              onClick={() => {
                setSelectedCard(stat.id);
                setActiveTab(stat.id);
              }}
              className={cn(
                "relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[#08A6C3]/20 dark:border dark:border-[#0096C7]/50 border-t-2 rounded-xl p-3.5 sm:p-4 min-h-[96px] flex flex-col justify-between shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-200 cursor-pointer min-w-0",
                isActiveAlertCard
                  ? "border-t-[#F87171] dark:border-rose-500/60 dark:border-t-2 dark:border-t-rose-500 dark:shadow-[0_0_16px_rgba(244,63,94,0.25)] hover:border-[#F87171]/40 hover:border-t-rose-400 dark:hover:border-rose-400"
                  : "border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-[#08B7C2]/40 hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80",
                selectedCard === stat.id && (
                  isActiveAlertCard
                    ? "ring-2 ring-rose-400/50 border-t-[#F87171] dark:border-t-rose-500"
                    : "ring-2 ring-[#08B7C2]/50 border-t-[#0BB8A1] dark:border-t-[#00A3FF]"
                )
              )}
            >
              <div className="flex items-center gap-2.5 mb-1.5 min-w-0 w-full h-8 sm:h-9">
                <div className={cn(
                  "w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0",
                  isActiveAlertCard
                    ? "bg-rose-500/10 dark:bg-rose-500/20 text-rose-500 dark:text-rose-400 border border-rose-500/30"
                    : "bg-[#08B7C2]/10 dark:bg-[#00D2FF]/15 text-[#08B7C2] dark:text-[#00D2FF] border border-[#08A6C3]/20 dark:border-[#00D2FF]/30"
                )}>
                  {stat.icon}
                </div>
                <h3 className="m-0 font-bold text-xs sm:text-[13.5px] tracking-tight text-[#0E7390] dark:text-[#A0C4E8] uppercase truncate" title={stat.label}>
                  {stat.label}
                </h3>
              </div>
              <p className={cn(
                "m-0 font-extrabold text-[1.75rem] sm:text-[2rem] tracking-tight my-0.5 leading-none whitespace-nowrap",
                isActiveAlertCard ? "text-[#F87171] dark:text-[#FDA4AF]" : "text-[#0F172A] dark:text-[#F8FAFC]"
              )}>
                {stat.count}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by title, device ID, area or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9.5 text-sm border-slate-300 dark:border-slate-700 focus:border-[#0E7390]"
          />
        </div>
        <Select
          value={filter}
          onValueChange={(value) => setFilter(value)}
        >
          <SelectTrigger className="w-full sm:w-52 h-9.5 text-sm border-slate-300 dark:border-slate-700 bg-card text-foreground">
            <Filter className="h-3.5 w-3.5 mr-2 text-slate-500" />
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border shadow-lg z-50">
            <SelectItem value="all">All Subsystems</SelectItem>
            <SelectItem value="water_tank">Water Tanks</SelectItem>
            <SelectItem value="parking">Smart Parking</SelectItem>
            <SelectItem value="drainage">Drainage</SelectItem>
            <SelectItem value="drain_condition">Drain Condition</SelectItem>
            <SelectItem value="sewerage">Sewerage</SelectItem>
            <SelectItem value="dustbin">Smart Bins</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Alert Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val);
          setSelectedCard(val);
        }}
      >
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-9 bg-muted/60 p-0.5">
          <TabsTrigger value="all" className="text-xs">All ({totalCount})</TabsTrigger>
          <TabsTrigger value="active" className="text-xs">Active ({activeCount})</TabsTrigger>
          <TabsTrigger value="acknowledged" className="text-xs">Acknowledged ({ackCount})</TabsTrigger>
          <TabsTrigger value="resolved" className="text-xs">Resolved ({resolvedCount})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          <TooltipProvider delayDuration={200}>
            {filteredAlerts.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="No Alerts Found"
                description={`No alerts match your current filter in the "${activeTab}" category.`}
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-card shadow-xs">
                <table className="w-full text-left border-collapse min-w-[960px]">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11.5px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <th className="py-2.5 px-4 w-[160px]">
                        <div className="flex items-center gap-1.5">
                          <span>Status</span>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className={cn(
                                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-semibold tracking-normal transition-all cursor-pointer border select-none",
                                  severityFilter !== 'all'
                                    ? "bg-[#08B7C2]/15 text-[#0E7390] dark:text-[#2DD4BF] border-[#08A6C3]/40 shadow-xs"
                                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white/90 dark:bg-slate-800/80"
                                )}
                                title="Filter by Status"
                              >
                                <span className="capitalize">
                                  {severityFilter === 'all'
                                    ? 'All'
                                    : severityFilter === 'warning'
                                    ? 'Warning'
                                    : severityFilter}
                                </span>
                                <ChevronDown className="w-3 h-3 text-slate-400" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-44 bg-white dark:bg-[#091729] border border-slate-200 dark:border-[#0096C7]/30 shadow-xl z-50 rounded-lg p-1">
                              <DropdownMenuItem
                                onClick={() => setSeverityFilter('all')}
                                className={cn(
                                  "flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md cursor-pointer",
                                  severityFilter === 'all' && "bg-slate-100 dark:bg-[#0D2038] font-bold text-[#0E7390] dark:text-[#00D2FF]"
                                )}
                              >
                                <span>All Statuses</span>
                                {severityFilter === 'all' && <Check className="w-3.5 h-3.5 text-[#08B7C2]" />}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setSeverityFilter('critical')}
                                className={cn(
                                  "flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md cursor-pointer",
                                  severityFilter === 'critical' && "bg-rose-50 dark:bg-rose-950/40 font-bold text-rose-700 dark:text-rose-300"
                                )}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                  Critical
                                </span>
                                {severityFilter === 'critical' && <Check className="w-3.5 h-3.5 text-rose-600" />}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setSeverityFilter('high')}
                                className={cn(
                                  "flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md cursor-pointer",
                                  severityFilter === 'high' && "bg-rose-50 dark:bg-rose-950/40 font-bold text-rose-700 dark:text-rose-300"
                                )}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                                  High
                                </span>
                                {severityFilter === 'high' && <Check className="w-3.5 h-3.5 text-rose-600" />}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setSeverityFilter('warning')}
                                className={cn(
                                  "flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md cursor-pointer",
                                  severityFilter === 'warning' && "bg-amber-50 dark:bg-amber-950/40 font-bold text-amber-800 dark:text-amber-300"
                                )}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                                  Warning / Low
                                </span>
                                {severityFilter === 'warning' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setSeverityFilter('info')}
                                className={cn(
                                  "flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md cursor-pointer",
                                  severityFilter === 'info' && "bg-sky-50 dark:bg-sky-950/40 font-bold text-sky-800 dark:text-sky-300"
                                )}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                                  Info
                                </span>
                                {severityFilter === 'info' && <Check className="w-3.5 h-3.5 text-sky-600" />}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </th>
                      <th className="py-3 px-4 w-[280px]">Alert Type</th>
                      <th className="py-3 px-4 w-[220px]">Location & Device</th>
                      <th className="py-3 px-4 w-[170px]">Timestamp</th>
                      <th className="py-3 px-4 w-[180px]">Priority</th>
                      <th className="py-3 px-4 text-right pr-6 w-[200px]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {paginatedAlerts.map((alert) => {
                      const status = getAlertStatus(alert);
                      const severity = getSeverity(alert.alert_title);
                      const rawTimestamp = alert.resolved_at || alert.acknowledge_at || alert.created_at || new Date().toISOString();
                      const formattedDate = formatStandardDate(rawTimestamp);
                      const relativeTime = formatRelativeTime(rawTimestamp);
                      const typeMeta = getAlertTypeMeta(alert.alert_title, alert.message);

                      return (
                        <tr
                          key={alert.alert_id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          {/* Column 1: Status */}
                          <td className="py-3.5 px-4 align-middle">
                            {renderStatusBadge(severity)}
                          </td>

                          {/* Column 2: Alert Type */}
                          <td className="py-3.5 px-4 align-middle">
                            <div className="flex items-start gap-2.5">
                              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border shadow-xs mt-0.5", typeMeta.bg)}>
                                {typeMeta.icon}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate leading-snug">
                                  {alert.alert_title}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 leading-normal mt-0.5">
                                  {alert.message}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Column 3: Location & Device */}
                          <td className="py-3.5 px-4 align-middle">
                            <div className="flex items-start gap-2">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs sm:text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate leading-snug">
                                  {alert.city ? `${alert.city}, ${alert.area}` : alert.area}
                                </p>
                                {alert.device_id && (
                                  <span
                                    onClick={(e) => handleCopyId(e, alert.device_id)}
                                    title="Click to copy EUI"
                                    className="font-mono text-[10.5px] text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer inline-flex items-center gap-1 mt-0.5"
                                  >
                                    <span>{alert.device_id}</span>
                                    {copiedId === alert.device_id ? (
                                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5 text-slate-400" />
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Column 4: Timestamp */}
                          <td className="py-3.5 px-4 align-middle">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap cursor-default">
                                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{formattedDate}</span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{relativeTime}</p>
                              </TooltipContent>
                            </Tooltip>
                          </td>

                          {/* Column 5: Priority */}
                          <td className="py-3.5 px-4 align-middle">
                            <span className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-xs whitespace-nowrap", typeMeta.priorityBadge)}>
                              {typeMeta.priorityIcon}
                              <span>{typeMeta.priorityText}</span>
                            </span>
                          </td>

                          {/* Column 6: Action */}
                          <td className="py-3.5 px-4 align-middle text-right pr-6">
                            <div className="inline-flex items-center justify-end gap-2">
                              {status === 'active' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleAcknowledge(alert.alert_id)}
                                  className="h-8 rounded-full px-4 text-xs font-semibold border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                                >
                                  Acknowledge
                                </Button>
                              )}
                              {(status === 'active' || status === 'acknowledged') && (
                                <Button
                                  size="sm"
                                  onClick={() => handleResolve(alert.alert_id)}
                                  className="h-8 rounded-full px-4 text-xs font-semibold bg-[#0E7390] hover:bg-[#0c627b] text-white gap-1.5 shadow-xs"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Resolve
                                </Button>
                              )}
                              {status === 'resolved' && (
                                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5 px-2">
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                  Resolved
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </TooltipProvider>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 pt-3 flex justify-center">
              <Pagination>
                <PaginationContent>
                  {currentPage > 1 && (
                    <PaginationItem>
                      <PaginationPrevious 
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} 
                        className="cursor-pointer"
                      />
                    </PaginationItem>
                  )}

                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1;
                    if (
                      pageNum === 1 || 
                      pageNum === totalPages || 
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <PaginationItem key={i}>
                          <PaginationLink 
                            onClick={() => setCurrentPage(pageNum)} 
                            isActive={currentPage === pageNum}
                            className="cursor-pointer"
                          >
                            {pageNum}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    }
                    return null;
                  })}

                  {currentPage < totalPages && (
                    <PaginationItem>
                      <PaginationNext 
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} 
                        className="cursor-pointer"
                      />
                    </PaginationItem>
                  )}
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AlertsPage;
