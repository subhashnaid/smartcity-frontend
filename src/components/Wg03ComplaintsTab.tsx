import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Droplets,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { useWg03ComplaintActions } from '@/hooks/useWg03Data';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_PRIMARY_BTN_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';
import {
  STATUS_LABELS,
  computeSlaCountdown,
  formatCategoryName,
  formatIstDateTime,
} from '@/utils/wg03Labels';
import type { Wg01WardSummary } from '@/lib/api/wg01Types';
import type {
  Wg03BatchComplaintsResponse,
  Wg03Category,
  Wg03Complaint,
  Wg03ComplaintCreatePayload,
  Wg03ComplaintPatchPayload,
  Wg03ComplaintStatus,
} from '@/lib/api/wg03Types';

interface Wg03ComplaintsTabProps {
  complaints: Wg03Complaint[];
  total: number;
  categories: Wg03Category[];
  wards: Wg01WardSummary[];
  asOfIso: string;
  isLoading: boolean;
  isError: boolean;
  canOperate: boolean;
  statusFilter: string;
  categoryFilter: string;
  fromDate: string;
  toDate: string;
  onStatusFilterChange: (v: string) => void;
  onCategoryFilterChange: (v: string) => void;
  onFromDateChange: (v: string) => void;
  onToDateChange: (v: string) => void;
  onCreateComplaint: (payload: Wg03ComplaintCreatePayload) => Promise<void>;
  onUploadCsv: (csvText: string) => Promise<Wg03BatchComplaintsResponse>;
  onPatchComplaint: (id: number, payload: Wg03ComplaintPatchPayload) => Promise<void>;
  onOpenWardDrawer: (wardNo: number) => void;
  onRetry: () => void;
}

