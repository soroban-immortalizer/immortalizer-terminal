import { Check, Copy, ExternalLink, KeyRound, Plus, RefreshCw, Send, ShieldAlert, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addStorageKey, buildMaintenanceXdr, removeStorageKey, submitSignedTx } from '../api';
import { ContractTtlSnapshot, TxSubmitResult, WatchedContract, XdrBuildResult } from '../types';
import { signWithFreighter } from '../wallet';

interface ContractInspectorProps {
  contract: WatchedContract | null;
  snapshot: ContractTtlSnapshot | undefined;
  walletAddress: string;
  onClose: () => void;
  onRefresh: () => void;
}

export function ContractInspector({
  contract,
  snapshot,
  walletAddress,
  onClose,
  onRefresh,
}: ContractInspectorProps) {
  const [xdrOutput, setXdrOutput] = useState<XdrBuildResult | null>(null);
  const [submitResult, setSubmitResult] = useState<TxSubmitResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newKeyXdr, setNewKeyXdr] = useState('');
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);

  useEffect(() => {
    setXdrOutput(null);
    setSubmitResult(null);
    setError(null);
  }, [contract?.id]);

  if (!contract) return null;

  async function generateXdr(action: 'extend' | 'restore') {
    if (!contract) return;
    setLoading(true);
    setError(null);
    setSubmitResult(null);
    try {
      const res = await buildMaintenanceXdr(contract.id, {
        action,
        sourceAccount: walletAddress || undefined,
      });
      setXdrOutput(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build XDR');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignAndSubmit() {
    if (!contract || !xdrOutput) return;
    setSubmitting(true);
    setError(null);
    setSubmitResult(null);
    try {
      const signed = await signWithFreighter(xdrOutput.xdrBase64, contract.network);
      if ('error' in signed) {
        setError(signed.error);
        return;
      }
      const res = await submitSignedTx(contract.network, signed.signedTxXdr);
      setSubmitResult(res);
      if (res.status === 'SUCCESS') {
        onRefresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign & submit');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddStorageKey(e: React.FormEvent) {
    e.preventDefault();
    if (!contract || !newKeyXdr.trim()) return;
    setKeyBusy(true);
    setError(null);
    try {
      await addStorageKey(contract.id, {
        keyXdr: newKeyXdr.trim(),
        label: newKeyLabel.trim() || undefined,
      });
      setNewKeyXdr('');
      setNewKeyLabel('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add storage key');
    } finally {
      setKeyBusy(false);
    }
  }

  async function handleRemoveStorageKey(keyXdr: string) {
    if (!contract) return;
    setKeyBusy(true);
    setError(null);
    try {
      await removeStorageKey(contract.id, keyXdr);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove storage key');
    } finally {
      setKeyBusy(false);
    }
  }

  function copyXdr() {
    if (!xdrOutput) return;
    void navigator.clipboard.writeText(xdrOutput.xdrBase64);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const explorerNet = contract.network === 'mainnet' ? 'public' : 'testnet';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-slate-700 rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-[#111827] z-10">
          <div>
            <h3 className="text-base font-bold text-white">{contract.label} — TTL &amp; Footprint</h3>
            <p className="text-xs font-mono text-slate-400 break-all">{contract.contractId}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {snapshot ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400">Live Until Ledger</div>
                <div className="font-mono text-sm font-bold text-white mt-0.5">
                  {snapshot.instanceLiveUntilLedger?.toLocaleString() ?? snapshot.status}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400">Days Left</div>
                <div className="font-mono text-sm font-bold text-violet-300 mt-0.5">
                  {snapshot.instanceDaysRemaining ?? 0} days
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400">Entry Size</div>
                <div className="font-mono text-sm font-bold text-slate-200 mt-0.5">
                  {snapshot.instanceBytes + snapshot.wasmBytes} B
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400">
                  Est. Annual Rent {snapshot.rentSource === 'network_config' ? '(Live)' : ''}
                </div>
                <div className="font-mono text-sm font-bold text-emerald-300 mt-0.5">
                  {snapshot.estAnnualRentXlm} XLM
                </div>
              </div>
            </div>
          ) : (
            <div className="text-slate-400">Scanning Soroban RPC...</div>
          )}

          {snapshot?.wasmHash && (
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-slate-300 break-all">
              WASM Hash: {snapshot.wasmHash}
            </div>
          )}

          {/* Persistent Storage Keys */}
          <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-violet-400" />
                Persistent Storage Keys ({snapshot?.persistentEntries?.length ?? 0})
              </span>
            </div>

            {snapshot?.persistentEntries && snapshot.persistentEntries.length > 0 && (
              <div className="space-y-1.5">
                {snapshot.persistentEntries.map((entry) => (
                  <div
                    key={entry.keyXdr}
                    className="flex items-center justify-between gap-2 p-2 rounded bg-slate-950 border border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="text-slate-200 font-medium truncate">
                        {entry.label || `${entry.keyXdr.slice(0, 18)}...`}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {entry.liveUntilLedger
                          ? `Ledger #${entry.liveUntilLedger.toLocaleString()} (${entry.daysRemaining}d)`
                          : 'ARCHIVED'}{' '}
                        · {entry.bytes} B · {entry.status}
                      </div>
                    </div>
                    <button
                      onClick={() => void handleRemoveStorageKey(entry.keyXdr)}
                      disabled={keyBusy}
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                      title="Remove storage key"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddStorageKey} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                placeholder="Label (e.g. Admin)"
                className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 w-32"
              />
              <input
                type="text"
                value={newKeyXdr}
                onChange={(e) => setNewKeyXdr(e.target.value)}
                placeholder="Base64 LedgerKey XDR..."
                className="flex-1 min-w-[180px] px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={keyBusy || !newKeyXdr.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200"
              >
                <Plus className="w-3 h-3" /> Track Key
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => void generateXdr('extend')}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Build ExtendFootprintTtlOp XDR (+32d)
            </button>
            <button
              onClick={() => void generateXdr('restore')}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold transition"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Build RestoreFootprintOp XDR (Resurrect)
            </button>
          </div>

          {error && (
            <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
              {error}
            </div>
          )}

          {xdrOutput && (
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-violet-300 font-semibold">
                    {xdrOutput.operation} · {xdrOutput.footprintKeysCount} footprint key(s)
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                      xdrOutput.simulated
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {xdrOutput.simulated ? 'Simulated ✓' : 'Unverified'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => void handleSignAndSubmit()}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold text-[11px]"
                  >
                    <Send className="w-3 h-3" />
                    {submitting ? 'Submitting...' : 'Sign & Submit with Freighter'}
                  </button>
                  <button
                    onClick={copyXdr}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[11px]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy XDR
                      </>
                    )}
                  </button>
                </div>
              </div>

              {xdrOutput.totalFeeStroops && (
                <div className="text-[11px] font-mono text-slate-400">
                  Total Fee: {(Number(xdrOutput.totalFeeStroops) / 10_000_000).toFixed(5)} XLM
                  {xdrOutput.resourceFeeStroops
                    ? ` (Resource: ${(Number(xdrOutput.resourceFeeStroops) / 10_000_000).toFixed(5)} XLM)`
                    : ''}
                </div>
              )}

              {xdrOutput.simulationError && (
                <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]">
                  Simulation warning: {xdrOutput.simulationError}
                </div>
              )}

              <pre className="text-[11px] font-mono text-slate-400 break-all whitespace-pre-wrap max-h-36 overflow-y-auto">
                {xdrOutput.xdrBase64}
              </pre>
            </div>
          )}

          {submitResult && (
            <div
              className={`p-3 rounded-lg border space-y-1 ${
                submitResult.status === 'SUCCESS'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              <div className="font-semibold">
                Transaction {submitResult.status}
                {submitResult.ledger ? ` (Ledger #${submitResult.ledger.toLocaleString()})` : ''}
              </div>
              {submitResult.message && <div className="text-[11px]">{submitResult.message}</div>}
              {submitResult.hash && (
                <a
                  href={`https://stellar.expert/explorer/${explorerNet}/tx/${submitResult.hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] underline text-violet-300"
                >
                  {submitResult.hash} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
