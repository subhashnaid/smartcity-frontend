import { authStorage } from '@/lib/auth';
import type {
  Wg03Category,
  Wg03Complaint,
  Wg03ComplaintStatus,
  Wg03CorroborationStatus,
  Wg03RiskSeverity,
  Wg03SignalType,
  Wg03UserRole,
} from '@/lib/api/wg03Types';

export const SIGNAL_META: Record<Wg03SignalType, { label: string; hint: string }> = {
  QUALITY_CLUSTER: {
    label: 'Dirty Water Health Risk',
    hint: '3+ water-quality complaints in one locality within 7 days',
  },
  RECURRENCE_AFTER_RESOLUTION: {
    label: 'Returned After Ticket Closed',
    hint: 'New complaints reported after individual tickets were closed',
  },
  LOCALITY_CLUSTER: {
    label: 'Repeated Locality Cluster',
    hint: '5+ complaints concentrated in one locality within 7 days',
  },
  CHRONIC_LOW_PRESSURE: {
    label: 'Chronic Low Pressure',
    hint: 'Repeated low-pressure complaints from one locality',
  },
  REPEATED_WARD_SPIKE: {
    label: 'Ward Complaint Surge',
    hint: 'Ward complaint volume reached 2x normal levels',
  },
  WG01_CORROBORATED: {
    label: 'Matches Supply Drop',
    hint: 'Complaints align with a tank supply drop in this ward',
  },
  WG01_UNCORROBORATED_GAP: {
    label: 'Local Distribution Issue',
    hint: 'Complaints repeat even though reservoir outflow appears normal',
  },
};

export const CORR_META: Record<Wg03CorroborationStatus, { label: string; cls: string }> = {
  WG01_CORROBORATED: {
    label: 'Matches Supply Drop',
    cls: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/50',
  },
  WG01_UNCORROBORATED_GAP: {
    label: 'Local Distribution Gap',
    cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
  },
  NOT_OBSERVABLE: {
    label: 'Lab Test Recommended',
    cls: 'bg-teal-50 text-[#0E7390] border-[#08B7C2]/40 dark:bg-teal-950/40 dark:text-[#00D2FF] dark:border-[#0096C7]/40',
  },
  INSUFFICIENT_DATA: {
    label: 'No Tank Data',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900/50 dark:text-slate-400 dark:border-slate-700',
  },
};

export const CATEGORY_LABELS: Record<string, string> = {
  DIRTY_WATER: 'Dirty Water',
  CONTAMINATION: 'Contamination',
  NO_WATER: 'No Water Supply',
  LOW_PRESSURE: 'Low Pressure',
  IRREGULAR_SUPPLY: 'Irregular Supply',
  PIPE_LEAK: 'Pipeline Leak',
};

export const CATEGORY_COLORS: Record<string, string> = {
  CONTAMINATION: '#b91c1c',
  DIRTY_WATER: '#dc2626',
  NO_WATER: '#ea580c',
  LOW_PRESSURE: '#eab308',
  PIPE_LEAK: '#0E7390',
  IRREGULAR_SUPPLY: '#08B7C2',
};

export const STATUS_LABELS: Record<Wg03ComplaintStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const SEVERITY_META: Record<Wg03RiskSeverity, { label: string; cls: string; color: string }> =
  {
    CRITICAL: {
      label: 'Critical',
      cls: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
      color: '#dc2626',
    },
    HIGH: {
      label: 'High',
      cls: 'bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60',
      color: '#ea580c',
    },
    MEDIUM: {
      label: 'Medium',
      cls: 'bg-yellow-50 text-yellow-800 border border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-800/60',
      color: '#eab308',
    },
    LOW: {
      label: 'Low',
      cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
      color: '#16a34a',
    },
  };

export function formatLocalityName(
  localityKey: string | null,
  fallbackWardName?: string | null
): string {
  if (!localityKey) return fallbackWardName ? `${fallbackWardName} (Ward-wide)` : 'Ward-wide';
  if (localityKey.startsWith('geo:')) return 'Nearby Cluster Area';
  return localityKey.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatCategoryName(code: string, apiLabel?: string | null): string {
  return CATEGORY_LABELS[code] ?? apiLabel ?? code;
}

/** Format any ISO timestamp explicitly in Asia/Kolkata (IST) */
export function formatIstDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt);
  return `${formatted} IST`;
}

export function formatIstDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

export function shiftIsoDays(iso: string, deltaDays: number): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  const shifted = new Date(dt.getTime() + deltaDays * 86_400_000);
  return formatIstDate(shifted.toISOString());
}

export function computeSlaCountdown(
  complaint: Wg03Complaint,
  categoriesByCode: Map<string, Wg03Category>,
  asOfIso: string
): { label: string; breached: boolean; completed: boolean } {
  const slaHours = categoriesByCode.get(complaint.category_code)?.sla_hours ?? 24;
  const repMs = new Date(complaint.reported_at).getTime();

  if (complaint.resolved_at || complaint.status === 'RESOLVED' || complaint.status === 'CLOSED') {
    const endMs = new Date(
      complaint.resolved_at ?? complaint.closed_at ?? complaint.updated_at
    ).getTime();
    const tookH = Math.max(0, (endMs - repMs) / 3_600_000);
    const breached = tookH > slaHours;
    return {
      label: breached
        ? `Closed +${(tookH - slaHours).toFixed(1)}h late`
        : `Closed in ${tookH.toFixed(1)}h`,
      breached,
      completed: true,
    };
  }

  const refMs = Math.max(Date.now(), new Date(asOfIso).getTime());
  const asOfMs = Number.isNaN(new Date(asOfIso).getTime()) ? refMs : new Date(asOfIso).getTime();
  const elapsedH = Math.max(0, (asOfMs - repMs) / 3_600_000);
  const diff = slaHours - elapsedH;
  if (diff < 0) {
    return { label: `${Math.abs(diff).toFixed(0)}h overdue`, breached: true, completed: false };
  }
  return { label: `${diff.toFixed(0)}h left`, breached: false, completed: false };
}

/** Resolve current user's role from JWT token claims (defaults to admin in dev mode). */
export function resolveWg03UserRole(): Wg03UserRole {
  const token = authStorage.getToken();
  if (!token) {
    return import.meta.env.DEV ? 'admin' : 'viewer';
  }
  try {
    const parts = token.split('.');
    if (parts.length < 2) return import.meta.env.DEV ? 'admin' : 'viewer';
    const rawB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const paddedB64 = rawB64.padEnd(rawB64.length + ((4 - (rawB64.length % 4)) % 4), '=');
    const json = JSON.parse(atob(paddedB64)) as {
      role?: string;
      roles?: string[];
      user_metadata?: { role?: string };
      app_metadata?: { role?: string };
    };
    const candidates = [
      json.app_metadata?.role,
      json.user_metadata?.role,
      json.role,
      json.roles?.[0],
    ];
    for (const candidate of candidates) {
      const raw = (candidate ?? '').toLowerCase();
      if (raw === 'admin' || raw === 'superadmin' || raw === 'administrator') return 'admin';
      if (raw === 'operator' || raw === 'supervisor') return 'operator';
      if (raw === 'viewer') return 'viewer';
    }
  } catch {
    // ignore malformed JWT payload
  }
  return import.meta.env.DEV ? 'admin' : 'viewer';
}

export function downloadCsvFile(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]): void {
  const escapeCell = (val: string | number | boolean | null | undefined): string => {
    const s = val == null ? '' : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
