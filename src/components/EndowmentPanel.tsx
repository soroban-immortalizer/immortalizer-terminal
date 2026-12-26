import { Coins, Infinity as InfinityIcon, LogOut, PlusCircle, Sparkles, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildEndowmentXdr, submitSignedTx } from '../api';
import { ContractTtlSnapshot, ForeverEndowment, NetworkId, WatchedContract } from '../types';
import { signWithFreighter } from '../wallet';

const NATIVE_XLM_SAC: Record<NetworkId, string> = {
  mainnet: 'CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA',
  testnet: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
};

interface EndowmentPanelProps {
  network: NetworkId;
  contracts: WatchedContract[];
  snapshots: Record<string, ContractTtlSnapshot>;
  endowments: ForeverEndowment[];
  walletAddress: string;
  selectedContractId: string;
  endowmentContractId: string | null;
  onSelectContractId: (id: string) => void;
  onCreateEndowment: (payload: {
    network: NetworkId;
    watchedId: string;
    sponsor: string;
    principalXlm: number;
    apyPercent: number;
    autoBumpThresholdDays: number;
    bountyPerBumpXlm: number;
    txHash?: string;
  }) => Promise<void>;
  onTopUp: (id: string, amountXlm: number) => Promise<void>;
  onHarvest: (id: string) => Promise<void>;
  onWithdraw: (id: string) => Promise<void>;
  onRefresh: () => void;
}

