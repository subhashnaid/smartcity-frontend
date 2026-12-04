import { WsManager, WsCallbacks } from './wsManager';
import { DRAINAGE_BASE_URL } from '@/helper/base_url';

export function subscribeToDrainageArea<T>(
  city: string,
  area: string,
  limit: number,
  offset: number,
  callbacks: WsCallbacks<T>
) {
  const wsUrl = DRAINAGE_BASE_URL.replace('http', 'ws') + '/ws/devices/drainages/by-area';
  const manager = new WsManager<T>(wsUrl, callbacks, {
    initialPayload: { city, area, limit, offset },
    reconnect: false
  });
  manager.connect();
  return manager;
}
