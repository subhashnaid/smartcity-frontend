import { apiFetch } from '@/lib/auth';

export async function sendDeviceDownlink(
  apiBase: string,
  devEUI: string,
  payload: { port: number; priority: number; confirmed: boolean; data: string }
): Promise<Response> {
  return apiFetch(`${apiBase}/${encodeURIComponent(devEUI)}/downlink`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}