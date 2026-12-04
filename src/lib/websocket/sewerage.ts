import { WsManager, WsCallbacks } from "./wsManager";
import { SEWERAGE_BASE_URL } from "@/helper/base_url";

export function subscribeToSewerageArea<T>(
  city: string,
  area: string,
  limit: number,
  offset: number,
  callbacks: WsCallbacks<T>
) {
  const wsUrl = SEWERAGE_BASE_URL.replace("http", "ws") + "/ws/devices/sewerages/by-area";
  const manager = new WsManager<T>(wsUrl, callbacks, {
    initialPayload: { city, area, limit, offset },
    reconnect: false,
  });
  manager.connect();
  return manager;
}
