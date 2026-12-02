<div align="center">

<img src="apps/web/public/favicon.png" alt="Vexis" width="120" height="120" />

# Vexis

Portfolio tracker and pool analytics for Meteora DLMM on Solana.

[![Bun](https://img.shields.io/badge/Bun-000000?logo=bun&logoColor=white)](https://bun.sh)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![React 19](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)](https://react.dev)
[![TanStack Start](https://img.shields.io/badge/TanStack_Start-FF4154?logo=reactquery&logoColor=white)](https://tanstack.com/start)
[![Vite 8](https://img.shields.io/badge/Vite_8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?logo=shadcnui&logoColor=white)](https://ui.shadcn.com)
[![Solana](https://img.shields.io/badge/Solana-9945FF?logo=solana&logoColor=white)](https://solana.com)
[![Meteora DLMM](https://img.shields.io/badge/Meteora-DLMM-BAF448)](https://www.meteora.ag)
[![Biome](https://img.shields.io/badge/Biome-60A5FA?logo=biome&logoColor=white)](https://biomejs.dev)

[Live app](https://stunobagent.my.id) · [Run locally](#running-it-locally) · [Deploy](#deploy)

</div>

Vexis helps liquidity providers on Meteora DLMM see how they're doing. Enter a wallet address to see every position it has opened, active or closed, along with its profit and loss.

## Features

- **Wallet history.** Open and closed positions, total P&L, win rate, a profit chart you can group by day, week or month, and a calendar showing how each day went.
- **Pool analytics.** Price, volume, TVL and fees for any pool, the liquidity in each bin, and the traders moving the most money through it.
- **Pool screener.** One list of the DLMM pools that matter, ranked by fees, volume or TVL, with warnings for risky ones.
- **Alerts.** Telegram pings when a pool's volume jumps, and browser notifications when a position you follow opens, closes or drifts out of range.
- **Automation.** A bot that re-centers your position when the price moves out of its range, and a team of AI agents that propose positions for you to approve.

When a number can't be known, Vexis shows a dash rather than a guess.

## Running it locally

Requirements: [Bun](https://bun.sh) and a Postgres database, such as Supabase.

```bash
git clone https://github.com/mgalihpp/vexis.git
cd vexis
bun install
cp .env.example .env
bun run db:migrate
bun run db:invite --email you@example.com
bun run dev:web
```

Go to http://localhost:3000 and create an account with the invite link. A wallet with a long history needs a few minutes on its first load; after that it comes from cache.

## Repo layout

| Folder            | Contents                                    |
| ----------------- | ------------------------------------------- |
| `apps/web`        | The web app                                 |
| `apps/agents`     | Worker that sends alerts and rebalances     |
| `apps/office`     | Worker that runs the AI agents              |
| `packages/db`     | Database schema and queries                 |
| `packages/shared` | Code used by more than one app              |

Before contributing, read `AGENTS.md`.

## Deploy

```bash
bun run build
bun apps/web/.output/server/index.mjs
```
