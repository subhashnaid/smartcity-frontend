import { apiFetch } from '@/lib/auth';

// ==========================================
// Lookup APIs
// ==========================================

export async function getLookupList(url: string): Promise<Response> {
  return apiFetch(url);
}

// ==========================================
// Device APIs
// ==========================================

export async function checkDeviceExists(apiBase: string, devEUI: string): Promise<Response> {
  return apiFetch(`${apiBase}/dashboard/${encodeURIComponent(devEUI)}`);
}

export async function createDevice(apiBase: string, payload: any): Promise<Response> {
  return apiFetch(`${apiBase}/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateDevice(apiBase: string, devEUI: string, payload: any): Promise<Response> {
  return apiFetch(`${apiBase}/${encodeURIComponent(devEUI)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteDevice(apiBase: string, devEUI: string): Promise<Response> {
  return apiFetch(`${apiBase}/${encodeURIComponent(devEUI)}`, {
    method: 'DELETE',
  });
}

// ==========================================
// LORIOT APIs
// ==========================================

export async function getDeviceProfiles(apiBase: string): Promise<Response> {
  return apiFetch(`${apiBase}/loriot/device-profiles`);
}

export async function updateChannelPlan(apiBase: string, devEUI: string, deviceTemplateId: number): Promise<Response> {
  return apiFetch(
    `${apiBase}/${encodeURIComponent(devEUI)}/channel-plan?device_template_id=${deviceTemplateId}`,
    { method: 'POST' }
  );
}
