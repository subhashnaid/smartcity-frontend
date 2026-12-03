import { WsManager, WsCallbacks } from './wsManager';
import { DUSTBINS_BASE_URL } from '@/helper/base_url';

export function subscribeToSmartBinsArea<T>(
  city: string,
  area: string,
  limit: number,
  offset: number,
  callbacks: WsCallbacks<T>
) {
  const wsUrl = DUSTBINS_BASE_URL.replace('http', 'ws') + '/dustbins/ws/dashboard/by-area';
  const manager = new WsManager<T>(wsUrl, callbacks, {
    initialPayload: { city, area, limit, offset },
    reconnect: false
  });
  manager.connect();
  return manager;
}
