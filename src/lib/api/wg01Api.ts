import { apiFetch } from '@/lib/auth';
import { BASE_URL } from '@/helper/base_url';
import type {
  Wg01KpisResponse,
  Wg01TankSummary,
  Wg01WardHourly,
  Wg01WardSummary,
} from '@/lib/api/wg01Types';

export function getWg01ApiBaseUrl(): string {
  const configured = import.meta.env.VITE_WG01_API_BASE_URL || BASE_URL;
  return String(configured).replace(/\/+$/, '');
}

export class Wg01ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'Wg01ApiError';
    this.status = status;
    this.code = code;
  }
}

async function fetchWg01Json<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getWg01ApiBaseUrl()}/wg01${path}`;
  let res: Response;
  try {
    res = await apiFetch(url, init);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach water supply service';
    throw new Wg01ApiError(0, 'network_error', msg);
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
      // Ignore non-JSON error body
    }
    throw new Wg01ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

export function fetchWg01Kpis(date?: string): Promise<Wg01KpisResponse> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return fetchWg01Json<Wg01KpisResponse>(`/kpis${qs}`);
}

export function fetchWg01Tanks(): Promise<Wg01TankSummary[]> {
  return fetchWg01Json<Wg01TankSummary[]>('/tanks');
}

export function fetchWg01Wards(): Promise<Wg01WardSummary[]> {
  return fetchWg01Json<Wg01WardSummary[]>('/wards');
}

export function fetchWg01WardHourly(wardNo: number, date: string): Promise<Wg01WardHourly[]> {
  return fetchWg01Json<Wg01WardHourly[]>(
    `/wards/${encodeURIComponent(String(wardNo))}/hourly?date=${encodeURIComponent(date)}`
  );
}

export async function fetchWg01WardGeoJson(): Promise<GeoJSON.FeatureCollection> {
  const res = await apiFetch(`${BASE_URL}/wards/geojson/all`);
  if (!res.ok) {
    throw new Wg01ApiError(res.status, 'geojson_load_failed', 'Failed to load MTMC ward boundaries');
  }
  return (await res.json()) as GeoJSON.FeatureCollection;
}