const ExpandedComplaintRow: React.FC<{ complaint: Wg03Complaint }> = ({ complaint }) => {
  const actionsQuery = useWg03ComplaintActions(complaint.complaint_id);
  const steps = [
    { label: 'Reported', ok: true },
    { label: 'Assigned', ok: complaint.status !== 'OPEN' || Boolean(complaint.assigned_officer_name) },
    {
      label: 'In progress',
      ok: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(complaint.status),
    },
    { label: 'Resolved', ok: ['RESOLVED', 'CLOSED'].includes(complaint.status) },
    { label: 'Reopened', ok: complaint.reopened_count > 0 },
  ];

  return (
    <div className="space-y-2.5 text-xs">
      <p className="text-slate-800 dark:text-slate-100 leading-relaxed">
        {complaint.description ?? 'No description provided.'}
      </p>
      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        {complaint.department && <span>Department: {complaint.department}</span>}
        {complaint.assigned_officer_name && <span>Officer: {complaint.assigned_officer_name}</span>}
        {complaint.tank_id && <span>Linked Tank: {complaint.tank_id}</span>}
        {complaint.external_ref && <span>External Ref: {complaint.external_ref}</span>}
        <span>Source: {complaint.source}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        {steps.map((s, idx) => (
          <React.Fragment key={s.label}>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                s.ok
                  ? 'border-[#08B7C2]/40 bg-[#08B7C2]/15 text-[#0E7390] dark:text-[#00D2FF]'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <CheckCircle2 className="h-2.5 w-2.5" />
              {s.label}
            </span>
            {idx < steps.length - 1 && <span className="text-slate-400">&gt;</span>}
          </React.Fragment>
        ))}
      </div>
      {actionsQuery.data && actionsQuery.data.length > 0 && (
        <div className="space-y-1 pt-1">
          <p className="text-[11px] font-semibold text-muted-foreground">Action Audit Log</p>
          <div className="space-y-1">
            {actionsQuery.data.map((a) => (
              <div
                key={a.action_id}
                className="flex flex-wrap justify-between gap-2 rounded bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] border border-slate-200/70 dark:border-slate-800"
              >
                <span>
                  <strong>{a.action_type}</strong>
                  {a.from_status || a.to_status
                    ? ` (${a.from_status ?? '—'} → ${a.to_status ?? '—'})`
                    : ''}
                  {a.notes ? ` — ${a.notes}` : ''}
                </span>
                <span className="text-muted-foreground">{formatIstDateTime(a.acted_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const Wg03ComplaintsTab: React.FC<Wg03ComplaintsTabProps> = ({
  complaints,
  total,
  categories,
  wards,
  asOfIso,
  isLoading,
  isError,
  canOperate,
  statusFilter,
  categoryFilter,
  fromDate,
  toDate,
  onStatusFilterChange,
  onCategoryFilterChange,
  onFromDateChange,
  onToDateChange,
  onCreateComplaint,
  onUploadCsv,
  onPatchComplaint,
  onOpenWardDrawer,
  onRetry,
}) => {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 20;

  // New complaint dialog
  const [newOpen, setNewOpen] = useState(false);
  const [newWard, setNewWard] = useState<string>('1');
  const [newCat, setNewCat] = useState<string>('DIRTY_WATER');
  const [newLocality, setNewLocality] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newLat, setNewLat] = useState('');
  const [newLon, setNewLon] = useState('');
  const [newBusy, setNewBusy] = useState(false);
  const [newError, setNewError] = useState<string | null>(null);

  // CSV import dialog
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    'external_ref,reported_at,ward_no,locality,category_code,description\n'
  );
  const [csvResult, setCsvResult] = useState<Wg03BatchComplaintsResponse | null>(null);
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Status update dialog
  const [editTarget, setEditTarget] = useState<Wg03Complaint | null>(null);
  const [editStatus, setEditStatus] = useState<Wg03ComplaintStatus>('OPEN');
  const [editOfficer, setEditOfficer] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    setPageIndex(0);
  }, [statusFilter, categoryFilter, fromDate, toDate]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.category_code === newCat)) {
      setNewCat(categories[0].category_code);
    }
  }, [categories, newCat]);

  const catsByCode = useMemo(
    () => new Map(categories.map((c) => [c.category_code, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return complaints;
    return complaints.filter((c) =>
      [
        `#${c.complaint_id}`,
        `ward ${c.ward_no}`,
        c.ward_name ?? '',
        c.locality ?? '',
        c.category_code,
        c.description ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [complaints, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const pageRows = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const submitNew = async () => {
    setNewError(null);
    const hasLat = newLat.trim().length > 0;
    const hasLon = newLon.trim().length > 0;
    const latNum = hasLat ? Number(newLat) : null;
    const lonNum = hasLon ? Number(newLon) : null;
    if ((hasLat && Number.isNaN(latNum)) || (hasLon && Number.isNaN(lonNum))) {
      setNewError('Latitude and longitude must be valid numbers.');
      return;
    }
    if (newWard === 'GEO' && (latNum === null || lonNum === null)) {
      setNewError('Enter both latitude and longitude to auto-resolve the ward via GPS.');
      return;
    }

    setNewBusy(true);
    try {
      await onCreateComplaint({
        reported_at: new Date().toISOString(),
        ward_no: newWard && newWard !== 'GEO' ? Number(newWard) : null,
        locality: newLocality.trim() || null,
        category_code: newCat,
        description: newDesc.trim() || null,
        latitude: latNum,
        longitude: lonNum,
        source: 'ui_portal',
      });
      setNewOpen(false);
      setNewLocality('');
      setNewDesc('');
      setNewLat('');
      setNewLon('');
    } catch (err) {
      setNewError(err instanceof Error ? err.message : 'Failed to log complaint.');
    } finally {
      setNewBusy(false);
    }
  };

  const submitCsv = async () => {
    setCsvError(null);
    const nonEmptyLines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (nonEmptyLines.length < 2) {
      setCsvError('Provide a CSV header row plus at least one complaint row.');
      return;
    }

    setCsvBusy(true);
    try {
      const res = await onUploadCsv(csvText);
      setCsvResult(res);
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'CSV import failed.');
    } finally {
      setCsvBusy(false);
    }
  };

  const openEdit = (c: Wg03Complaint) => {
    setEditTarget(c);
    setEditStatus(c.status);
    setEditOfficer(c.assigned_officer_name ?? '');
    setEditNotes('');
    setEditError(null);
  };

  const submitEdit = async () => {
    if (!editTarget) return;
    setEditError(null);
    setEditBusy(true);
    try {
      await onPatchComplaint(editTarget.complaint_id, {
        status: editStatus,
        assigned_officer_name: editOfficer.trim() || null,
        notes: editNotes.trim() || null,
      });
      setEditTarget(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update complaint.');
    } finally {
      setEditBusy(false);
    }
  };

  return (
    <>
      <section
        id="wg03-complaints"
        className={WG01_PANEL_CARD_CLASS}
      >
        <div className={`${WG01_PANEL_HEADER_CLASS} flex flex-col xl:flex-row xl:items-center justify-between gap-3`}>
          <div>
            <h2 className={WG01_SECTION_TITLE_CLASS}>
              Individual Citizen Complaints ({total})
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
              Citizen complaint log with resolution deadlines and officer assignments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPageIndex(0);
                }}
                placeholder="Search ticket, locality, text..."
                className={`pl-8 w-[190px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
              />
            </div>

            <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
              <SelectTrigger className={`w-[145px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.category_code} value={c.category_code}>
                    {formatCategoryName(c.category_code, c.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className={`w-[125px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}>
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                {(Object.keys(STATUS_LABELS) as Wg03ComplaintStatus[]).map((st) => (
                  <SelectItem key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              className={`w-[130px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
            />
            <Input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              className={`w-[130px] h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canOperate}
                    onClick={() => {
                      setCsvResult(null);
                      setCsvError(null);
                      setCsvOpen(true);
                    }}
                    className={`h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
                  >
                    <Upload className="h-3.5 w-3.5 mr-1" />
                    Import CSV
                  </Button>
                </span>
              </TooltipTrigger>
              {!canOperate && (
                <TooltipContent className="text-xs">Requires Operator role</TooltipContent>
              )}
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!canOperate}
                    onClick={() => {
                      setNewError(null);
                      setNewOpen(true);
                    }}
                    className={`h-8 text-xs px-3 ${WG01_PRIMARY_BTN_CLASS}`}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    New Complaint
                  </Button>
                </span>
              </TooltipTrigger>
              {!canOperate && (
                <TooltipContent className="text-xs">Requires Operator role</TooltipContent>
              )}
            </Tooltip>
          </div>
        </div>

        <div className="p-0 sm:p-4">
          {isError ? (
            <ErrorState message="Unable to load complaints." onRetry={onRetry} />
          ) : isLoading ? (
            <SkeletonLoader className="h-[260px] w-full rounded-xl" />
          ) : pageRows.length === 0 ? (
            <EmptyState
              title="No matching complaints"
              description="Try clearing search or date filters."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#08A6C3]/20 text-left text-muted-foreground">
                      <th className="py-2 pr-2 w-6" aria-label="Expand" />
                      <th className="py-2 pr-3 font-semibold">Ticket</th>
                      <th className="py-2 pr-3 font-semibold">Reported (IST)</th>
                      <th className="py-2 pr-3 font-semibold">Ward &amp; Locality</th>
                      <th className="py-2 pr-3 font-semibold">Issue</th>
                      <th className="py-2 pr-3 font-semibold">Details</th>
                      <th className="py-2 pr-3 font-semibold">SLA</th>
                      <th className="py-2 pr-3 font-semibold">Reopened</th>
                      <th className="py-2 font-semibold">Status &amp; Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
                    {pageRows.map((c) => {
                      const isExpanded = expandedId === c.complaint_id;
                      const sla = computeSlaCountdown(c, catsByCode, asOfIso);
                      return (
                        <React.Fragment key={c.complaint_id}>
                          <tr className="hover:bg-[#08B7C2]/5">
                            <td className="py-2.5 pr-2 align-top">
                              <button
                                type="button"
                                aria-label="Expand complaint"
                                onClick={() => setExpandedId(isExpanded ? null : c.complaint_id)}
                                className="p-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </td>
                            <td className="py-2.5 pr-3 align-top font-mono font-semibold whitespace-nowrap">
                              #{c.complaint_id}
                            </td>
                            <td className="py-2.5 pr-3 align-top whitespace-nowrap text-muted-foreground">
                              {formatIstDateTime(c.reported_at)}
                            </td>
                            <td className="py-2.5 pr-3 align-top whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onOpenWardDrawer(c.ward_no)}
                                className="text-left hover:underline font-semibold text-[#0E7390] dark:text-[#38bdf8]"
                              >
                                Ward {c.ward_no}
                                {c.ward_name ? ` · ${c.ward_name}` : ''}
                              </button>
                              <div className="text-[11px] text-muted-foreground">
                                {c.locality ?? 'Ward-wide'}
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 align-top">
                              <div className="flex flex-wrap items-center gap-2">
                                {c.health_risk ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300 whitespace-nowrap">
                                    <Droplets className="h-3 w-3 shrink-0" />
                                    <span>
                                      {formatCategoryName(c.category_code, c.category_label)} – Health Risk
                                    </span>
                                  </span>
                                ) : (
                                  <span className="font-medium whitespace-nowrap text-slate-800 dark:text-slate-200">
                                    {formatCategoryName(c.category_code, c.category_label)}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 align-top max-w-[260px]">
                              <span className="text-muted-foreground">
                                {c.description && c.description.length > 65 && !isExpanded
                                  ? `${c.description.slice(0, 65)}…`
                                  : c.description ?? '—'}
                              </span>
                              {c.description && c.description.length > 65 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedId(isExpanded ? null : c.complaint_id)
                                  }
                                  className="ml-1 text-[#0E7390] dark:text-[#38bdf8] font-medium hover:underline"
                                >
                                  {isExpanded ? 'Less' : 'Full text'}
                                </button>
                              )}
                            </td>
                            <td className="py-2.5 pr-3 align-top whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                                  sla.breached
                                    ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300'
                                    : sla.completed
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                                      : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300'
                                }`}
                              >
                                {sla.breached ? (
                                  <AlertCircle className="h-2.5 w-2.5" />
                                ) : (
                                  <Clock className="h-2.5 w-2.5" />
                                )}
                                {sla.label}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 align-top tabular-nums">
                              {c.reopened_count > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700">
                                  <RotateCcw className="h-2.5 w-2.5" /> {c.reopened_count}×
                                </span>
                              ) : (
                                '0'
                              )}
                            </td>
                            <td className="py-2.5 align-top whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold">
                                  {STATUS_LABELS[c.status]}
                                </span>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={!canOperate}
                                        onClick={() => openEdit(c)}
                                        className="h-6 px-2 text-[10px]"
                                      >
                                        <Edit3 className="h-3 w-3 mr-1" />
                                        Update
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  {!canOperate && (
                                    <TooltipContent className="text-xs">
                                      Requires Operator role
                                    </TooltipContent>
                                  )}
                                </Tooltip>
                              </div>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-slate-50/70 dark:bg-[#05152A]/60">
                              <td />
                              <td colSpan={8} className="py-3 pr-4">
                                <ExpandedComplaintRow complaint={c} />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-200/70 dark:border-slate-800 text-xs text-muted-foreground">
                <span>
                  Showing {safePage * pageSize + 1}–
                  {Math.min((safePage + 1) * pageSize, filtered.length)} of {filtered.length}{' '}
                  complaints
                </span>
                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safePage === 0}
                      onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                      className="h-7 px-2.5 text-xs"
                    >
                      Previous
                    </Button>
                    <span className="px-2 tabular-nums">
                      Page {safePage + 1} / {totalPages}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                      className="h-7 px-2.5 text-xs"
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* New Complaint Dialog */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Citizen Water Complaint</DialogTitle>
            <DialogDescription className="text-xs">
              Select a ward or enter coordinates to auto-resolve the ward boundary.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="new-ward">Ward</Label>
                <Select value={newWard} onValueChange={setNewWard}>
                  <SelectTrigger id="new-ward" className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GEO">Auto-resolve via GPS</SelectItem>
                    {wards.map((w) => (
                      <SelectItem key={w.ward_no} value={String(w.ward_no)}>
                        Ward {w.ward_no} · {w.ward_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-cat">Issue Category</Label>
                <Select value={newCat} onValueChange={setNewCat}>
                  <SelectTrigger id="new-cat" className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.category_code} value={c.category_code}>
                        {formatCategoryName(c.category_code, c.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-loc">Locality / Street</Label>
              <Input
                id="new-loc"
                value={newLocality}
                onChange={(e) => setNewLocality(e.target.value)}
                placeholder="e.g. Temple Street"
                className="h-8 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="new-lat">Latitude (optional)</Label>
                <Input
                  id="new-lat"
                  value={newLat}
                  onChange={(e) => setNewLat(e.target.value)}
                  placeholder="16.4820"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-lon">Longitude (optional)</Label>
                <Input
                  id="new-lon"
                  value={newLon}
                  onChange={(e) => setNewLon(e.target.value)}
                  placeholder="80.6097"
                  className="h-8 text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-desc">Description</Label>
              <Textarea
                id="new-desc"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe water quality, pressure, or outage details..."
                rows={3}
                className="text-xs"
              />
            </div>
            {newError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{newError}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={newBusy}
              onClick={() => void submitNew()}
              className="bg-[#0E7390] hover:bg-[#0E7390]/90 text-white"
            >
              {newBusy ? 'Saving...' : 'Submit Complaint'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CSV Import Dialog */}
      <Dialog open={csvOpen} onOpenChange={setCsvOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Batch CSV Complaint Import</DialogTitle>
            <DialogDescription className="text-xs">
              Idempotent on <code>external_ref</code>. Missing <code>ward_no</code> is auto-resolved
              when coordinates lie inside a ward polygon.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <Input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void file.text().then((txt) => setCsvText(txt));
              }}
              className="h-8 text-xs"
            />
            <Textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              className="font-mono text-[11px]"
            />

            {csvError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{csvError}</span>
              </div>
            )}

            {csvResult && (
              <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Created: {csvResult.created_count}
                  </span>
                  <span className="text-amber-700 dark:text-amber-300">
                    Duplicates: {csvResult.duplicate_count}
                  </span>
                  <span className="text-red-700 dark:text-red-300">
                    Rejected: {csvResult.rejected_count}
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="py-1 pr-2">Row</th>
                        <th className="py-1 pr-2">Ref</th>
                        <th className="py-1 pr-2">Outcome</th>
                        <th className="py-1 pr-2">Ward</th>
                        <th className="py-1">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvResult.results.map((r) => (
                        <tr key={r.row_index} className="border-b border-slate-100 dark:border-slate-800">
                          <td className="py-1 pr-2">#{r.row_index + 1}</td>
                          <td className="py-1 pr-2 font-mono">{r.external_ref ?? '—'}</td>
                          <td className="py-1 pr-2 font-semibold uppercase">{r.outcome}</td>
                          <td className="py-1 pr-2">{r.ward_no ?? '—'}</td>
                          <td className="py-1 text-muted-foreground">{r.reason ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setCsvOpen(false)}>
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={csvBusy}
              onClick={() => void submitCsv()}
              className="bg-[#0E7390] hover:bg-[#0E7390]/90 text-white"
            >
              {csvBusy ? 'Importing...' : 'Import Batch'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Update Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Complaint #{editTarget?.complaint_id}</DialogTitle>
            <DialogDescription className="text-xs">
              Updates complaint lifecycle and logs an entry in complaint action history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={editStatus}
                onValueChange={(v) => setEditStatus(v as Wg03ComplaintStatus)}
              >
                <SelectTrigger id="edit-status" className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(STATUS_LABELS) as Wg03ComplaintStatus[]).map((st) => (
                    <SelectItem key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-officer">Assigned Officer</Label>
              <Input
                id="edit-officer"
                value={editOfficer}
                onChange={(e) => setEditOfficer(e.target.value)}
                placeholder="Officer name"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-notes">Action Note</Label>
              <Textarea
                id="edit-notes"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Field action taken, valve check, or inspection note..."
                rows={3}
                className="text-xs"
              />
            </div>
            {editError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{editError}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={editBusy}
              onClick={() => void submitEdit()}
              className="bg-[#0E7390] hover:bg-[#0E7390]/90 text-white"
            >
              {editBusy ? 'Saving...' : 'Save Update'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
