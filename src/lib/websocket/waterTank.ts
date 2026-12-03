import { WsManager, WsCallbacks } from './wsManager';
import { TANKS_BASE_URL } from '@/helper/base_url';

export function subscribeToWaterTanksArea<T>(
  city: string,
  area: string,
  limit: number,
  offset: number,
  callbacks: WsCallbacks<T>
) {
  const wsUrl = TANKS_BASE_URL.replace('http', 'ws') + '/water-tanks/ws/dashboard/by-area';
  const manager = new WsManager<T>(wsUrl, callbacks, {
    initialPayload: { city, area, limit, offset },
    reconnect: false
  });
  manager.connect();
  return manager;
}
