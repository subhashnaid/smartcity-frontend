import { apiFetch } from '@/lib/auth';
import { GATEWAYS_BASE_URL } from '@/helper/base_url';

const API_BASE = `${GATEWAYS_BASE_URL}/loriot/gateways`;

export async function getUser(): Promise<Response> {
  return apiFetch(`${API_BASE}/user`);
}

export async function getNetworks(): Promise<Response> {
  return apiFetch(`${API_BASE}/networks`);
}

export async function getNetworksWithPagination(perPage: number): Promise<Response> {
  return apiFetch(`${API_BASE}/networks?per_page=${perPage}`);
}

export async function createNetwork(data: any): Promise<Response> {
  return apiFetch(`${API_BASE}/network`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteNetwork(id: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${id}`, {
    method: 'DELETE',
  });
}

export async function getNetwork(id: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${id}`);
}

export async function getNetworkGateways(id: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${id}/gateways`);
}

export async function deleteGateway(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}`, {
    method: 'DELETE',
  });
}

export async function transferGateways(networkId: string, gweuis: string[], destinationNwkHexId: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${networkId}/transfer-gateways`, {
    method: 'POST',
    body: JSON.stringify({ gweuis, destinationNwkHexId }),
  });
}

export async function updateNetworkName(id: string, name: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${id}/name`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}

export async function updateNetworkLocation(id: string, address: string, city: string, country: string, zip: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${id}/location`, {
    method: 'PUT',
    body: JSON.stringify({ address, city, country, zip }),
  });
}

export async function updateNetworkVisibility(id: string, visibility: string): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${id}/visibility`, {
    method: 'PUT',
    body: JSON.stringify({ visibility }),
  });
}

export async function createGateway(networkId: string, data: any): Promise<Response> {
  return apiFetch(`${API_BASE}/network/${networkId}/gateways`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getGateway(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}`);
}

export async function getGatewayAntennas(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/antennas`);
}

export async function getRegions(): Promise<Response> {
  return apiFetch(`${API_BASE}/regions`);
}

export async function updateGatewayRegion(eui: string, region: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/region`, {
    method: 'PUT',
    body: JSON.stringify({ region }),
  });
}

export async function updateGatewayIgnoreData(eui: string, ignore: boolean): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/ignore-data`, {
    method: 'POST',
    body: JSON.stringify({ ignore }),
  });
}

export async function updateGatewayTxGain(eui: string, antennaId: number, txgain: number): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/antennas/${antennaId}`, {
    method: 'PATCH',
    body: JSON.stringify({ txgain }),
  });
}

export async function getCaCertificate(): Promise<Response> {
  return apiFetch(`${API_BASE}/pki/cacertificate`);
}

export async function getGatewayCertificate(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/pki/certificate`);
}

export async function getGatewayPkiInfo(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/pki/info`);
}

export async function generateGatewayCertificate(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/pki/certificate`, {
    method: 'PUT',
    body: JSON.stringify({}),
  });
}

export async function revokeGatewayCertificate(eui: string): Promise<Response> {
  return apiFetch(`${API_BASE}/gateway/${eui}/pki/certificate`, {
    method: 'DELETE',
  });
}
