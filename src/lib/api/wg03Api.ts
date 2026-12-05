import { apiFetch } from '@/lib/auth';
import { BASE_URL } from '@/helper/base_url';
import type {
  Wg03BatchComplaintsResponse,
  Wg03Category,
  Wg03Complaint,
  Wg03ComplaintAction,
  Wg03ComplaintBatchPayload,
  Wg03ComplaintCreatePayload,
  Wg03ComplaintPatchPayload,
  Wg03ComplaintsPage,
  Wg03EvaluateResponse,
  Wg03Hotspot,
  Wg03Kpis,
  Wg03RiskAlert,
  Wg03RiskAlertsPage,
  Wg03TrendBucket,
  Wg03WardCorrelation,
} from '@/lib/api/wg03Types';

export interface Wg03OverviewResponse {
  categories: Wg03Category[];
  kpis: Wg03Kpis;
  hotspots: Wg03Hotspot[];
  trends: Wg03TrendBucket[];
}

export function getWg03ApiBaseUrl(): string {
  const configured = import.meta.env.VITE_WG01_API_BASE_URL || BASE_URL;
  return String(configured).replace(/\/+$/, '');
}

export class Wg03ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'Wg03ApiError';
    this.status = status;
    this.code = code;
  }
}

async function fetchWg03Json<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getWg03ApiBaseUrl()}/wg03${path}`;
  const method = (init?.method ?? 'GET').toUpperCase();
  const requestInit: RequestInit =
    method === 'GET' ? { cache: init?.cache ?? 'no-store', ...init } : init ?? {};
  let res: Response;
  try {
    res = await apiFetch(url, requestInit);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach WG-03 backend service';
    throw new Wg03ApiError(0, 'network_error', msg);
  }

  if (!res.ok) {
    let code = `http_${res.status}`;
    let message = `Request failed with status ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.code) code = String(errBody.error.code);
      else if (errBody?.detail?.code) code = String(errBody.detail.code);
      if (errBody?.error?.message) message = String(errBody.error.message);
      else if (errBody?.detail?.message) message = String(errBody.detail.message);
      else if (typeof errBody?.detail === 'string') message = errBody.detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new Wg03ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

export function fetchWg03Overview(params?: {
  granularity?: 'day' | 'week' | 'month';
  wardNo?: number;
  category?: string;
  from?: string;
  to?: string;
  asOf?: string;
}): Promise<Wg03OverviewResponse> {
  const qs = new URLSearchParams();
  if (params?.granularity) qs.set('granularity', params.granularity);
  if (params?.wardNo) qs.set('ward_no', String(params.wardNo));
  if (params?.category) qs.set('category', params.category);
  if (params?.from) qs.set('from', params.from);
  if (params?.to) qs.set('to', params.to);
  if (params?.asOf) qs.set('as_of', params.asOf);
  const s = qs.toString();
  return fetchWg03Json<Wg03OverviewResponse>(`/overview${s ? `?${s}` : ''}`);
}

export async function fetchWg03Categories(): Promise<Wg03Category[]> {
  const data = await fetchWg03Overview();
  return data.categories;
}

export async function fetchWg03Kpis(asOf?: string): Promise<Wg03Kpis> {
  const data = await fetchWg03Overview({ asOf });
  return data.kpis;
}

export async function fetchWg03Hotspots(wardNo?: number, asOf?: string): Promise<Wg03Hotspot[]> {
  const data = await fetchWg03Overview({ wardNo, asOf });
  return data.hotspots;
}

export async function fetchWg03Trends(params: {
  granularity: 'day' | 'week' | 'month';
  wardNo?: number;
  category?: string;
  from?: string;
  to?: string;
}): Promise<Wg03TrendBucket[]> {
  const data = await fetchWg03Overview(params);
  return data.trends;
}

export function fetchWg03Complaints(params: {
  wardNo?: number;
  category?: string;
  status?: string;
  locality?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}): Promise<Wg03ComplaintsPage> {
  const qs = new URLSearchParams();
  if (params.wardNo) qs.set('ward_no', String(params.wardNo));
  if (params.category) qs.set('category', params.category);
  if (params.status) qs.set('status', params.status);
  if (params.locality) qs.set('locality', params.locality);
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  const safeLimit = Math.min(Math.max(params.limit ?? 50, 1), 200);
  qs.set('limit', String(safeLimit));
  qs.set('offset', String(params.offset ?? 0));
  return fetchWg03Json<Wg03ComplaintsPage>(`/complaints?${qs.toString()}`);
}

