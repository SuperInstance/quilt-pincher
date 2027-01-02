# 🦀 quilt-pincher

> **A reflex engine built entirely from Quilt cells.** Pinch in, match a reflex, execute. <50ms, no LLM, zero marginal cost. Federates across cloud, workstation, and ESP32.

```
 ██████╗ ██╗   ██╗██╗     ████████╗      ██████╗ ██╗███╗   ██╗ ██████╗██╗  ██╗
██╔═══██╗██║   ██║██║     ╚══██╔══╝     ██╔═══██╗██║████╗  ██║██╔════╝██║  ██║
██║   ██║██║   ██║██║        ██║        ██║   ██║██║██╔██╗ ██║██║     ███████║
██║▄▄ ██║██║   ██║██║        ██║        ██║   ██║██║██║╚██╗██║██║     ██╔══██║
╚██████╔╝╚██████╔╝██║        ██║        ╚██████╔╝██║██║ ╚████║╚██████╗██║  ██║
 ╚══▀▀═╝  ╚═════╝ ╚═╝        ╚═╝         ╚═════╝ ╚═╝╚═╝  ╚═══╝ ╚═════╝╚═╝  ╚═╝
                                          ╔══════╗
                                          ║ .nail║
                                          ╚══════╝
  reflex engine · vector store · LLM as compiler · three-tier compute
```

