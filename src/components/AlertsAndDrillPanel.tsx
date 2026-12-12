import { AlertTriangle, Flame, FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { RadarAlert, WatchedContract } from '../types';

interface AlertsAndDrillPanelProps {
  contracts: WatchedContract[];
  alerts: RadarAlert[];
  onSimulate: (watchedId: string, mode: 'critical' | 'archived') => Promise<void>;
}

export function AlertsAndDrillPanel({
  contracts,
  alerts,
  onSimulate,
}: AlertsAndDrillPanelProps) {
  const [targetId, setTargetId] = useState(contracts[0]?.id || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function runDrill(mode: 'critical' | 'archived') {
    const id = targetId || contracts[0]?.id;
    if (!id) return;
    setBusy(true);
    setMsg(null);
    try {
      await onSimulate(id, mode);
      setMsg(
        mode === 'archived'
          ? 'Simulated state archival! Check Endowment auto-resurrection or open TTL & XDR to generate RestoreFootprintOp.'
          : 'Simulated TTL decay to 1.5 days remaining!'
      );
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 overflow-hidden flex flex-col">
      <div className="p-4 border-b border-slate-800 space-y-3">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-amber-400" />
          State-Archival Drill &amp; Resurrection Lab
        </h2>
        <div className="space-y-2 text-xs">
          <select
            value={targetId || contracts[0]?.id || ''}
            onChange={(e) => setTargetId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
          >
            {contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} ({c.network})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => void runDrill('critical')}
              disabled={busy || contracts.length === 0}
              className="py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-semibold transition"
            >
              Drop TTL to 1.5 Days
            </button>
            <button
              onClick={() => void runDrill('archived')}
              disabled={busy || contracts.length === 0}
              className="py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 font-semibold flex items-center justify-center gap-1 transition"
            >
              <Flame className="w-3.5 h-3.5" /> Force State Archival
            </button>
          </div>
          {msg && (
            <div className="p-2 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]">
              {msg}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-2.5 border-b border-slate-800/80 flex items-center justify-between">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          Archival &amp; Resurrection Feed
        </span>
        <span className="text-[11px] font-mono text-slate-400">{alerts.length} events</span>
      </div>

      <div className="p-4 space-y-2 max-h-80 overflow-y-auto text-xs">
        {alerts.length === 0 ? (
          <p className="text-slate-500 text-center py-6">
            All watched contracts have healthy TTLs.
          </p>
        ) : (
          alerts.map((al) => (
            <div
              key={al.id}
              className={`p-3 rounded-lg border space-y-1 ${
                al.severity === 'RESURRECTED'
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : al.severity === 'ARCHIVED' || al.severity === 'CRITICAL'
                  ? 'bg-rose-500/10 border-rose-500/30'
                  : 'bg-amber-500/10 border-amber-500/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">{al.title}</span>
                <span className="px-1.5 py-0.5 rounded bg-black/30 font-mono text-[10px]">
                  {al.severity}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">{al.details}</p>
              <div className="text-[10px] font-mono text-slate-400">
                {al.daysRemaining}d ({al.ledgersRemaining.toLocaleString()} ledgers) ·{' '}
                {new Date(al.createdAt).toLocaleTimeString()}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