export async function fetchAllWg03Complaints(params?: {
  wardNo?: number;
}): Promise<Wg03ComplaintsPage> {
  const pageSize = 200;
  const maxItems = 5000;
  const firstPage = await fetchWg03Complaints({
    wardNo: params?.wardNo,
    limit: pageSize,
    offset: 0,
  });
  const items = [...firstPage.items];
  const targetTotal = Math.min(firstPage.total, maxItems);
  let offset = pageSize;
  while (items.length < targetTotal) {
    const page = await fetchWg03Complaints({
      wardNo: params?.wardNo,
      limit: pageSize,
      offset,
    });
    if (page.items.length === 0) break;
    items.push(...page.items);
    offset += page.items.length;
  }
  return {
    items,
    total: firstPage.total,
    limit: items.length,
    offset: 0,
  };
}

export function fetchWg03ComplaintActions(complaintId: number): Promise<Wg03ComplaintAction[]> {
  return fetchWg03Json<Wg03ComplaintAction[]>(`/complaints/${complaintId}/actions`);
}

export function createWg03Complaint(payload: Wg03ComplaintCreatePayload): Promise<Wg03Complaint> {
  return fetchWg03Json<Wg03Complaint>('/complaints', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function batchCreateWg03ComplaintsJson(
  payload: Wg03ComplaintBatchPayload
): Promise<Wg03BatchComplaintsResponse> {
  return fetchWg03Json<Wg03BatchComplaintsResponse>('/complaints/batch', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function batchUploadWg03ComplaintsCsv(csvText: string): Promise<Wg03BatchComplaintsResponse> {
  return fetchWg03Json<Wg03BatchComplaintsResponse>('/complaints/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv' },
    body: csvText,
  });
}

export function patchWg03Complaint(
  complaintId: number,
  payload: Wg03ComplaintPatchPayload
): Promise<Wg03Complaint> {
  return fetchWg03Json<Wg03Complaint>(`/complaints/${complaintId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchWg03Alerts(params?: {
  status?: string;
  severity?: string;
  wardNo?: number;
  signalType?: string;
  limit?: number;
  cursor?: string;
}): Promise<Wg03RiskAlertsPage> {
  const qs = new URLSearchParams({ limit: String(params?.limit ?? 100) });
  if (params?.status) qs.set('status', params.status);
  if (params?.severity) qs.set('severity', params.severity);
  if (params?.wardNo) qs.set('ward_no', String(params.wardNo));
  if (params?.signalType) qs.set('signal_type', params.signalType);
  if (params?.cursor) qs.set('cursor', params.cursor);
  return fetchWg03Json<Wg03RiskAlertsPage>(`/alerts?${qs.toString()}`);
}

export function ackWg03Alert(riskAlertId: number): Promise<Wg03RiskAlert> {
  return fetchWg03Json<Wg03RiskAlert>(`/alerts/${riskAlertId}/ack`, { method: 'POST' });
}

export function resolveWg03Alert(riskAlertId: number): Promise<Wg03RiskAlert> {
  return fetchWg03Json<Wg03RiskAlert>(`/alerts/${riskAlertId}/resolve`, { method: 'POST' });
}

export function fetchWg03WardCorrelation(
  wardNo: number,
  days = 14,
  asOf?: string
): Promise<Wg03WardCorrelation> {
  const qs = new URLSearchParams({ days: String(days) });
  if (asOf) qs.set('as_of', asOf);
  return fetchWg03Json<Wg03WardCorrelation>(`/correlation/${wardNo}?${qs.toString()}`);
}

export function triggerWg03Evaluate(asOf?: string): Promise<Wg03EvaluateResponse> {
  const qs = asOf ? `?as_of=${encodeURIComponent(asOf)}` : '';
  return fetchWg03Json<Wg03EvaluateResponse>(`/evaluate${qs}`, { method: 'POST' });
}
