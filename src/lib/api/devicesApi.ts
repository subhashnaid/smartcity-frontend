import { apiFetch } from '@/lib/auth';

export type DeviceDomain = 'water-tanks' | 'dustbins' | 'drainages' | 'sewerages' | 'parking';
export type AnalyticsSlice = 'overview' | 'distribution' | 'trend' | 'extra';

interface AnalyticsCacheEntry {
  expiresAt: number;
  promise: Promise<{ status: number; ok: boolean; body: any }>;
}

const analyticsCache = new Map<string, AnalyticsCacheEntry>();
const ANALYTICS_TTL_MS = 2000;

export async function fetchAnalyticsSlice(
  baseUrl: string,
  domain: DeviceDomain,
  slice: AnalyticsSlice,
  opts: { city: string; area?: string | null; view?: string }
): Promise<Response> {
  const view = opts.view || 'daily';
  const params = new URLSearchParams({ city: opts.city || 'Mangalagiri-Tadepalli', view });
  if (opts.area && opts.area !== 'All Areas') {
    params.set('area', opts.area);
  }

  const url = `${baseUrl}/analytics/${domain}?${params.toString()}`;
  const now = Date.now();
  const cached = analyticsCache.get(url);

  let entryPromise: Promise<{ status: number; ok: boolean; body: any }>;
  if (cached && cached.expiresAt > now) {
    entryPromise = cached.promise;
  } else {
    entryPromise = (async () => {
      const res = await apiFetch(url);
      let body: any = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      return { status: res.status, ok: res.ok, body };
    })();

    analyticsCache.set(url, { expiresAt: now + ANALYTICS_TTL_MS, promise: entryPromise });
    entryPromise.catch(() => analyticsCache.delete(url));
  }

  const result = await entryPromise;
  if (!result.ok) {
    return new Response(JSON.stringify(result.body ?? { detail: 'Analytics request failed' }), {
      status: result.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const payload = result.body?.[slice] ?? {};
  return new Response(JSON.stringify(payload), {
    status: result.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function fetchDomainLookupList(url: string): Promise<Response> {
  const res = await apiFetch(url);
  if (!res.ok) return res;

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    return new Response('[]', { status: res.status, headers: { 'Content-Type': 'application/json' } });
  }

  if (Array.isArray(data)) {
    return new Response(JSON.stringify(data), {
      status: res.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsedUrl = new URL(url, window.location.origin);
  const hasCity = parsedUrl.searchParams.has('city') && Boolean(parsedUrl.searchParams.get('city'));
  const hasArea = parsedUrl.searchParams.has('area') && Boolean(parsedUrl.searchParams.get('area'));

  let list: string[] = [];
  if (hasArea) {
    list = Array.isArray(data?.zones) ? data.zones : [];
  } else if (hasCity) {
    list = Array.isArray(data?.areas) ? data.areas : [];
  } else {
    list = Array.isArray(data?.cities) ? data.cities : [];
  }

  return new Response(JSON.stringify(list), {
    status: res.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
