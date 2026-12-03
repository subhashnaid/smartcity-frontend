import { apiFetch } from "@/lib/auth";
import { BASE_URL, DUSTBINS_BASE_URL } from '@/helper/base_url';

const API_BASE_URL = `${DUSTBINS_BASE_URL}/dustbins`;
const BINS_BASE_URL = BASE_URL;

export const createBin = async (payload: any) => {
  return await apiFetch(`${API_BASE_URL}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateBin = async (binId: string, payload: any) => {
  return await apiFetch(`${API_BASE_URL}/${binId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const deleteBin = async (binId: string) => {
  return await apiFetch(`${API_BASE_URL}/${binId}`, { method: 'DELETE' });
};

export const sendBinDownlink = async (devEUI: string, payload: any) => {
  return await apiFetch(`${API_BASE_URL}/${devEUI}/downlink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchLookupList = async (url: string) => {
  return await apiFetch(url);
};

export const getDeviceProfiles = async () => {
  return await apiFetch(`${BINS_BASE_URL}/dustbins/loriot/device-profiles`);
};

export const updateChannelPlan = async (devEUI: string, cpTemplateId: number) => {
  return await apiFetch(
    `${BINS_BASE_URL}/dustbins/${devEUI}/channel-plan?device_template_id=${cpTemplateId}`,
    { method: "POST" }
  );
};

export const getBinByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${API_BASE_URL}/dashboard/${encodeURIComponent(devEUI)}`);
};

export const fetchBinAnalyticsOverview = async (city: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/overview?city=${encodeURIComponent(city)}`);
};

export const fetchBinCollectionEfficiency = async (city: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/collection-efficiency?city=${encodeURIComponent(city)}`);
};

export const fetchBinStatusDistribution = async (city: string, area: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/status-distribution?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`);
};

export const fetchBinTrend = async (city: string, area: string, view: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/trend?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&view=${view}`);
};
