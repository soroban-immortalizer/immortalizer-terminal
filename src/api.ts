import {
  NetworkId,
  RadarHealthResponse,
  RadarStateResponse,
  TxSubmitResult,
  WebhookConfig,
  XdrBuildResult,
} from './types';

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

export function fetchHealth(): Promise<RadarHealthResponse> {
  return requestJson('/api/health');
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
): Promise<XdrBuildResult> {
  return requestJson(`/api/contracts/${encodeURIComponent(id)}/xdr`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function submitSignedTx(
  network: NetworkId,
  signedXdr: string
): Promise<TxSubmitResult> {
  return requestJson('/api/tx/submit', {
    method: 'POST',
    body: JSON.stringify({ network, signedXdr }),
  });
}

export function buildEndowmentXdr(body: {
  network: NetworkId;
  action: 'create' | 'harvest' | 'withdraw' | 'claim_bounty';
  sourceAccount: string;
  targetContractId: string;
  tokenAddress?: string;
  principalStroops?: string;
  minTtlLedgers?: number;
  extendToLedgers?: number;
  bountyStroops?: string;
  cooldownLedgers?: number;
  allowPrincipalFallback?: boolean;
  amountStroops?: string;
}): Promise<XdrBuildResult> {
  return requestJson('/api/endowments/xdr', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function addStorageKey(id: string, body: { keyXdr: string; label?: string }) {
  return requestJson(`/api/contracts/${encodeURIComponent(id)}/storage-keys`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function removeStorageKey(id: string, keyXdr: string) {
  return requestJson(`/api/contracts/${encodeURIComponent(id)}/storage-keys`, {
    method: 'DELETE',
    body: JSON.stringify({ keyXdr }),
  });
}

export function fetchWebhooks(): Promise<{ webhooks: WebhookConfig[] }> {
  return requestJson('/api/webhooks');
}

export function createWebhook(body: {
  url: string;
  events: WebhookConfig['events'];
}): Promise<{ webhook: WebhookConfig }> {
  return requestJson('/api/webhooks', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function deleteWebhook(id: string) {
  return requestJson(`/api/webhooks/${id}`, { method: 'DELETE' });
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
