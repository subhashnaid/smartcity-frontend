import { apiFetch } from '@/lib/auth';
import { GATEWAYS_BASE_URL } from '@/helper/base_url';

const MQTT_STATUS_URL = `${GATEWAYS_BASE_URL}/mqtt/status`;

let cachedStatus: { expiresAt: number; promise: Promise<{ status: number; ok: boolean; body: any }> } | null = null;

async function fetchMqttStatusCached(): Promise<{ status: number; ok: boolean; body: any }> {
  const now = Date.now();
  if (cachedStatus && cachedStatus.expiresAt > now) {
    return cachedStatus.promise;
  }
  const promise = (async () => {
    const res = await apiFetch(MQTT_STATUS_URL);
    let body: any = {};
    try {
      body = await res.json();
    } catch {
      body = {};
    }
    return { status: res.status, ok: res.ok, body };
  })();
  cachedStatus = { expiresAt: now + 2000, promise };
  promise.catch(() => {
    cachedStatus = null;
  });
  return promise;
}

function jsonResponse(payload: any, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function unsupportedResponse(detail = 'Managed via HiveMQ Cloud MQTT broker configuration.'): Response {
  return jsonResponse({ detail }, 501);
}

export async function getUser(): Promise<Response> {
  const res = await fetchMqttStatusCached();
  return jsonResponse(res.ok ? res.body.user ?? {} : res.body, res.status);
}

export async function getNetworks(): Promise<Response> {
  const res = await fetchMqttStatusCached();
  return jsonResponse(res.ok ? res.body.networks ?? [] : res.body, res.status);
}

export async function getNetworksWithPagination(_perPage: number): Promise<Response> {
  return getNetworks();
}

export async function createNetwork(_data: any): Promise<Response> {
  return unsupportedResponse('Network creation is disabled — system uses HiveMQ Cloud MQTT.');
}

export async function deleteNetwork(_id: string): Promise<Response> {
  return unsupportedResponse('Network deletion is disabled — system uses HiveMQ Cloud MQTT.');
}

export async function getNetwork(id: string): Promise<Response> {
  const res = await fetchMqttStatusCached();
  if (!res.ok) return jsonResponse(res.body, res.status);
  const net = (res.body.networks ?? []).find((n: any) => n._id === id || n.hexId === id) ?? res.body.networks?.[0] ?? {};
  return jsonResponse(net, 200);
}

export async function getNetworkGateways(_id: string): Promise<Response> {
  const res = await fetchMqttStatusCached();
  return jsonResponse(res.ok ? res.body.gateways ?? [] : res.body, res.status);
}

export async function deleteGateway(_eui: string): Promise<Response> {
  return unsupportedResponse();
}

export async function transferGateways(_networkId: string, _gweuis: string[], _destinationNwkHexId: string): Promise<Response> {
  return unsupportedResponse();
}

export async function updateNetworkName(_id: string, _name: string): Promise<Response> {
  return unsupportedResponse();
}

export async function updateNetworkLocation(_id: string, _address: string, _city: string, _country: string, _zip: string): Promise<Response> {
  return unsupportedResponse();
}

export async function updateNetworkVisibility(_id: string, _visibility: string): Promise<Response> {
  return unsupportedResponse();
}

export async function createGateway(_networkId: string, _data: any): Promise<Response> {
  return unsupportedResponse();
}

export async function getGateway(eui: string): Promise<Response> {
  const res = await fetchMqttStatusCached();
  if (!res.ok) return jsonResponse(res.body, res.status);
  const gw = (res.body.gateways ?? []).find((g: any) => g._id === eui) ?? res.body.gateways?.[0] ?? {};
  return jsonResponse(gw, 200);
}

export async function getGatewayAntennas(_eui: string): Promise<Response> {
  return jsonResponse([], 200);
}

export async function getRegions(): Promise<Response> {
  const res = await fetchMqttStatusCached();
  return jsonResponse(res.ok ? res.body.regions ?? [] : res.body, res.status);
}

export async function updateGatewayRegion(_eui: string, _region: string): Promise<Response> {
  return unsupportedResponse();
}

export async function updateGatewayIgnoreData(_eui: string, _ignore: boolean): Promise<Response> {
  return unsupportedResponse();
}

export async function updateGatewayTxGain(_eui: string, _antennaId: number, _txgain: number): Promise<Response> {
  return unsupportedResponse();
}

export async function getCaCertificate(): Promise<Response> {
  return jsonResponse({ certificate: 'TLS managed via HiveMQ Cloud CA' }, 200);
}

export async function getGatewayCertificate(_eui: string): Promise<Response> {
  return jsonResponse({}, 200);
}

export async function getGatewayPkiInfo(_eui: string): Promise<Response> {
  return jsonResponse({}, 200);
}

export async function generateGatewayCertificate(_eui: string): Promise<Response> {
  return unsupportedResponse();
}

export async function revokeGatewayCertificate(_eui: string): Promise<Response> {
  return unsupportedResponse();
}
