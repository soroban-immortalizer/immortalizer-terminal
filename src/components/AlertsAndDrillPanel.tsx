import { AlertTriangle, Award, BellRing, ChevronDown, ChevronUp, Flame, FlaskConical, Plus, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createWebhook, deleteWebhook, fetchWebhooks, testWebhook } from '../api';
import { BountyActivity, RadarAlert, WatchedContract, WebhookConfig } from '../types';

interface AlertsAndDrillPanelProps {
  contracts: WatchedContract[];
  alerts: RadarAlert[];
  bountyActivities?: BountyActivity[];
  onSimulate: (watchedId: string, mode: 'critical' | 'archived') => Promise<void>;
}

const ALL_SEVERITIES: WebhookConfig['events'] = ['WARN', 'CRITICAL', 'ARCHIVED', 'RESURRECTED'];

export function AlertsAndDrillPanel({
  contracts,
  alerts,
  bountyActivities = [],
  onSimulate,
}: AlertsAndDrillPanelProps) {
  const [targetId, setTargetId] = useState(contracts[0]?.id || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [showWebhooks, setShowWebhooks] = useState(false);
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [testingWebhookId, setTestingWebhookId] = useState<string | null>(null);
  const [webhookTestMsg, setWebhookTestMsg] = useState<string | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<WebhookConfig['events']>([
    'CRITICAL',
    'ARCHIVED',
  ]);
  const [webhookErr, setWebhookErr] = useState<string | null>(null);

  // Reset drill target when switching networks or removing the selected contract
  useEffect(() => {
    if (!contracts.some((c) => c.id === targetId)) {
      setTargetId(contracts[0]?.id || '');
    }
  }, [contracts, targetId]);

  useEffect(() => {
    if (!showWebhooks) return;
    void fetchWebhooks()
      .then((res) => setWebhooks(res.webhooks))
      .catch(() => {});
  }, [showWebhooks]);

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

  function toggleEvent(ev: WebhookConfig['events'][number]) {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev]
    );
  }

  async function handleAddWebhook(e: React.FormEvent) {
    e.preventDefault();
    setWebhookErr(null);
    setWebhookTestMsg(null);
    try {
      const res = await createWebhook({
        url: webhookUrl.trim(),
        events: selectedEvents.length > 0 ? selectedEvents : ['CRITICAL', 'ARCHIVED'],
        secret: webhookSecret.trim() || undefined,
      });
      setWebhooks((prev) => [res.webhook, ...prev]);
      setWebhookUrl('');
      setWebhookSecret('');
    } catch (err) {
      setWebhookErr(err instanceof Error ? err.message : 'Failed to create webhook');
    }
  }

  async function handleTestWebhook(id: string) {
    setTestingWebhookId(id);
    setWebhookTestMsg(null);
    setWebhookErr(null);
    try {
      const res = await testWebhook(id);
      setWebhooks((prev) => prev.map((w) => (w.id === id ? res.webhook : w)));
      setWebhookTestMsg(
        res.ok
          ? `Test delivery succeeded (HTTP ${res.status})`
          : `Test delivery failed (${res.error || 'Unknown error'})`
      );
    } catch (err) {
      setWebhookErr(err instanceof Error ? err.message : 'Failed to test webhook');
    } finally {
      setTestingWebhookId(null);
    }
  }

  async function handleDeleteWebhook(id: string) {
    try {
      await deleteWebhook(id);
      setWebhooks((prev) => prev.filter((w) => w.id !== id));
    } catch {
      // ignore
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

      {/* Collapsible Alert Webhooks */}
      <div className="border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => setShowWebhooks((v) => !v)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-slate-900/50 transition"
        >
          <span className="flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5 text-violet-400" />
            Alert Webhooks ({webhooks.length})
          </span>
          {showWebhooks ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>

        {showWebhooks && (
          <div className="px-4 pb-3 space-y-2.5 text-xs">
            <form onSubmit={handleAddWebhook} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hooks.slack.com/services/..."
                  required
                  className="flex-1 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white font-medium"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <input
                type="password"
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                placeholder="Optional HMAC signing secret"
                className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white placeholder:text-slate-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {ALL_SEVERITIES.map((ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => toggleEvent(ev)}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] border transition ${
                      selectedEvents.includes(ev)
                        ? 'bg-violet-500/20 text-violet-300 border-violet-500/40'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    {ev}
                  </button>
                ))}
              </div>
              {webhookErr && (
                <div className="text-[11px] text-rose-300">{webhookErr}</div>
              )}
              {webhookTestMsg && (
                <div className="text-[11px] text-slate-300">{webhookTestMsg}</div>
              )}
            </form>

            {webhooks.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {webhooks.map((wh) => (
                  <div
                    key={wh.id}
                    className="flex items-center justify-between gap-2 p-2 rounded bg-slate-900/80 border border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-200 truncate">
                          {wh.url}
                        </span>
                        {wh.hasSecret && (
                          <span className="px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[9px]">
                            SIGNED
                          </span>
                        )}
                        {wh.lastDeliveryAt && (
                          <span
                            className={`px-1 py-0.5 rounded font-mono text-[9px] border ${
                              wh.lastStatus && wh.lastStatus >= 200 && wh.lastStatus < 300
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {wh.lastStatus ? `HTTP ${wh.lastStatus}` : 'ERR'}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {wh.events.join(', ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTestWebhook(wh.id)}
                        disabled={testingWebhookId === wh.id}
                        className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-[10px]"
                        title="Send test webhook"
                      >
                        <Send className="w-3 h-3" />
                        {testingWebhookId === wh.id ? '...' : 'Test'}
                      </button>
                      <button
                        onClick={() => void handleDeleteWebhook(wh.id)}
                        className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                        title="Delete webhook"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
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

      <div className="px-4 py-2.5 border-y border-slate-800/80 flex items-center justify-between">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-emerald-400" />
          Keeper &amp; Bounty Feed
        </span>
        <span className="text-[11px] font-mono text-slate-400">
          {bountyActivities.length} bumps ·{' '}
          {bountyActivities.reduce((s, b) => s + b.bountyXlm, 0).toFixed(2)} XLM
        </span>
      </div>

      <div className="p-4 space-y-2 max-h-56 overflow-y-auto text-xs">
        {bountyActivities.length === 0 ? (
          <p className="text-slate-500 text-center py-4">
            No keeper bounty payouts recorded yet on this network.
          </p>
        ) : (
          bountyActivities.map((b) => (
            <div
              key={b.id}
              className="p-2.5 rounded-lg border border-emerald-500/25 bg-emerald-500/5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">
                  {b.contractLabel}{' '}
                  <span className="text-[10px] font-mono text-emerald-300">
                    +{b.bountyXlm} XLM
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  Keeper {b.keeper.slice(0, 6)}…{b.keeper.slice(-4)} · {b.mode}
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                {new Date(b.createdAt).toLocaleTimeString()}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
