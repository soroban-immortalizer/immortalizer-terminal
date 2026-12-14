import { Eye, Infinity as InfinityIcon, Plus, Radar, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ContractStatus, ContractTtlSnapshot, NetworkId, WatchedContract } from '../types';

interface RadarTableProps {
  network: NetworkId;
  contracts: WatchedContract[];
  snapshots: Record<string, ContractTtlSnapshot>;
  onInspect: (c: WatchedContract) => void;
  onSelectForEndowment: (c: WatchedContract) => void;
  onAddContract: (contractId: string, label: string) => Promise<void>;
  onRemoveContract: (id: string) => Promise<void>;
}

function statusPill(status: ContractStatus) {
  switch (status) {
    case 'IMMORTAL':
      return 'bg-violet-500/20 text-violet-300 border-violet-500/40';
    case 'HEALTHY':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
    case 'EXPIRING_SOON':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'CRITICAL':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    case 'ARCHIVED':
      return 'bg-rose-950 text-rose-200 border-rose-500/60';
    case 'ERROR':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
    case 'NOT_FOUND':
      return 'bg-slate-800 text-slate-300 border-slate-600';
  }
}

export function RadarTable({
  network,
  contracts,
  snapshots,
  onInspect,
  onSelectForEndowment,
  onAddContract,
  onRemoveContract,
}: RadarTableProps) {
  const [contractId, setContractId] = useState('');
  const [label, setLabel] = useState('');
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setAdding(true);
    try {
      await onAddContract(contractId.trim(), label.trim());
      setContractId('');
      setLabel('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to scan contract');
    } finally {
      setAdding(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Radar className="w-4 h-4 text-violet-400" />
            Live Soroban State-Archival Radar ({network.toUpperCase()})
          </h2>
          <p className="text-xs text-slate-400">
            Reads live <code className="text-slate-300">liveUntilLedgerSeq</code> via Soroban RPC{' '}
            <code className="text-slate-300">getLedgerEntries</code>
          </p>
        </div>

        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (optional)"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 w-32 focus:outline-none focus:border-violet-500"
          />
          <input
            type="text"
            value={contractId}
            onChange={(e) => setContractId(e.target.value)}
            placeholder="Soroban Contract C..."
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white placeholder:text-slate-500 w-56 focus:outline-none focus:border-violet-500"
            required
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-medium text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            {adding ? 'Scanning...' : 'Scan Contract'}
          </button>
        </form>
      </div>

      {err && (
        <div className="px-4 py-2 bg-rose-500/10 border-b border-rose-500/30 text-xs text-rose-300">
          {err}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/40">
              <th className="py-2.5 px-4">Contract</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Instance TTL</th>
              <th className="py-2.5 px-3">WASM TTL</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Est. Annual Rent</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {contracts.map((c) => {
              const snap = snapshots[c.id];
              const days = snap?.instanceDaysRemaining ?? 0;
              const pct = Math.min(100, Math.max(0, (days / 32) * 100));

              return (
                <tr key={c.id} className="hover:bg-slate-800/35 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{c.label}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {c.contractId.slice(0, 8)}...{c.contractId.slice(-6)}
                      {snap?.persistentEntries && snap.persistentEntries.length > 0
                        ? ` · ${snap.persistentEntries.length} key(s)`
                        : ''}
                    </div>
                  </td>

                  <td className="py-3 px-3 font-mono">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[11px]">
                      {snap?.executableType ?? c.category}
                    </span>
                  </td>

                  <td className="py-3 px-3 min-w-[160px]">
                    {snap && snap.instanceDaysRemaining !== null ? (
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono text-[11px]">
                          <span className="text-white">{snap.instanceDaysRemaining}d</span>
                          <span className="text-slate-400">
                            {snap.instanceLedgersRemaining?.toLocaleString()} ledgers
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              days < 3
                                ? 'bg-rose-500'
                                : days < 14
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-500 font-mono">Scanning...</span>
                    )}
                  </td>

                  <td className="py-3 px-3 font-mono text-slate-300">
                    {snap?.wasmDaysRemaining !== null && snap?.wasmDaysRemaining !== undefined
                      ? `${snap.wasmDaysRemaining}d`
                      : 'SAC (Built-in)'}
                  </td>

                  <td className="py-3 px-3">
                    {snap ? (
                      <div className="space-y-0.5">
                        <span
                          title={snap.fetchError}
                          className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[10px] font-semibold ${statusPill(
                            snap.status
                          )}`}
                        >
                          {snap.status}
                        </span>
                        {snap.status === 'ERROR' && snap.fetchError && (
                          <div className="text-[10px] text-orange-300/90 max-w-[140px] truncate">
                            {snap.fetchError}
                          </div>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>

                  <td className="py-3 px-3 text-right font-mono text-slate-200">
                    {snap ? `${snap.estAnnualRentXlm} XLM` : '—'}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onInspect(c)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                      >
                        <Eye className="w-3 h-3" /> TTL &amp; XDR
                      </button>
                      <button
                        onClick={() => onSelectForEndowment(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/30 transition font-medium"
                      >
                        <InfinityIcon className="w-3 h-3" /> Endow
                      </button>
                      <button
                        onClick={() => void onRemoveContract(c.id)}
                        className="p-1.5 rounded-md bg-slate-900 hover:bg-rose-500/20 text-slate-500 hover:text-rose-300 transition"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
