import { apiFetch } from "@/lib/auth";
import { BASE_URL, TANKS_BASE_URL } from '@/helper/base_url';
import { fetchAnalyticsSlice, fetchDomainLookupList } from '@/lib/api/devicesApi';

const API_BASE_URL = `${TANKS_BASE_URL}/devices/water-tanks`;

export const createTank = async (payload: any) => {
  return await apiFetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateTank = async (tankId: string, updatePayload: any) => {
  return await apiFetch(`${API_BASE_URL}/${encodeURIComponent(tankId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatePayload),
  });
};

export const deleteTank = async (tankId: string) => {
  return await apiFetch(`${API_BASE_URL}?device_id=${encodeURIComponent(tankId)}`, { method: 'DELETE' });
};

export const sendTankDownlink = async (devEUI: string, payload: any) => {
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

export const getTankByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${API_BASE_URL}?device_id=${encodeURIComponent(devEUI)}`);
};

export const fetchTankAnalyticsOverview = async (city: string) => {
  return await fetchAnalyticsSlice(TANKS_BASE_URL, 'water-tanks', 'overview', { city });
};

export const fetchTankStorageAnalytics = async (city: string) => {
  return await fetchAnalyticsSlice(TANKS_BASE_URL, 'water-tanks', 'extra', { city });
};

export const fetchTankStatusDistribution = async (city: string, area: string) => {
  return await fetchAnalyticsSlice(TANKS_BASE_URL, 'water-tanks', 'distribution', { city, area });
};

export const fetchTankTrend = async (city: string, area: string, view: string) => {
  return await fetchAnalyticsSlice(TANKS_BASE_URL, 'water-tanks', 'trend', { city, area, view });
};
