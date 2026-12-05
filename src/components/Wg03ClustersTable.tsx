import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Droplets,
  Eye,
  FileSearch,
  FlaskConical,
  Minus,
  RotateCcw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { CorroborationBadge, SeverityBadge } from './Wg03Badges';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';
import {
  SIGNAL_META,
  downloadCsvFile,
  formatCategoryName,
  formatIstDate,
  formatLocalityName,
} from '@/utils/wg03Labels';
import type { Wg03Hotspot, Wg03RiskAlert } from '@/lib/api/wg03Types';

type SortField = 'risk_score' | 'complaint_count' | 'severity' | 'ward_no' | 'distinct_days';
const SEV_ORDER: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

interface Wg03ClustersTableProps {
  hotspots: Wg03Hotspot[];
  alerts: Wg03RiskAlert[];
  selectedWardNo: number | null;
  isLoading: boolean;
  isError: boolean;
  canOperate: boolean;
  busyAlertId: number | null;
  onAckAlert: (id: number) => void;
  onSelectWard: (wardNo: number, openDrawer?: boolean) => void;
  onViewComplaints: (wardNo: number, categoryCode: string) => void;
  onRetry: () => void;
}

function getConciseReason(h: Wg03Hotspot): string {
  if (h.corroboration_status === 'NOT_OBSERVABLE') {
    return 'Field water quality test recommended — tank level sensors do not measure water quality.';
  }
  if (h.corroboration_status === 'WG01_CORROBORATED') {
    return 'Matches a water supply drop from the ward reservoir.';
  }
  if (h.signal_type === 'RECURRENCE_AFTER_RESOLUTION') {
    return 'Issues returned after ticket closure while reservoir supply appears normal.';
  }
  if (h.corroboration_status === 'WG01_UNCORROBORATED_GAP') {
    return 'Reservoir outflow appears normal — possible local pipeline or distribution gap.';
  }
  return SIGNAL_META[h.signal_type]?.hint ?? h.explanation;
}

