import { apiFetch } from "@/lib/auth";
import { PARKING_BASE_URL } from '@/helper/base_url';

const API_BASE = `${PARKING_BASE_URL}/parking`;

export const fetchParkingDataApi = async (city: string, area: string) => {
  return await apiFetch(
    `${API_BASE}/dashboard/by-area?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`
  );
};

export const fetchZoneSlots = async (city: string, area: string, zone: string) => {
  return await apiFetch(
    `${API_BASE}/dashboard/by-zone?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&zone=${encodeURIComponent(zone)}`
  );
};

export const createSlot = async (payload: any) => {
  return await apiFetch(`${API_BASE}/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const updateSlot = async (deviceId: string, payload: any) => {
  return await apiFetch(`${API_BASE}/${deviceId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};

export const deleteSlot = async (deviceId: string) => {
  return await apiFetch(`${API_BASE}/${deviceId}`, { method: 'DELETE' });
};

export const deleteZone = async (city: string, area: string, zone: string) => {
  return await apiFetch(
    `${API_BASE}/zones?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&zone=${encodeURIComponent(zone)}`,
    { method: 'DELETE' }
  );
};

export const sendSlotDownlink = async (devEUI: string, payload: any) => {
  return await apiFetch(`${API_BASE}/${devEUI}/downlink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchLookupList = async (url: string) => {
  return await apiFetch(url);
};

export const getDeviceProfiles = async () => {
  return await apiFetch(`${API_BASE}/loriot/device-profiles`);
};

export const updateChannelPlan = async (devEUI: string, cpTemplateId: number) => {
  return await apiFetch(
    `${API_BASE}/${devEUI}/channel-plan?device_template_id=${cpTemplateId}`,
    { method: "POST" }
  );
};

export const getSlotByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${API_BASE}/dashboard/${encodeURIComponent(devEUI)}`);
};

export const fetchAvailability = async (city: string, area: string, zone: string, bookingDate: string) => {
  return await apiFetch(
    `${API_BASE}/zones/availability?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&zone=${encodeURIComponent(zone)}&booking_date=${bookingDate}`
  );
};

export const bookSlot = async (deviceId: string, payload: any) => {
  return await apiFetch(`${API_BASE}/${deviceId}/book`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchParkingOverview = async (city: string) => {
  return await apiFetch(`${API_BASE}/analytics/overview?city=${encodeURIComponent(city)}`);
};

export const fetchParkingTrend = async (params: string) => {
  return await apiFetch(`${API_BASE}/analytics/trend?${params}`);
};

export const fetchParkingAvailabilityDistribution = async (params: string) => {
  return await apiFetch(`${API_BASE}/analytics/availability-distribution?${params}`);
};

export const fetchParkingAverageOccupancy = async (params: string) => {
  return await apiFetch(`${API_BASE}/analytics/average-occupancy?${params}`);
};
