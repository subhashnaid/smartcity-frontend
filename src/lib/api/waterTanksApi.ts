import { apiFetch } from "@/lib/auth";
import { BASE_URL, TANKS_BASE_URL } from '@/helper/base_url';

const API_BASE_URL = `${TANKS_BASE_URL}/water-tanks`;
const TANKS_BASE = BASE_URL;

export const createTank = async (payload: any) => {
  return await apiFetch(`${API_BASE_URL}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateTank = async (tankId: string, updatePayload: any) => {
  return await apiFetch(`${API_BASE_URL}/${tankId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatePayload),
  });
};

export const deleteTank = async (tankId: string) => {
  return await apiFetch(`${API_BASE_URL}/${tankId}`, { method: 'DELETE' });
};

export const sendTankDownlink = async (devEUI: string, payload: any) => {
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
  return await apiFetch(`${TANKS_BASE}/water-tanks/loriot/device-profiles`);
};

export const updateChannelPlan = async (devEUI: string, cpTemplateId: number) => {
  return await apiFetch(
    `${TANKS_BASE}/water-tanks/${devEUI}/channel-plan?device_template_id=${cpTemplateId}`,
    { method: "POST" }
  );
};

export const getTankByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${API_BASE_URL}/dashboard/${encodeURIComponent(devEUI)}`);
};

export const fetchTankAnalyticsOverview = async (city: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/overview?city=${encodeURIComponent(city)}`);
};

export const fetchTankStorageAnalytics = async (city: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/storage?city=${encodeURIComponent(city)}`);
};

export const fetchTankStatusDistribution = async (city: string, area: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/storage-distribution?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`);
};

export const fetchTankTrend = async (city: string, area: string, view: string) => {
  return await apiFetch(`${API_BASE_URL}/analytics/water-level-trend?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&view=${view}`);
};
