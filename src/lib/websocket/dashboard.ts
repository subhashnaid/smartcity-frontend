import { WsManager, WsCallbacks } from './wsManager';
import { BASE_URL } from '@/helper/base_url';

const DASHBOARD_WS_BASE = BASE_URL.replace(/^http/, 'ws');

const PATH_TO_KEY: Record<string, string> = {
  '/dashboard/water-tanks-status': 'water_tanks',
  '/dashboard/smart-parking-status': 'smart_parking',
  '/dashboard/drainage-status': 'drainage',
  '/dashboard/smart-bins-status': 'smart_bins',
  '/dashboard/sewerage-status': 'sewerage',
  '/dashboard/active-alerts-status': 'active_alerts',
  '/dashboard/data-points-status': 'data_points',
  '/dashboard/device-health-status': 'device_health',
  '/dashboard/gateways-status': 'gateways',
};

interface Subscriber {
  key: string | null;
  callbacks: WsCallbacks<any>;
}

let sharedManager: WsManager<Record<string, any>> | null = null;
let latestSnapshot: Record<string, any> | null = null;
const subscribers = new Set<Subscriber>();

function ensureSharedConnection() {
  if (sharedManager) return;
  sharedManager = new WsManager<Record<string, any>>(
    `${DASHBOARD_WS_BASE}/ws/dashboard`,
    {
      onOpen: () => {
        subscribers.forEach((sub) => sub.callbacks.onOpen?.());
      },
      onMessage: (payload) => {
        latestSnapshot = payload;
        subscribers.forEach((sub) => {
          const slice = sub.key ? payload?.[sub.key] : payload;
          if (slice !== undefined) {
            sub.callbacks.onMessage(slice);
          }
        });
      },
      onError: (err) => {
        subscribers.forEach((sub) => sub.callbacks.onError?.(err));
      },
      onClose: (evt) => {
        subscribers.forEach((sub) => sub.callbacks.onClose?.(evt));
      },
    },
    { reconnect: true }
  );
  sharedManager.connect();
}

export function createDashboardWs<T>(path: string, callbacks: WsCallbacks<T>) {
  const key = PATH_TO_KEY[path] ?? null;
  const sub: Subscriber = { key, callbacks };
  subscribers.add(sub);
  ensureSharedConnection();

  if (latestSnapshot) {
    const slice = key ? latestSnapshot?.[key] : latestSnapshot;
    if (slice !== undefined) {
      queueMicrotask(() => {
        if (subscribers.has(sub)) {
          callbacks.onMessage(slice as T);
        }
      });
    }
  }

  return {
    disconnect: () => {
      subscribers.delete(sub);
      if (subscribers.size === 0 && sharedManager) {
        sharedManager.disconnect();
        sharedManager = null;
        latestSnapshot = null;
      }
    },
  };
}
