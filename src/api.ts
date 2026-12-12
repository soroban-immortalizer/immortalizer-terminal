import { NetworkId, RadarStateResponse } from './types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchState(network: NetworkId): Promise<RadarStateResponse> {
  return requestJson(`/api/state?network=${network}`);
}

export function addWatchedContract(body: {
  network: NetworkId;
  contractId: string;
  label?: string;
  category?: 'SAC' | 'DeFi' | 'Token' | 'Custom';
}) {
  return requestJson('/api/contracts', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function removeWatchedContract(id: string) {
  return requestJson(`/api/contracts/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function buildMaintenanceXdr(
  id: string,
  body: { action: 'extend' | 'restore'; sourceAccount?: string; extendToLedgers?: number }
): Promise<{ xdrBase64: string; operation: string; footprintKeysCount: number }> {
  return requestJson(`/api/contracts/${encodeURIComponent(id)}/xdr`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function createEndowment(body: {
  network: NetworkId;
  watchedId: string;
  sponsor: string;
  principalXlm: number;
  apyPercent: number;
  autoBumpThresholdDays: number;
  bountyPerBumpXlm: number;
}) {
  return requestJson('/api/endowments', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function harvestEndowment(id: string) {
  return requestJson(`/api/endowments/${id}/harvest`, { method: 'POST' });
}

export function withdrawEndowment(id: string) {
  return requestJson(`/api/endowments/${id}/withdraw`, { method: 'POST' });
}

export function simulateExpiry(body: { watchedId: string; mode: 'critical' | 'archived' }) {
  return requestJson('/api/simulate-expiry', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
