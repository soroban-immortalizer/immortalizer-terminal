# Contributing to `immortalizer-terminal`

Thank you for contributing to **Soroban Immortalizer**! This repository is open to external contributors, including **Drips Wave** and **Stellar Development Foundation (SDF)** ecosystem builders.

---

## Prerequisites

- **Node.js** `v20+` & **npm**
- Running **`immortalizer-radar`** backend on `http://localhost:4002` (Vite proxies `/api` to `:4002`)

## Local Development Workflow

```bash
npm install
npm run dev     # starts Vite dev server on http://localhost:5174
npm run build   # runs tsc -b && vite build -> dist/
```

## High-Value Contribution Areas

- **Multi-Wallet Support:** Integrate Stellar Wallets Kit (Albedo, xBull, Lobstr) alongside `@stellar/freighter-api`.
- **Historical TTL & Rent Charts:** Visualize TTL burn-down and keeper bump history over time.
- **Component & E2E Tests:** Add Vitest + React Testing Library or Playwright tests for wallet signing, SSE updates, and drill flows.
- **Accessibility & UX:** Keyboard navigation, screen-reader labels, and mobile responsiveness.

## Pull Request Guidelines

1. Use **Conventional Commits** (`feat:`, `fix:`, `test:`, `docs:`, `ci:`, `chore:`).
2. Ensure `npm run build` (`tsc -b && vite build`) passes with zero TypeScript or Vite errors.
3. Include screenshots or short screen recordings for UI changes.
