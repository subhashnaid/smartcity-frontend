import { apiFetch } from "@/lib/auth";
import { BASE_URL, PARKING_BASE_URL } from '@/helper/base_url';
import { fetchAnalyticsSlice, fetchDomainLookupList } from '@/lib/api/devicesApi';

const DEVICES_BASE = `${PARKING_BASE_URL}/devices/parking`;
const BOOKING_BASE = `${PARKING_BASE_URL}/parking`;

const parseAnalyticsParams = (paramsString: string) => {
  const sp = new URLSearchParams(paramsString);
  const city = sp.get('city') || 'Mangalagiri-Tadepalli';
  const area = sp.get('area');
  let view = sp.get('view');
  if (!view && sp.has('days')) {
    const days = Number(sp.get('days'));
    view = days <= 1 ? 'daily' : days >= 30 ? 'monthly' : 'weekly';
  }
  return { city, area, view: view || 'daily' };
};

export const fetchParkingDataApi = async (city: string, area: string) => {
  return await apiFetch(
    `${DEVICES_BASE}?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`
  );
};

export const fetchZoneSlots = async (city: string, area: string, zone: string) => {
  return await apiFetch(
    `${DEVICES_BASE}?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&zone=${encodeURIComponent(zone)}`
  );
};

export const createSlot = async (payload: any) => {
  return await apiFetch(DEVICES_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateSlot = async (deviceId: string, payload: any) => {
  return await apiFetch(`${DEVICES_BASE}/${encodeURIComponent(deviceId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const deleteSlot = async (deviceId: string) => {
  return await apiFetch(`${DEVICES_BASE}?device_id=${encodeURIComponent(deviceId)}`, { method: 'DELETE' });
};

export const deleteZone = async (city: string, area: string, zone: string) => {
  return await apiFetch(
    `${DEVICES_BASE}?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&zone=${encodeURIComponent(zone)}`,
    { method: 'DELETE' }
  );
};

export const sendSlotDownlink = async (devEUI: string, payload: any) => {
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

export const getSlotByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${DEVICES_BASE}?device_id=${encodeURIComponent(devEUI)}`);
};

export const fetchAvailability = async (city: string, area: string, zone: string, bookingDate: string) => {
  return await apiFetch(
    `${BOOKING_BASE}/zones/availability?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}&zone=${encodeURIComponent(zone)}&booking_date=${bookingDate}`
  );
};

export const bookSlot = async (deviceId: string, payload: any) => {
  return await apiFetch(`${BOOKING_BASE}/${encodeURIComponent(deviceId)}/book`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchParkingOverview = async (city: string) => {
  return await fetchAnalyticsSlice(PARKING_BASE_URL, 'parking', 'overview', { city });
};

export const fetchParkingTrend = async (params: string) => {
  return await fetchAnalyticsSlice(PARKING_BASE_URL, 'parking', 'trend', parseAnalyticsParams(params));
};

export const fetchParkingAvailabilityDistribution = async (params: string) => {
  return await fetchAnalyticsSlice(PARKING_BASE_URL, 'parking', 'distribution', parseAnalyticsParams(params));
};

export const fetchParkingAverageOccupancy = async (params: string) => {
  return await fetchAnalyticsSlice(PARKING_BASE_URL, 'parking', 'extra', parseAnalyticsParams(params));
};
