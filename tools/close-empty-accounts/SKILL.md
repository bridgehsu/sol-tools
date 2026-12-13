---
name: close-empty-accounts
description: "Close empty SPL token accounts on Solana and reclaim rent SOL."
---

# Close empty accounts

Find empty associated token accounts owned by a wallet, then close them to reclaim rent (SOL).

## When to use

- Wallet has many empty token accounts after trading / airdrops
- User wants to reclaim rent without burning remaining balances

## Inputs (typical)

- Wallet / owner address (usually connected wallet)
- Optional: network (mainnet / devnet)

## Notes

Capability described after [Solana-Tools](https://github.com/cryptoloutre/solana-tools) close-account UI (Apache-2.0). Executable UI/logic can be wired later via solskills.com Runner; this package id is the backend path: `close-empty-accounts`.