export function EndowmentPanel({
  network,
  contracts,
  snapshots,
  endowments,
  walletAddress,
  selectedContractId,
  endowmentContractId,
  onSelectContractId,
  onCreateEndowment,
  onTopUp,
  onHarvest,
  onWithdraw,
  onRefresh,
}: EndowmentPanelProps) {
  const [principalXlm, setPrincipalXlm] = useState(250);
  const [apyPercent, setApyPercent] = useState(5.0);
  const [autoBumpThresholdDays, setAutoBumpThresholdDays] = useState(7);
  const [bountyPerBumpXlm, setBountyPerBumpXlm] = useState(0.25);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topUpTargetId, setTopUpTargetId] = useState<string | null>(null);
  const [topUpAmountXlm, setTopUpAmountXlm] = useState(100);
  const [topUpBusy, setTopUpBusy] = useState(false);

  useEffect(() => {
    if (!selectedContractId && contracts.length > 0) {
      onSelectContractId(contracts[0].id);
    }
  }, [contracts, selectedContractId, onSelectContractId]);

  const selectedSnap = snapshots[selectedContractId];
  const estAnnualRent = Number.parseFloat(selectedSnap?.estAnnualRentXlm || '0.5');
  const annualYield = (principalXlm * apyPercent) / 100;
  const selfSustaining = annualYield >= estAnnualRent;
  const runwayPreview = selfSustaining
    ? 'INFINITE ∞'
    : `${(principalXlm / Math.max(0.001, estAnnualRent - annualYield)).toFixed(1)} yrs`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!walletAddress.trim()) {
      setError('Enter a G... Sponsor address in the top bar.');
      return;
    }
    setSubmitting(true);
    try {
      let txHash: string | undefined;
      if (endowmentContractId) {
        const target = contracts.find((c) => c.id === selectedContractId);
        if (!target) throw new Error('Target contract not found');
        const built = await buildEndowmentXdr({
          network,
          action: 'create',
          sourceAccount: walletAddress.trim(),
          targetContractId: target.contractId,
          tokenAddress: NATIVE_XLM_SAC[network],
          principalStroops: String(Math.round(principalXlm * 10_000_000)),
          minTtlLedgers: autoBumpThresholdDays * 16615,
          extendToLedgers: 535680,
          bountyStroops: String(Math.round(bountyPerBumpXlm * 10_000_000)),
          cooldownLedgers: 16615,
          allowPrincipalFallback: false,
        });
        if (!built.simulated) {
          throw new Error(built.simulationError || 'Endowment simulation failed');
        }
        const signed = await signWithFreighter(built.xdrBase64, network);
        if ('error' in signed) throw new Error(signed.error);
        const submitted = await submitSignedTx(network, signed.signedTxXdr);
        if (submitted.status !== 'SUCCESS') {
          throw new Error(submitted.message || `Transaction ${submitted.status}`);
        }
        txHash = submitted.hash;
      }

      await onCreateEndowment({
        network,
        watchedId: selectedContractId,
        sponsor: walletAddress.trim(),
        principalXlm,
        apyPercent,
        autoBumpThresholdDays,
        bountyPerBumpXlm,
        txHash,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to attach endowment');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOnChainHarvest(end: ForeverEndowment) {
    setError(null);
    if (!end.onChain || !endowmentContractId) {
      await onHarvest(end.id);
      return;
    }
    try {
      const built = await buildEndowmentXdr({
        network,
        action: 'harvest',
        sourceAccount: walletAddress.trim(),
        targetContractId: end.contractId,
        amountStroops: String(Math.round(Math.max(0.1, end.bountyPerBumpXlm) * 10_000_000)),
      });
      if (!built.simulated) throw new Error(built.simulationError || 'Simulation failed');
      const signed = await signWithFreighter(built.xdrBase64, network);
      if ('error' in signed) throw new Error(signed.error);
      const submitted = await submitSignedTx(network, signed.signedTxXdr);
      if (submitted.status !== 'SUCCESS') throw new Error(submitted.message || submitted.status);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Harvest failed');
    }
  }

  async function handleExecuteBump(end: ForeverEndowment) {
    setError(null);
    if (!end.onChain || !endowmentContractId) return;
    try {
      const built = await buildEndowmentXdr({
        network,
        action: 'execute_bump',
        sourceAccount: walletAddress.trim(),
        targetContractId: end.contractId,
      });
      if (!built.simulated) throw new Error(built.simulationError || 'Simulation failed');
      const signed = await signWithFreighter(built.xdrBase64, network);
      if ('error' in signed) throw new Error(signed.error);
      const submitted = await submitSignedTx(network, signed.signedTxXdr);
      if (submitted.status !== 'SUCCESS') throw new Error(submitted.message || submitted.status);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bump & Claim failed');
    }
  }

  async function handleOnChainWithdraw(end: ForeverEndowment) {
    setError(null);
    if (!end.onChain || !endowmentContractId) {
      await onWithdraw(end.id);
      return;
    }
    try {
      const built = await buildEndowmentXdr({
        network,
        action: 'withdraw',
        sourceAccount: walletAddress.trim(),
        targetContractId: end.contractId,
        amountStroops: String(Math.round(end.principalXlm * 10_000_000)),
      });
      if (!built.simulated) throw new Error(built.simulationError || 'Simulation failed');
      const signed = await signWithFreighter(built.xdrBase64, network);
      if ('error' in signed) throw new Error(signed.error);
      const submitted = await submitSignedTx(network, signed.signedTxXdr);
      if (submitted.status !== 'SUCCESS') throw new Error(submitted.message || submitted.status);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdraw failed');
    }
  }

  async function handleTopUpSubmit(end: ForeverEndowment) {
    setError(null);
    if (!Number.isFinite(topUpAmountXlm) || topUpAmountXlm <= 0) {
      setError('Enter a positive top-up amount');
      return;
    }
    setTopUpBusy(true);
    try {
      if (end.onChain && endowmentContractId) {
        const built = await buildEndowmentXdr({
          network,
          action: 'top_up',
          sourceAccount: walletAddress.trim(),
          targetContractId: end.contractId,
          amountStroops: String(Math.round(topUpAmountXlm * 10_000_000)),
        });
        if (!built.simulated) throw new Error(built.simulationError || 'Simulation failed');
        const signed = await signWithFreighter(built.xdrBase64, network);
        if ('error' in signed) throw new Error(signed.error);
        const submitted = await submitSignedTx(network, signed.signedTxXdr);
        if (submitted.status !== 'SUCCESS') throw new Error(submitted.message || submitted.status);
        onRefresh();
      } else {
        await onTopUp(end.id, topUpAmountXlm);
      }
      setTopUpTargetId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Top-up failed');
    } finally {
      setTopUpBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-slate-800 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <InfinityIcon className="w-4 h-4 text-violet-400" />
            Non-Custodial Forever Endowments
          </h2>
          <span
            className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
              endowmentContractId
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}
          >
            {endowmentContractId
              ? `On-Chain: ${endowmentContractId.slice(0, 6)}...${endowmentContractId.slice(-4)}`
              : 'Local Simulation Mode'}
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Attach yield-bearing principal to pay Soroban TTL rent forever. Withdraw principal anytime.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-3 border-b border-slate-800/80 text-xs">
        <div>
          <label className="block text-slate-400 mb-1">Target Soroban Contract</label>
          <select
            value={selectedContractId}
            onChange={(e) => onSelectContractId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
          >
            {contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} ({c.contractId.slice(0, 6)}...{c.contractId.slice(-4)})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Principal (XLM)</label>
            <input
              type="number"
              min={1}
              step="1"
              value={principalXlm}
              onChange={(e) => setPrincipalXlm(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Yield APY (%)</label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={apyPercent}
              onChange={(e) => setApyPercent(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Auto-Bump Threshold (Days)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={autoBumpThresholdDays}
              onChange={(e) => setAutoBumpThresholdDays(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Keeper Bounty (XLM)</label>
            <input
              type="number"
              min={0.01}
              step="0.05"
              value={bountyPerBumpXlm}
              onChange={(e) => setBountyPerBumpXlm(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
            />
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase text-slate-400">Projected Runway</div>
            <div className="text-[11px] text-slate-300 font-mono">
              Yield: {annualYield.toFixed(2)} XLM/yr vs Rent: {estAnnualRent.toFixed(2)} XLM/yr
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded font-mono font-bold ${
              selfSustaining
                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
            }`}
          >
            {runwayPreview}
          </span>
        </div>

        {error && (
          <div className="p-2 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !selectedContractId}
          className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {submitting ? 'Attaching Endowment...' : 'Attach Forever Endowment'}
        </button>
      </form>

      <div className="p-4 space-y-2.5 max-h-80 overflow-y-auto text-xs">
        {endowments.length === 0 ? (
          <p className="text-slate-500 text-center py-4">No Forever Endowments attached yet.</p>
        ) : (
          endowments.map((end) => (
            <div
              key={end.id}
              className={`p-3 rounded-lg border space-y-2 ${
                end.active
                  ? 'bg-slate-900/90 border-violet-500/35'
                  : 'bg-slate-900/40 border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-white">{end.contractLabel}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[9px] border ${
                      end.onChain
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {end.onChain ? 'ON-CHAIN' : 'SIMULATED'}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  {end.runwayLabel}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                Principal: {end.principalXlm} XLM · Accrued Yield: {end.accruedYieldXlm} XLM ·
                Bumps: {end.totalBumps}
              </div>
              {end.active && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => void handleOnChainHarvest(end)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[11px]"
                    >
                      <Coins className="w-3 h-3" /> Harvest &amp; Bump TTL
                    </button>
                    {end.onChain && endowmentContractId && (
                      <button
                        onClick={() => void handleExecuteBump(end)}
                        title="Permissionless on-chain TTL extension + bounty claim"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[11px]"
                      >
                        <Zap className="w-3 h-3" /> Bump &amp; Claim
                      </button>
                    )}
                    <button
                      onClick={() =>
                        setTopUpTargetId((cur) => (cur === end.id ? null : end.id))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/30 text-[11px]"
                    >
                      <PlusCircle className="w-3 h-3" /> Top Up
                    </button>
                    <button
                      onClick={() => void handleOnChainWithdraw(end)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
                    >
                      <LogOut className="w-3 h-3" /> Withdraw
                    </button>
                  </div>
                  {topUpTargetId === end.id && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="number"
                        min={1}
                        step="1"
                        value={topUpAmountXlm}
                        onChange={(e) => setTopUpAmountXlm(Number(e.target.value))}
                        className="w-28 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white text-[11px]"
                      />
                      <span className="text-[11px] text-slate-400">XLM</span>
                      <button
                        type="button"
                        disabled={topUpBusy}
                        onClick={() => void handleTopUpSubmit(end)}
                        className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-[11px] font-medium"
                      >
                        {topUpBusy ? 'Topping up...' : 'Confirm'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
