import { useCallback, useEffect, useState } from 'react';
import {
  addWatchedContract,
  createEndowment,
  fetchHealth,
  fetchState,
  harvestEndowment,
  removeWatchedContract,
  simulateExpiry,
  topUpEndowment,
  withdrawEndowment,
} from './api';
import { AlertsAndDrillPanel } from './components/AlertsAndDrillPanel';
import { ContractInspector } from './components/ContractInspector';
import { EndowmentPanel } from './components/EndowmentPanel';
import { HeaderBar } from './components/HeaderBar';
import { RadarTable } from './components/RadarTable';
import { NetworkId, RadarHealthResponse, RadarStateResponse, WatchedContract } from './types';
import { connectFreighter } from './wallet';

export default function App() {
  const [network, setNetwork] = useState<NetworkId>('testnet');
  const [data, setData] = useState<RadarStateResponse | null>(null);
  const [health, setHealth] = useState<RadarHealthResponse | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState(
    'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5'
  );
  const [inspectedContract, setInspectedContract] = useState<WatchedContract | null>(null);
  const [selectedEndowmentId, setSelectedEndowmentId] = useState('');

  const refresh = useCallback(async (net: NetworkId) => {
    try {
      const [next, nextHealth] = await Promise.all([fetchState(net), fetchHealth().catch(() => null)]);
      setData(next);
      if (nextHealth) setHealth(nextHealth);
    } catch (err) {
      console.error('Failed to fetch radar state:', err);
    }
  }, []);

  useEffect(() => {
    void refresh(network);
    setSelectedEndowmentId('');
  }, [network, refresh]);

  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.addEventListener('connected', () => setSseConnected(true));
    es.addEventListener('tick', () => void refresh(network));
    es.addEventListener('alert', () => void refresh(network));
    es.addEventListener('endowment_updated', () => void refresh(network));
    es.addEventListener('bounty_activity', () => void refresh(network));
    es.onerror = () => setSseConnected(false);

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [network, refresh]);

  async function handleConnectFreighter() {
    const res = await connectFreighter();
    if ('address' in res) {
      setWalletAddress(res.address);
      return;
    }
    alert(res.error);
  }

  const contracts = data?.contracts ?? [];
  const snapshots = data?.snapshots ?? {};
  const endowments = data?.endowments ?? [];
  const alerts = data?.alerts ?? [];

  const atRiskCount = contracts.filter((c) => {
    const s = snapshots[c.id]?.status;
    return s === 'EXPIRING_SOON' || s === 'CRITICAL' || s === 'ARCHIVED';
  }).length;
  const activeEndowments = endowments.filter((e) => e.active);
  const totalTvl = activeEndowments.reduce((sum, e) => sum + e.principalXlm, 0);

  return (
    <div className="min-h-screen bg-[#080b14] text-slate-100">
      <HeaderBar
        network={network}
        onNetworkChange={setNetwork}
        latestLedger={data?.latestLedger ?? 0}
        protocolVersion={data?.protocolVersion ?? 0}
        sseConnected={sseConnected}
        keeperEnabled={Boolean(health?.keeper?.[network]?.enabled)}
        keeperInfo={health?.keeper?.[network]}
        authEnabled={Boolean(health?.authEnabled)}
        walletAddress={walletAddress}
        onWalletChange={setWalletAddress}
        onConnectFreighter={() => void handleConnectFreighter()}
      />

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Scanned Contracts
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-1">{contracts.length}</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              At Risk / Archived
            </div>
            <div className="text-2xl font-bold font-mono text-rose-400 mt-1">{atRiskCount}</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Immortalized
            </div>
            <div className="text-2xl font-bold font-mono text-violet-400 mt-1">
              {activeEndowments.length}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Endowment TVL
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
              {totalTvl.toLocaleString()} XLM
            </div>
          </div>
        </div>

        <RadarTable
          network={network}
          contracts={contracts}
          snapshots={snapshots}
          onInspect={(c) => setInspectedContract(c)}
          onSelectForEndowment={(c) => setSelectedEndowmentId(c.id)}
          onAddContract={async (contractId, label) => {
            await addWatchedContract({ network, contractId, label: label || undefined });
            await refresh(network);
          }}
          onRemoveContract={async (id) => {
            await removeWatchedContract(id);
            await refresh(network);
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <EndowmentPanel
            network={network}
            contracts={contracts}
            snapshots={snapshots}
            endowments={endowments}
            walletAddress={walletAddress}
            selectedContractId={selectedEndowmentId}
            endowmentContractId={health?.endowmentContracts?.[network] ?? null}
            onSelectContractId={setSelectedEndowmentId}
            onCreateEndowment={async (payload) => {
              await createEndowment(payload);
              await refresh(network);
            }}
            onTopUp={async (id, amountXlm) => {
              await topUpEndowment(id, amountXlm);
              await refresh(network);
            }}
            onHarvest={async (id) => {
              await harvestEndowment(id);
              await refresh(network);
            }}
            onWithdraw={async (id) => {
              await withdrawEndowment(id);
              await refresh(network);
            }}
            onRefresh={() => void refresh(network)}
          />

          <AlertsAndDrillPanel
            contracts={contracts}
            alerts={alerts}
            bountyActivities={data?.bountyActivities ?? []}
            onSimulate={async (watchedId, mode) => {
              await simulateExpiry({ watchedId, mode });
              await refresh(network);
            }}
          />
        </div>
      </main>

      <ContractInspector
        contract={
          inspectedContract
            ? contracts.find((c) => c.id === inspectedContract.id) ?? inspectedContract
            : null
        }
        snapshot={inspectedContract ? snapshots[inspectedContract.id] : undefined}
        walletAddress={walletAddress}
        onClose={() => setInspectedContract(null)}
        onRefresh={() => void refresh(network)}
      />
    </div>
  );
}
