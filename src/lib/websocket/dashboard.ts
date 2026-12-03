import { WsManager, WsCallbacks } from './wsManager';
import { BASE_URL } from '@/helper/base_url';

const DASHBOARD_WS_BASE = BASE_URL.replace(/^http/, 'ws');

export function createDashboardWs<T>(path: string, callbacks: WsCallbacks<T>) {
  const url = `${DASHBOARD_WS_BASE}${path}`;
  const manager = new WsManager<T>(url, callbacks, { reconnect: true });
  manager.connect();
  return manager;
}
