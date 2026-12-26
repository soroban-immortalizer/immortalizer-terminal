import { Activity, Infinity as InfinityIcon, KeyRound, Radio, Wallet } from 'lucide-react';
import { useState } from 'react';
import { getStoredApiKey, setStoredApiKey } from '../api';
import { NetworkId, RadarHealthResponse } from '../types';

interface HeaderBarProps {
  network: NetworkId;
  onNetworkChange: (n: NetworkId) => void;
  latestLedger: number;
  protocolVersion: number;
  sseConnected: boolean;
  keeperEnabled?: boolean;
  keeperInfo?: RadarHealthResponse['keeper'][NetworkId];
  authEnabled?: boolean;
  walletAddress: string;
  onWalletChange: (addr: string) => void;
  onConnectFreighter: () => void;
}

export function HeaderBar({
  network,
  onNetworkChange,
  latestLedger,
  protocolVersion,
  sseConnected,
  keeperEnabled = false,
  keeperInfo,
  authEnabled = false,
  walletAddress,
  onWalletChange,
  onConnectFreighter,
}: HeaderBarProps) {
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getStoredApiKey());

  const keeperTooltip = keeperInfo
    ? [
        `Enabled: ${keeperInfo.enabled ? 'Yes' : 'No'}`,
        keeperInfo.publicKey ? `Key: ${keeperInfo.publicKey}` : null,
        keeperInfo.balanceXlm !== null ? `Balance: ${keeperInfo.balanceXlm} XLM` : null,
        keeperInfo.lowBalance
          ? `LOW BALANCE (< ${keeperInfo.lowBalanceThresholdXlm} XLM)`
          : null,
        `Submitted: ${keeperInfo.totalSubmitted}`,
        keeperInfo.lastError ? `Last error: ${keeperInfo.lastError}` : null,
      ]
        .filter(Boolean)
        .join(' | ')
    : undefined;
  return (
    <header className="border-b border-slate-800/90 bg-[#0d1220]/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-500/15 border border-violet-500/40 flex items-center justify-center text-violet-300">
            <InfinityIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">
                SOROBAN IMMORTALIZER
              </h1>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                TTL Radar &amp; Forever Endowments
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Live Soroban state-archival monitor &amp; non-custodial yield-funded TTL keeper
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs">
            <Radio
              className={`w-3.5 h-3.5 ${
                sseConnected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'
              }`}
            />
            <span className="font-mono text-slate-300">
              {sseConnected ? 'RADAR LIVE' : 'SYNCING'}
            </span>
            <span className="text-slate-600">|</span>
            <Activity className="w-3.5 h-3.5 text-violet-400" />
            <span className="font-mono text-violet-300">
              Ledger #{latestLedger > 0 ? latestLedger.toLocaleString() : '—'}
              {protocolVersion > 0 ? ` (P${protocolVersion})` : ''}
            </span>
            <span className="text-slate-600">|</span>
            <span
              title={keeperTooltip}
              className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                keeperEnabled
                  ? keeperInfo?.lowBalance
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {keeperEnabled
                ? keeperInfo?.balanceXlm !== null && keeperInfo?.balanceXlm !== undefined
                  ? `KEEPER ${keeperInfo.lowBalance ? 'LOW ' : ''}${keeperInfo.balanceXlm.toFixed(1)} XLM`
                  : 'KEEPER ON'
                : 'MANUAL'}
            </span>
          </div>

          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
            <button
              onClick={() => onNetworkChange('mainnet')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                network === 'mainnet'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mainnet
            </button>
            <button
              onClick={() => onNetworkChange('testnet')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                network === 'testnet'
                  ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Testnet
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1">
            <Wallet className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => onWalletChange(e.target.value)}
              placeholder="G... Sponsor address"
              className="bg-transparent text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none w-36 sm:w-44"
            />
            <button
              onClick={onConnectFreighter}
              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            >
              Freighter
            </button>
          </div>

          {authEnabled && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowApiKeyInput((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs transition ${
                  apiKeyDraft
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
                title="Configure RADAR_API_KEY for mutating requests"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {apiKeyDraft ? 'API Key Set' : 'Set API Key'}
              </button>
              {showApiKeyInput && (
                <div className="absolute right-0 mt-2 w-64 p-2.5 rounded-lg bg-slate-900 border border-slate-700 shadow-xl z-40 space-y-2">
                  <input
                    type="password"
                    value={apiKeyDraft}
                    onChange={(e) => setApiKeyDraft(e.target.value)}
                    placeholder="RADAR_API_KEY"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setApiKeyDraft('');
                        setStoredApiKey('');
                        setShowApiKeyInput(false);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoredApiKey(apiKeyDraft);
                        setShowApiKeyInput(false);
                      }}
                      className="px-2.5 py-1 rounded bg-violet-600 text-[11px] text-white font-medium"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
