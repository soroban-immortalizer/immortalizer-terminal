# immortalizer-terminal

State-Archival Radar & Forever Endowments dashboard for **Soroban Immortalizer**, built with React 18, TypeScript, Vite, and Tailwind CSS v4.

---

## Features
- **Live Soroban RPC TTL Radar:** Displays `liveUntilLedgerSeq`, days remaining, WASM vs. SAC status, and estimated annual XLM rent for Mainnet & Testnet contracts.
- **1-Click `ExtendFootprintTtlOp` & `RestoreFootprintOp` XDR Generator:** Inspect any contract's footprint and copy ready-to-sign Stellar XDRs.
- **Forever Endowment Console:** Interactive runway calculator (`INFINITE ∞` vs years), principal/APY configuration, and `Harvest & Bump TTL` / `Withdraw` controls.
- **State-Archival Drill Lab:** Simulate TTL decay (`1.5 days`) or full archival to test alert detection and automatic endowment resurrection.

## Commands

```bash
npm install
npm run dev     # starts Vite dev server on http://localhost:5174 (proxies /api -> :4002)
npm run build   # type-checks and builds production bundle to dist/
```

Licensed under the [MIT License](./LICENSE).
