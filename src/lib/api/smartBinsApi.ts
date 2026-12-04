import { apiFetch } from "@/lib/auth";
import { BASE_URL, DUSTBINS_BASE_URL } from '@/helper/base_url';
import { fetchAnalyticsSlice, fetchDomainLookupList } from '@/lib/api/devicesApi';

const API_BASE_URL = `${DUSTBINS_BASE_URL}/devices/dustbins`;

export const createBin = async (payload: any) => {
  return await apiFetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateBin = async (binId: string, payload: any) => {
  return await apiFetch(`${API_BASE_URL}/${encodeURIComponent(binId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const deleteBin = async (binId: string) => {
  return await apiFetch(`${API_BASE_URL}?device_id=${encodeURIComponent(binId)}`, { method: 'DELETE' });
};

export const sendBinDownlink = async (devEUI: string, payload: any) => {
  return await apiFetch(`${BASE_URL}/mqtt/${encodeURIComponent(devEUI)}/downlink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchLookupList = async (url: string) => {
  return await fetchDomainLookupList(url);
};

export const getDeviceProfiles = async () => {
  return await apiFetch(`${BASE_URL}/mqtt/profiles`);
};

export const updateChannelPlan = async (devEUI: string, cpTemplateId: number) => {
  return await apiFetch(
    `${BASE_URL}/mqtt/${encodeURIComponent(devEUI)}/channel-plan?device_template_id=${cpTemplateId}`,
    { method: "POST" }
  );
};

export const getBinByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${API_BASE_URL}?device_id=${encodeURIComponent(devEUI)}`);
};

export const fetchBinAnalyticsOverview = async (city: string) => {
  return await fetchAnalyticsSlice(DUSTBINS_BASE_URL, 'dustbins', 'overview', { city });
};

export const fetchBinCollectionEfficiency = async (city: string) => {
  return await fetchAnalyticsSlice(DUSTBINS_BASE_URL, 'dustbins', 'extra', { city });
};

export const fetchBinStatusDistribution = async (city: string, area: string) => {
  return await fetchAnalyticsSlice(DUSTBINS_BASE_URL, 'dustbins', 'distribution', { city, area });
};

export const fetchBinTrend = async (city: string, area: string, view: string) => {
  return await fetchAnalyticsSlice(DUSTBINS_BASE_URL, 'dustbins', 'trend', { city, area, view });
};
