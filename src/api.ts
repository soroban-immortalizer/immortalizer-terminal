import {
  NetworkId,
  RadarHealthResponse,
  RadarStateResponse,
  TxSubmitResult,
  WebhookConfig,
  XdrBuildResult,
} from './types';

const API_KEY_STORAGE = 'immortalizer_api_key';

export function getStoredApiKey(): string {
  try {
    return sessionStorage.getItem(API_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      sessionStorage.setItem(API_KEY_STORAGE, trimmed);
    } else {
      sessionStorage.removeItem(API_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const apiKey = getStoredApiKey();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(apiKey ? { 'X-API-Key': apiKey } : {}),
  };
  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options?.headers as Record<string, string> | undefined),
    },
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
  action:
    | 'create'
    | 'top_up'
    | 'harvest'
    | 'harvest_from_vault'
    | 'withdraw'
    | 'claim_bounty'
    | 'execute_bump'
    | 'update_config';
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
  secret?: string;
}): Promise<{ webhook: WebhookConfig }> {
  return requestJson('/api/webhooks', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function testWebhook(
  id: string
): Promise<{ ok: boolean; status: number | null; error?: string; webhook: WebhookConfig }> {
  return requestJson(`/api/webhooks/${id}/test`, { method: 'POST' });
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
  txHash?: string;
}) {
  return requestJson('/api/endowments', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function topUpEndowment(id: string, amountXlm: number) {
  return requestJson(`/api/endowments/${id}/top-up`, {
    method: 'POST',
    body: JSON.stringify({ amountXlm }),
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
