import { getAddress, isConnected, requestAccess, signTransaction } from '@stellar/freighter-api';
import { NetworkId } from './types';

function formatError(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return 'Freighter error';
}

export async function connectFreighter(): Promise<{ address: string } | { error: string }> {
  try {
    const conn = await isConnected();
    if (!conn.isConnected) {
      return {
        error: 'Freighter extension not detected. Install Freighter or paste a G... address.',
      };
    }
    const access = await requestAccess();
    if (access.error) {
      return { error: formatError(access.error) };
    }
    if (access.address) {
      return { address: access.address };
    }
    const addr = await getAddress();
    if (addr.error) {
      return { error: formatError(addr.error) };
    }
    return addr.address ? { address: addr.address } : { error: 'No address returned' };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to connect Freighter' };
  }
}

export async function signWithFreighter(
  xdrBase64: string,
  network: NetworkId
): Promise<{ signedTxXdr: string } | { error: string }> {
  try {
    const networkPassphrase =
      network === 'mainnet'
        ? 'Public Global Stellar Network ; September 2015'
        : 'Test SDF Network ; September 2015';

    const res = await signTransaction(xdrBase64, { networkPassphrase });
    if (res.error) {
      return { error: formatError(res.error) };
    }
    if (!res.signedTxXdr) {
      return { error: 'Freighter did not return a signed transaction' };
    }
    return { signedTxXdr: res.signedTxXdr };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Signing cancelled or failed' };
  }
}
