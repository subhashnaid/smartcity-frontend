import { apiFetch } from '@/lib/auth';
import { BASE_URL } from '@/helper/base_url';
import { fetchDomainLookupList } from '@/lib/api/devicesApi';

export async function getLookupList(url: string): Promise<Response> {
  return fetchDomainLookupList(url);
}

export async function checkDeviceExists(apiBase: string, devEUI: string): Promise<Response> {
  return apiFetch(`${apiBase}?device_id=${encodeURIComponent(devEUI)}`);
}

export async function createDevice(apiBase: string, payload: any): Promise<Response> {
  return apiFetch(apiBase, {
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
  return apiFetch(`${apiBase}?device_id=${encodeURIComponent(devEUI)}`, {
    method: 'DELETE',
  });
}

export async function getDeviceProfiles(_apiBase?: string): Promise<Response> {
  return apiFetch(`${BASE_URL}/mqtt/profiles`);
}

export async function updateChannelPlan(
  _apiBase: string,
  devEUI: string,
  deviceTemplateId: number
): Promise<Response> {
  return apiFetch(
    `${BASE_URL}/mqtt/${encodeURIComponent(devEUI)}/channel-plan?device_template_id=${deviceTemplateId}`,
    { method: 'POST' }
  );
}
