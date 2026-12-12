import { Check, Copy, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import { buildMaintenanceXdr } from '../api';
import { ContractTtlSnapshot, WatchedContract } from '../types';

interface ContractInspectorProps {
  contract: WatchedContract | null;
  snapshot: ContractTtlSnapshot | undefined;
  walletAddress: string;
  onClose: () => void;
}

export function ContractInspector({
  contract,
  snapshot,
  walletAddress,
  onClose,
}: ContractInspectorProps) {
  const [xdrOutput, setXdrOutput] = useState<{
    xdrBase64: string;
    operation: string;
    footprintKeysCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!contract) return null;

  async function generateXdr(action: 'extend' | 'restore') {
    if (!contract) return;
    setLoading(true);
    setError(null);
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

  function copyXdr() {
    if (!xdrOutput) return;
    void navigator.clipboard.writeText(xdrOutput.xdrBase64);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-slate-700 rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-[#111827]">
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
                  {snapshot.instanceLiveUntilLedger?.toLocaleString() ?? 'ARCHIVED'}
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
                <div className="text-[10px] uppercase text-slate-400">Est. Annual Rent</div>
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
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-violet-300 font-semibold">
                  {xdrOutput.operation} · {xdrOutput.footprintKeysCount} footprint key(s)
                </span>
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
              <pre className="text-[11px] font-mono text-slate-400 break-all whitespace-pre-wrap max-h-40 overflow-y-auto">
                {xdrOutput.xdrBase64}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