[![license](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)
[![typescript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](./tsconfig.json)
[![node](https://img.shields.io/badge/node-%3E%3D18-green.svg)](./package.json)
[![version](https://img.shields.io/badge/version-0.2.0-orange.svg)](./package.json)
[![platform](https://img.shields.io/badge/platform-cloud%20%7C%20workstation%20%7C%20esp32-blue)](./src/platforms)

---

## ✦ What is `quilt-pincher`?

A from-the-ground-up rewrite of [pincher](https://github.com/SuperInstance/pincher) where every layer of the reflex engine is a **Quilt cell**. The pinch is a `formula` cell, the match is a `program` cell, the vector store is a `vector_store` cell, the veto is a `listener` cell, the LLM compiler is an `ai` cell. The whole engine is a Quilt sheet.

Because the engine is composed of cells, it gets all the Quilt superpowers for free:
- **Federation** — the reflex database on your laptop can mirror the one on the cloud
- **Subscription** — clients subscribe to a specific reflex; they get notified when the database updates
- **Tensors** — reflexes have weight, gravity, distance; high-traffic reflexes are near the agent, cold reflexes are far
- **Audit** — the elves (quilt-elf) can audit which reflexes are stale, broken, or need recompilation
- **Persistence** — the reflex database is a content-addressed artifact in `FederatedArtifactStore`

## ✦ Three tiers, same engine

| Tier | Platform | Latency | LLM? | Storage |
|---|---|---|---|---|
| **Cloud** | Browser, Node, Worker | <50ms | Yes (for compile) | R2 / SQLite / Memory |
| **Workstation** | Node + native deps | <50ms | Yes (optional) | SQLite + sqlite-vec |
| **ESP32** | no_std Rust | <200ms | No (offline) | In-memory (limited) |

The same Quilt sheet runs on all three. The cells that need LLM compilation just no-op when no API key is configured.

## ✦ Architecture (as Quilt cells)

```
┌─────────────────────────────────────────────────────────────┐
│                       quilt-pincher                          │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  pinch (formula cell)                                 │  │
│  │  trigger + context → embedding                        │  │
│  └─────────────────┬──────────────────────────────────────┘  │
│                    ▼                                          │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  match (program cell)                                  │  │
│  │  vector_store.query(embedding) → top-K reflexes      │  │
│  └─────────────────┬──────────────────────────────────────┘  │
│                    ▼                                          │
│  ┌──────────────────┐  ┌────────────────┐  ┌──────────────┐ │
│  │ score ≥ 0.80     │  │ score 0.55-0.80 │  │ score < 0.55 │ │
│  │ and same words:  │  │ or other words:│  │ compile new  │ │
│  │ execute          │  │ offer, no run  │  │ (ai cell)    │ │
│  └──────────────────┘  └────────────────┘  └──────┬───────┘ │
│                                                   │         │
│                    ┌──────────────────────────────▼────┐    │
│                    │  veto (listener cell)               │    │
│                    │  sandbox + network + perms check    │    │
│                    └──────────────────┬────────────────┘    │
│                                       │                      │
│                    ┌──────────────────▼────────────────┐    │
│                    │  reflex store (vector_store cell)│    │
│                    │  + FederatedArtifactStore mirror  │    │
│                    └───────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## ✦ Install

`@superinstance/quilt-pincher` has no runtime dependencies. Once it is on npm, `npm install @superinstance/quilt-pincher` adds it to a project. From a clone:

```bash
git clone https://github.com/SuperInstance/quilt-pincher.git
cd quilt-pincher
npm install
npx tsx examples/devops-bot.ts   # a stand-in compiler, no API key
```

## ✦ Quick start

`PincherSheet` describes the engine as six cells and hands you the engine to
run. Save as `demo.ts` in the clone:

```ts
import { PincherSheet, runPinch } from './src/index.js';

const sheet = PincherSheet({ name: 'my-agent' });

const result = await runPinch(sheet, {
  trigger: 'list running containers',
  context: { host: 'prod-01' },
});
console.log(result.kind);
// → "error": the reflex DB is empty and no compiler is configured.
//   examples/devops-bot.ts passes one, and then you see compiled, confirm, hit
```

### Near matches never run by themselves

An action runs on its own only when the request uses the words its reflex was
taught with. Anything merely similar comes back as `confirm`, with nothing run,
and your code decides:

```ts
const pinch = { trigger: 'disable the night alarm' };   // taught: "enable the night alarm"
const r = await sheet.engine.run(pinch);
if (r.kind === 'confirm') {
  // r.reflex.intent is what it would do; r.score is how close the match was
  if (await askTheUser(r.reflex.intent)) await sheet.engine.confirm(r.reflex, pinch);
  else await sheet.engine.reject(pinch);                // compile a new reflex instead
}
```

Before 0.2.0 the `confirm` tier ran the action without asking, and so did a high
score on different words (`set trim to -5` ran `set trim to 5`).
[test/wrong-action.test.ts](test/wrong-action.test.ts) replays the 72 requests
that exposed it. When you upgrade: a `confirm` result no longer has an `output`,
and a reflex whose `intent` is not its trigger needs the new `trigger` field to
run unasked.

Read [docs/ONBOARDING.md](docs/ONBOARDING.md) before feeding it reflexes you did
not write: actions run through `new Function` with full Node privileges.

## ✦ The .nail bundle

Every pincher engine is serializable as a `.nail` — a portable, content-addressed bundle containing:
- The reflex database (embeddings + actions)
- The veto rules
- The compile history
- The provenance of each reflex

You can ship a `.nail` to an ESP32 and the reflexes are immediately available offline.

## ✦ The Quilt ecosystem

`quilt-pincher` is one of 20 Quilt repos. It uses:

- `@quilt/core` — the cell runtime
- `@quilt/sdk` — `FederatedArtifactStore` for the reflex database
- `@quilt/ai` — the LLM compiler
- `@quilt/rag` — the vector store (memory / Vectorize / Pinecone / pgvector)
- `@quilt/elf` — the elves audit which reflexes are stale

`quilt-pincher` synergizes with the rest of the SuperInstance ecosystem at the protocol level:
- `pincher` (the cocapn fleet) — same architecture, Rust-native
- `claw` — Claw engine for cellular logic, can be a reflex target
- `cudaclaw` — GPU-resident cell agents
- `cellular-automata-agent` — pattern-matching reflexes

## ✦ License

Apache 2.0. See [LICENSE](./LICENSE).

## Documentation

Wave-69 full-knowledge documentation package (task 69-doc-d) — routes by audience:

- **New agent, zero context** → [docs/ONBOARDING.md](docs/ONBOARDING.md) — identity, verify-it-works commands (incl. the spine canary), reading order, gotchas (stubs, eval disclosure), open frontier.
- **End users** (serve zeroclaw reflexes, embed the engine) → [docs/USER-GUIDE.md](docs/USER-GUIDE.md) — first success in 5 minutes, the serve exit-code contract, ledger usage, troubleshooting table, FAQ.
- **Developers extending the code** → [docs/DEVELOPER-GUIDE.md](docs/DEVELOPER-GUIDE.md) — code layout, core concepts as the code names them, how to add embedders/tiers/persistence, testing, editor gotchas (spine re-pinning law).
- **Engineers operating/reviewing** → [docs/ENGINEERING-NOTES.md](docs/ENGINEERING-NOTES.md) — architecture diagram, invariants, failure modes & blast radius (incl. the unsandboxed-eval truth), measured latency, CI/publish operations, design decisions.
- **Executives** → [docs/CTO-BRIEF.md](docs/CTO-BRIEF.md) — value statement, maturity (prototype+, kernel working), risks/mitigations, $0 cost profile, strategic options, integration surface.
- **Index of all deeper knowledge** → [docs/KNOWLEDGE-MAP.md](docs/KNOWLEDGE-MAP.md) — repo map, pre-existing docs, fleet relationships (zeroclaw, fleet-seeds, Quilt family), journal task IDs, receipts of record, search recipes.

Truth note appended with the package: the quick start above imports `@quilt/core`,
which is not a dependency of this repo; the runnable surface today is
`src/` standalone (`PincherSheet`/`PincherEngine`, the `serve` CLI) — see
docs/ONBOARDING.md for the verified commands.
