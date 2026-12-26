# immortalizer-terminal

State-Archival Radar & Forever Endowments web dashboard for **Soroban Immortalizer**, built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and **`@stellar/freighter-api`**.

---

## Table of Contents

1. [Overview & Architecture](#overview--architecture)
2. [Dashboard Modules](#dashboard-modules)
3. [Wallet & Transaction Signing Flow](#wallet--transaction-signing-flow)
4. [Project Structure](#project-structure)
5. [Local Development & Build](#local-development--build)
6. [License](#license)

---

## Overview & Architecture

```mermaid
flowchart LR
    User["User / Sponsor\n(Browser + Freighter)"] --> UI["Immortalizer Terminal\n(React + Vite :5174)"]
    UI -->|"Freighter API v6\n(requestAccess / signTransaction)"| Wallet["Freighter Extension"]
    UI -->|"/api/* proxy & SSE\n/api/stream"| Radar["immortalizer-radar\n(:4002)"]
    Radar -->|"Signed XDR -> sendTransaction"| RPC["Soroban RPC\n(Mainnet & Testnet)"]
```

The terminal connects to `immortalizer-radar` over REST (`/api/*`, proxied via [`vite.config.ts`](./vite.config.ts)) and a live Server-Sent Events stream (`/api/stream`) for real-time ledger ticks, archival alerts, and endowment updates.

---

## Dashboard Modules

### 1. Header Bar ([`src/components/HeaderBar.tsx`](./src/components/HeaderBar.tsx))
- **Live Telemetry:** Displays SSE connection status (`RADAR LIVE` / `SYNCING`), latest ledger sequence, protocol version, and **`KEEPER <XLM>` / `MANUAL`** badge (with live XLM balance and low-balance warning state from `immortalizer-radar`).
- **Network Switcher:** Toggle between **Testnet** and **Mainnet** at any time.
- **Wallet Control:** Paste any Stellar `G...` address or click **Freighter** to connect via `@stellar/freighter-api`.

### 2. State-Archival Radar Table ([`src/components/RadarTable.tsx`](./src/components/RadarTable.tsx))
- Scans any `C...` Soroban contract on Mainnet or Testnet with an optional label.
- Shows executable type (`WASM`, `SAC`, `UNKNOWN`), registered persistent key count, **Instance TTL** progress bar, **WASM TTL**, **Est. Annual Rent** (live network config or heuristic), and color-coded status pills:
  - `IMMORTAL` · `HEALTHY` · `EXPIRING_SOON` · `CRITICAL` · `ARCHIVED` · `NOT_FOUND` · `ERROR` (with hover/inline `fetchError` details).

### 3. Contract Inspector & Resurrection Modal ([`src/components/ContractInspector.tsx`](./src/components/ContractInspector.tsx))
- **TTL & Footprint Summary:** Live-until ledger, days remaining, total entry bytes, WASM hash, and live/heuristic annual rent.
- **Persistent Storage Key Tracker:** Add or remove base64 `LedgerKey` XDRs (`POST`/`DELETE /api/contracts/:id/storage-keys`) to monitor individual `ContractData` entries alongside the contract instance and WASM code.
- **Simulated XDR Builder + 1-Click Freighter Signing:**
  - Build `ExtendFootprintTtlOp (+32d)` or `RestoreFootprintOp` XDRs.
  - Displays simulation status (`Simulated ✓` vs `Unverified`), exact total & resource fees in XLM, and any simulation warnings.
  - Click **Sign & Submit with Freighter** to sign in Freighter, submit via `/api/tx/submit`, and view the confirmed ledger and **Stellar Expert** transaction link.

### 4. Non-Custodial Forever Endowments ([`src/components/EndowmentPanel.tsx`](./src/components/EndowmentPanel.tsx))
- **Mode Indicator:** Automatically detects whether `ENDOWMENT_CONTRACT_ID_<NETWORK>` is configured on the backend (**On-Chain: `C...`**) or running in **Local Simulation Mode** (a live Testnet instance is deployed at `CBGOIMG7CSLOZS2GGQDUKSHUJH7U6JG3KT4SSGNDTYAOTLHIE4VB5YG7`).
- **Runway Calculator:** Computes `INFINITE ∞` (when projected annual yield $\ge$ estimated annual rent) vs finite runway in years.
- **On-Chain & Simulated Lifecycle:** Attaches endowments (`create_endowment`), harvests yield (`harvest_yield`), executes permissionless **Bump & Claim** (`execute_bump`), and withdraws principal (`withdraw_principal`)—signing real Soroban transactions via Freighter when an endowment contract is configured, and tagging each card `ON-CHAIN` or `SIMULATED`.

### 5. State-Archival Drill Lab & Alert Webhooks ([`src/components/AlertsAndDrillPanel.tsx`](./src/components/AlertsAndDrillPanel.tsx))
- **Archival Drill Lab:** Simulate TTL decay (`1.5 Days`) or forced archival on any watched contract on the active network (automatically resetting the selected target when switching networks).
- **Archival & Resurrection Feed:** Real-time feed of `WARN`, `CRITICAL`, `ARCHIVED`, and `RESURRECTED` events.
- **Keeper & Bounty Feed:** Live feed of autonomous keeper maintenance transactions, modes (`execute_bump`, `extend_and_claim`, `restore_and_claim`), and XLM bounties earned.
- **Alert Webhooks:** Collapsible panel to register, filter by severity (`WARN`, `CRITICAL`, `ARCHIVED`, `RESURRECTED`), and delete HTTP/HTTPS alert webhooks via `/api/webhooks`.

---

## Wallet & Transaction Signing Flow

Implemented in [`src/wallet.ts`](./src/wallet.ts) using `@stellar/freighter-api` (`^6.0.1`):
1. `connectFreighter()` checks `isConnected()`, requests permission via `requestAccess()`, and falls back to `getAddress()` if needed.
2. `signWithFreighter(xdrBase64, network)` passes the exact Stellar network passphrase (`Public Global Stellar Network ; September 2015` for Mainnet, `Test SDF Network ; September 2015` for Testnet) to `signTransaction()` and returns `signedTxXdr` for submission to `/api/tx/submit`.

---

## Project Structure

```text
src/
├── App.tsx                          # Main dashboard state, SSE listener, health polling
├── api.ts                           # Typed REST client for immortalizer-radar
├── wallet.ts                        # @stellar/freighter-api v6 connect & sign helpers
├── types.ts                         # Shared TypeScript interfaces
├── main.tsx                         # React entry point
├── index.css                        # Tailwind CSS v4 styles
└── components/
    ├── HeaderBar.tsx                # Network switch, live ledger, KEEPER badge, Freighter
    ├── RadarTable.tsx               # Watched contracts table & add-contract form
    ├── ContractInspector.tsx        # TTL details, persistent keys, XDR sign & submit
    ├── EndowmentPanel.tsx           # Endowment form, runway preview, on-chain/sim actions
    └── AlertsAndDrillPanel.tsx      # Drill lab, alert feed, webhook management UI
```

---

## Local Development & Build

### Prerequisites
- **Node.js** `v20+` & **npm**
- Running **`immortalizer-radar`** backend on `http://localhost:4002`

### Commands

```bash
npm install
npm run dev     # starts Vite dev server on http://localhost:5174 (proxies /api -> :4002)
npm run build   # runs tsc -b && vite build -> dist/
npm run preview # previews production bundle locally
```

---

## License

Licensed under the [MIT License](./LICENSE).
