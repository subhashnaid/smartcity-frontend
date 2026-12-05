// Base URL configuration for Smart City APIs
// Automatically switches between local development backend and production/cloud backend.
// Set VITE_API_URL in .env to switch (e.g. VITE_API_URL=http://localhost:8000).

const getBaseUrl = (): string => {
  const envUrl = (import.meta.env?.VITE_API_URL as string | undefined)?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  return "https://api.huebits.in/smartcity";
};

export const BASE_URL = getBaseUrl();
export const TANKS_BASE_URL = BASE_URL;
export const PARKING_BASE_URL = BASE_URL;
export const BINS_BASE_URL = BASE_URL;
export const DUSTBINS_BASE_URL = BASE_URL;
export const DRAINAGE_BASE_URL = BASE_URL;
export const SEWERAGE_BASE_URL = BASE_URL;
export const GATEWAYS_BASE_URL = BASE_URL;

const normalizeExternalUrl = (rawUrl: string | undefined, fallback: string): string => {
  const trimmed = rawUrl?.trim().replace(/\/+$/, '');
  const target = trimmed || fallback;
  return /^https?:\/\//i.test(target) ? target : `https://${target}`;
};

export const YEARLY_FORECASTING_URL = normalizeExternalUrl(
  import.meta.env?.VITE_YEARLY_FORECASTING_URL as string | undefined,
  "https://smart-utility-demand-frontend.vercel.app"
);


