import { apiFetch } from '@/lib/auth';
import { BASE_URL } from '@/helper/base_url';

export async function sendDeviceDownlink(
  _apiBase: string,
  devEUI: string,
  payload: { port: number; priority: number; confirmed: boolean; data: string }
): Promise<Response> {
  return apiFetch(`${BASE_URL}/mqtt/${encodeURIComponent(devEUI)}/downlink`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