export const Wg03ClustersTable: React.FC<Wg03ClustersTableProps> = ({
  hotspots,
  alerts,
  selectedWardNo,
  isLoading,
  isError,
  canOperate,
  busyAlertId,
  onAckAlert,
  onSelectWard,
  onViewComplaints,
  onRetry,
}) => {
  const [search, setSearch] = useState('');
  const [sevFilter, setSevFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortField>('risk_score');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(field);
      setSortAsc(false);
    }
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = hotspots.filter((h) => {
      if (sevFilter !== 'ALL' && h.severity !== sevFilter) return false;
      if (!q) return true;
      return [
        `ward ${h.ward_no}`,
        h.ward_name ?? '',
        h.locality_key ?? '',
        h.category_code,
        SIGNAL_META[h.signal_type]?.label ?? '',
        h.explanation,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    list.sort((a, b) => {
      const diff =
        sortBy === 'severity'
          ? (SEV_ORDER[a.severity] ?? 0) - (SEV_ORDER[b.severity] ?? 0)
          : Number(a[sortBy]) - Number(b[sortBy]);
      return sortAsc ? diff : -diff;
    });
    return list;
  }, [hotspots, search, sevFilter, sortBy, sortAsc]);

  const handleExportCsv = () => {
    downloadCsvFile(
      'wg03_warning_clusters.csv',
      [
        'ward_no',
        'ward_name',
        'locality',
        'warning_pattern',
        'category_code',
        'complaint_count',
        'distinct_days',
        'severity',
        'trend',
        'risk_score',
        'corroboration_status',
        'wg01_lpcd_avg',
        'wg01_supply_hours_avg',
        'linked_wg01_alert_id',
        'explanation',
      ],
      rows.map((h) => [
        h.ward_no,
        h.ward_name,
        h.locality_key,
        SIGNAL_META[h.signal_type]?.label ?? h.signal_type,
        h.category_code,
        h.complaint_count,
        h.distinct_days,
        h.severity,
        h.is_emerging ? 'Rising' : 'Steady',
        h.risk_score,
        h.corroboration_status,
        h.wg01_lpcd_avg,
        h.wg01_supply_hours_avg,
        h.linked_wg01_alert_id,
        h.explanation,
      ])
    );
  };

  return (
    <section
      id="wg03-clusters"
      className={WG01_PANEL_CARD_CLASS}
    >
      <div className={`${WG01_PANEL_HEADER_CLASS} flex flex-col lg:flex-row lg:items-center justify-between gap-3`}>
        <div>
          <h2 className={WG01_SECTION_TITLE_CLASS}>
            Repeated Complaint Clusters &amp; Warning Signs ({rows.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
            Grouped by neighbourhood, nearby locations, and recurring complaints after closure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ward or locality..."
              className={`pl-8 w-[180px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
            />
          </div>

          <Select value={sevFilter} onValueChange={setSevFilter}>
            <SelectTrigger className={`w-[125px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}>
              <SelectValue placeholder="All Risks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Risks</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="h-8 text-xs border-[#08A6C3]/30 text-[#0E7390] dark:text-[#00D2FF]"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="p-0">
        {isError ? (
          <div className="p-4">
            <ErrorState message="Failed to load warning clusters." onRetry={onRetry} />
          </div>
        ) : isLoading ? (
          <div className="p-4">
            <SkeletonLoader className="h-[210px] w-full rounded-md" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No active complaint clusters"
              description="Adjust filters or run detection after logging new citizen complaints."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#08A6C3]/20 dark:border-[#0096C7]/30 bg-[#08B7C2]/5 dark:bg-[#091729]/80 text-left text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 pl-3 pr-2 w-8" aria-label="Expand details" />
                  <th className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('ward_no')}
                      className="inline-flex items-center gap-1 font-semibold hover:text-slate-900 dark:hover:text-white"
                    >
                      Ward &amp; Locality <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 pr-3 font-semibold">Warning Pattern &amp; Category</th>
                  <th className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('complaint_count')}
                      className="inline-flex items-center gap-1 font-semibold hover:text-slate-900 dark:hover:text-white"
                    >
                      Reports &amp; Period <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('severity')}
                      className="inline-flex items-center gap-1 font-semibold hover:text-slate-900 dark:hover:text-white"
                    >
                      Risk &amp; Trend <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 pr-3 font-semibold">Tank Supply Check</th>
                  <th className="py-2.5 pr-3 font-semibold min-w-[210px]">Why Flagged</th>
                  <th className="py-2.5 pr-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/70">
                {rows.map((h, i) => {
                  const key = `${h.ward_no}-${h.locality_key ?? 'w'}-${h.category_code}-${h.signal_type}-${i}`;
                  const isOpen = expandedKey === key;
                  const isSelected = selectedWardNo === h.ward_no;
                  const matched =
                    alerts.find(
                      (a) =>
                        a.ward_no === h.ward_no &&
                        a.category_code === h.category_code &&
                        a.locality_key === h.locality_key &&
                        a.status === 'OPEN'
                    ) ??
                    alerts.find(
                      (a) =>
                        a.ward_no === h.ward_no &&
                        a.category_code === h.category_code &&
                        a.status === 'OPEN'
                    );

                  return (
                    <React.Fragment key={key}>
                      <tr
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-[#08B7C2]/10 dark:bg-[#08B7C2]/15'
                            : 'hover:bg-slate-50/80 dark:hover:bg-[#0A2547]/40'
                        }`}
                      >
                        <td className="py-2.5 pl-3 pr-2 align-top">
                          <button
                            type="button"
                            onClick={() => setExpandedKey(isOpen ? null : key)}
                            aria-expanded={isOpen}
                            aria-label={`Expand cluster reasoning for Ward ${h.ward_no}`}
                            className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>

                        <td className="py-2.5 pr-3 align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectWard(h.ward_no, true)}
                            className="text-left font-semibold text-[#0E7390] dark:text-[#00D2FF] hover:underline"
                          >
                            Ward {h.ward_no}
                            {h.ward_name ? ` – ${h.ward_name}` : ''}
                          </button>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatLocalityName(h.locality_key, h.ward_name)}
                          </div>
                        </td>

                        <td className="py-2.5 pr-3 align-top">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {SIGNAL_META[h.signal_type]?.label ?? h.signal_type}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[10px] rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-slate-700 dark:text-slate-300">
                              {h.category_code}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatCategoryName(h.category_code, h.category_label)}
                            </span>
                            {h.health_risk && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300">
                                <Droplets className="h-2.5 w-2.5" />
                                Lab Test Needed
                              </span>
                            )}
                            {h.has_recurrence && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300">
                                <RotateCcw className="h-2.5 w-2.5" />
                                Returned
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 pr-3 align-top whitespace-nowrap tabular-nums">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {h.complaint_count} in {h.distinct_days} days
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatIstDate(h.window_start)} → {formatIstDate(h.window_end)}
                          </div>
                        </td>

                        <td className="py-2.5 pr-3 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <SeverityBadge severity={h.severity} />
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                              {h.is_emerging ? (
                                <>
                                  <TrendingUp className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                                  Rising ({h.last_3d_count} vs {h.prev_3d_count})
                                </>
                              ) : (
                                <>
                                  <Minus className="h-3 w-3 text-slate-400" />
                                  Steady ({h.last_3d_count} vs {h.prev_3d_count})
                                </>
                              )}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 pr-3 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <CorroborationBadge status={h.corroboration_status} />
                            <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                              {h.wg01_lpcd_avg != null
                                ? `${h.wg01_lpcd_avg.toFixed(1)} L/day · ${(
                                    h.wg01_supply_hours_avg ?? 0
                                  ).toFixed(1)} h/day`
                                : 'No tank supply data'}
                            </span>
                            {h.linked_wg01_alert_id != null && (
                              <span className="text-[11px] font-medium text-[#0E7390] dark:text-[#00D2FF]">
                                Supply Alert #{h.linked_wg01_alert_id}
                                {h.tank_id ? ` (${h.tank_id})` : ''}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 pr-3 align-top max-w-[280px]">
                          <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
                            {getConciseReason(h)}
                          </p>
                          <button
                            type="button"
                            onClick={() => setExpandedKey(isOpen ? null : key)}
                            className="mt-1 text-[11px] font-medium text-[#0E7390] dark:text-[#00D2FF] hover:underline"
                          >
                            {isOpen ? 'Hide full reason' : 'Read full backend explanation'}
                          </button>
                        </td>

                        <td className="py-2.5 pr-3 align-top whitespace-nowrap">
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onSelectWard(h.ward_no, true)}
                              className="h-7 px-2 text-[11px] border-[#08A6C3]/30"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Inspect
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => onViewComplaints(h.ward_no, h.category_code)}
                              className="h-7 px-2 text-[11px]"
                            >
                              <FileSearch className="h-3 w-3 mr-1" />
                              Tickets
                            </Button>
                            {matched && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={!canOperate || busyAlertId === matched.risk_alert_id}
                                      onClick={() => onAckAlert(matched.risk_alert_id)}
                                      className="h-7 px-2 text-[11px] border-[#08A6C3]/40 text-[#0E7390] dark:text-[#00D2FF]"
                                    >
                                      <CheckCircle2 className="h-3 w-3 mr-1" />
                                      Ack
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                {!canOperate && (
                                  <TooltipContent className="text-xs">
                                    Operator role required to acknowledge
                                  </TooltipContent>
                                )}
                              </Tooltip>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-slate-50/90 dark:bg-[#05152A]/80">
                          <td />
                          <td colSpan={7} className="py-3 pr-4 space-y-2 text-xs">
                            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                              <strong className="font-semibold">Backend cluster reason:</strong>{' '}
                              {h.explanation}
                            </p>
                            {h.corroboration_status === 'NOT_OBSERVABLE' && (
                              <p className="inline-flex items-center gap-1.5 rounded border border-red-200 bg-red-50/80 px-2.5 py-1 text-[11px] text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                                Ultrasonic tank-level sensors cannot measure water quality or
                                bacterial contamination — field sampling and laboratory testing are
                                required.
                              </p>
                            )}
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>Risk score: {h.risk_score}</span>
                              {h.tank_id && <span>Serving tank: {h.tank_id}</span>}
                              {h.centroid_lat != null && h.centroid_lon != null && (
                                <span>
                                  GPS centroid: {h.centroid_lat.toFixed(5)},{' '}
                                  {h.centroid_lon.toFixed(5)}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
