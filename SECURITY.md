# Security Policy

## Scope

This security policy applies to the `immortalizer-terminal` React dashboard and its `@stellar/freighter-api` wallet signing integration.

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Please report vulnerabilities privately by opening a GitHub Security Advisory on this repository or contacting the maintainers with:
- A description of the vulnerability and affected component.
- Steps to reproduce.
- Potential impact (e.g., XSS, misleading transaction signing prompt, network passphrase mismatch).

We aim to acknowledge reports within **48 hours**.

## Wallet & Signing Safety

- The terminal never requests or stores Stellar secret keys (`S...`).
- All transactions are simulated on `immortalizer-radar` and signed explicitly by the user in Freighter with the matching network passphrase.
