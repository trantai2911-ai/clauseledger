# ClauseLedger

> **On-Chain Legal Agreement Registry, Deterministic Clause Risk Auditor, and Native `ugnot` Milestone Escrow on Gno.land**

ClauseLedger combines a **reusable pure Gno clause-auditing library** (`gno.land/p/.../clauses`) with a **stateful milestone escrow & arbitration realm** (`gno.land/r/.../clauseledger`) that renders natively in `gnoweb` with on-chain SVG dashboards, Markdown injection sanitization, and deterministic JSON endpoints for AI agents (`gnomcp`) and Tendermint2 RPC clients.

---

## Live Deployment (Gno.land Onyx Testnet — `onyx-1`)

- **Live Realm (`gnoweb`):** https://onyx.testnets.gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger (Deployed at Block `#1662513`, TX `MzQ3+X8XJgr9oVVqOEjP6ujFNjGsCBumH+lnRmRdHAY=`)
- **Reusable Pure Package:** https://onyx.testnets.gno.land/p/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauses (Deployed at Block `#1662501`, TX `40VZRR4lBY45a+3znizuc6ycYWPV4t2LeWLuoSC23xY=`)
- **Clause Risk Rulebook View:** https://onyx.testnets.gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger:analyzer
- **Protocol Stats JSON:** https://onyx.testnets.gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger:stats.json
- **Network:** Onyx Testnet (`chain-id: onyx-1`, RPC: `https://rpc.onyx.testnets.gno.land:443`)

### Live On-Chain Seeded Agreements (Verified on Onyx)

| Agreement | Status | Risk Grade | Escrow | Live Link |
|---|---|---|---|---|
| **CL-0001** — *Gno Realm Security Audit & Regression Suite* | `COMPLETED` (`#1662537` -> `#1662540`) | `LOW` (`0/100`) | `2,000,000 ugnot` released to counterparty | [Inspect CL-0001](https://onyx.testnets.gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger:agreement/CL-0001) |
| **CL-0002** — *DAO Governance RPC Indexer & CLI* | `ACTIVE` (`#1662541` -> `#1662542`) | `LOW` (`12/100`, flags `CL-04`) | `3,500,000 ugnot` locked | [Inspect CL-0002](https://onyx.testnets.gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger:agreement/CL-0002) |
| **CL-0003** — *Legacy Enterprise MSA (High-Risk Redline Demo)* | `DRAFT` (`#1662543`) | `CRITICAL` (`80/100`, 5 flags) | `1,000,000 ugnot` locked | [Inspect CL-0003](https://onyx.testnets.gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger:agreement/CL-0003) |

### Live Screenshots (`onyx.testnets.gno.land`)

![ClauseLedger Live Dashboard](./demo/screenshots/01-dashboard.png)
![CL-0003 Critical Risk Audit](./demo/screenshots/04-cl0003-findings.png)
![CL-0001 Completed Audit Trail](./demo/screenshots/05-cl0001-audit.png)

---

## Why ClauseLedger?

Freelancers, DAOs, open-source contributors, and Web3 teams routinely sign off-chain PDFs or vague chat messages without verifying hidden legal traps or securing milestone payouts. ClauseLedger brings the full agreement lifecycle on-chain in deterministic Gno:

1. **Deterministic On-Chain Clause Risk Auditing (`p/.../clauses`):** Every agreement is automatically scanned on-chain against 10 real-world high-risk legal patterns (`CL-01` through `CL-10`, including *Uncapped Liability*, *Unilateral Termination Without Notice*, *Unconditional IP Assignment Before Payment*, *Auto-Renewal Lock-In*, *Asymmetric Indemnification*, *Non-Compete Overreach*, *Net-90+ Payment Delay*, *Unilateral Scope Change*, *Liquidated Damages / Penalty*, and *Mandatory Arbitration Waiver*).
2. **Cryptographic SHA-256 Clause Fingerprinting:** The normalized clause text is hashed on-chain (`crypto/sha256`). Counterparties must sign against the exact SHA-256 digest (`SignAgreement`), preventing bait-and-switch edits.
3. **Native `ugnot` Milestone Escrow & Neutral Arbitration:** Clients attach `ugnot` via `-send` on creation or via `FundEscrow`, counterparties submit verifiable deliverable URIs (`SubmitDeliverable`), clients approve and release funds (`ReleaseEscrow`), or either party freezes funds (`RaiseDispute`) for an independent third-party arbiter (`ResolveDispute`).
4. **Native `gnoweb` UI + On-Chain SVG Visuals + AI Agent JSON API:** Zero centralized backend required. Every agreement renders an on-chain SVG Risk Gauge (`p/nt/svg/v0`), structured findings table, immutable block-height audit trail, and machine-readable JSON routes (`:json/{id}`, `:stats.json`, `AuditPreviewJSON`) for `gnomcp` and off-chain tools.

---

## Architecture

```
gno.land/
├── p/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauses/
│   ├── clauses.gno          # Pure stateless library: 10-rule analyzer, SHA-256 digest, JSON encoder
│   └── clauses_test.gno     # 5 deterministic unit tests
└── r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger/
    ├── types.gno            # Agreement, Status, AuditEntry, LedgerStats, deterministic JSON
    ├── clauseledger.gno     # Crossing functions, AVL/seqid storage, CEI banker transfers, events
    ├── render.gno           # gnoweb mux router, on-chain SVG charts, markdown/sanitize/v0
    └── clauseledger_test.gno # Lifecycle, dispute/arbiter, cancel, sanitization & security regression tests

scripts/
└── agent-audit.mjs          # Zero-dependency Node CLI querying Onyx RPC (vm/qrender & vm/qeval)
```

### State Machine

```
DRAFT ──(SignAgreement + SHA-256 match)──▶ ACTIVE ──(SubmitDeliverable)──▶ DELIVERED
  │                                          │                                 │
  └─(CancelDraft → refund client)─▶ CANCELLED├─(ReleaseEscrow → pay payee)────┴──▶ COMPLETED
                                             │                                 │
                                             └────(RaiseDispute)───────────────┴──▶ DISPUTED
                                                                                      │
                                                      ┌──(releaseToCounterparty=true)─┴──▶ RESOLVED_RELEASED
                                                      └──(releaseToCounterparty=false)───▶ RESOLVED_REFUNDED
```

---

## Security Invariants (Gno v1.8 Security Semantics)

ClauseLedger is engineered directly against the [Gno Security Semantics](https://github.com/gnolang/gno/blob/master/AGENTS.md#gno-security-semantics) and [Effective Gno](https://docs.gno.land/resources/effective-gno):

- **EOA Payment Guard (`cur.Previous().IsUserCall()`):** Whenever `unsafe.OriginSend()` is accepted (`CreateAgreement` with `-send` and `FundEscrow`), ClauseLedger enforces `cur.Previous().IsUserCall()` (not `IsUser()`), blocking intermediate code realms and `maketx run` ephemeral realms from spoofing coin receipts. Verified by regression test `TestEscrowRejectsIntermediateCodeRealm`.
- **Strict Crossing Identity:** Every mutating entry point derives caller identity exclusively from `cur.Previous().Address()` — never `chain/runtime/unsafe.PreviousRealm()`.
- **Checks-Effects-Interactions (CEI):** All balance accounting (`EscrowUgnot = 0`, `totalLocked`, `Status`) is finalized **before** calling `banker.NewBanker(banker.BankerTypeRealmSend, cur).SendCoins(...)`.
- **Single-Denom Balance Queries:** Uses `banker.GetCoin(addr, "ugnot")` rather than unbounded `GetCoins(addr).AmountOf(...)`.
- **Read-Only State Isolation:** Exported read functions (`GetAgreementJSON`, `StatsJSON`, `ComputeStats`) return serialized strings or value copies — never exposing mutable pointers to internal `avl.Tree` state.
- **Markdown Injection Defense:** All user-supplied text rendered in `gnoweb` is wrapped at-most-once in `gno.land/p/nt/markdown/sanitize/v0` (`TableCell`, `InlineText`, `Blockquote`).

---

## Local Testing & Development

### Prerequisites
- Gno toolchain (`v1.8.1`): `gno`, `gnokey`, `gnodev`
- `GNOROOT` pointing to a `gnolang/gno` `v1.8.1` checkout

### Run Full Unit & Security Test Suite
```bash
gno test -v \
  ./gno.land/p/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauses \
  ./gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger
```

### Run Local Chain with `gnodev`
```bash
gnodev -paths ./gno.land/p/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauses,./gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger
```

---

## Interacting on Onyx Testnet (`gnokey` & RPC CLI)

### 1. Create an Audited Escrowed Agreement
```bash
gnokey maketx call \
  -pkgpath "gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger" \
  -func "CreateAgreement" \
  -args "Gno Smart Contract Audit" \
  -args "<counterparty-g1-addr>" \
  -args "<arbiter-g1-addr>" \
  -args "Deliver security report and regression tests" \
  -args "Contractor delivers report in 14 days. Liability capped at fees paid; IP transfers on escrow release." \
  -send "500000ugnot" \
  -gas-fee 1000000ugnot -gas-wanted 5000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <your-key>
```

### 2. Query Live On-Chain State via Zero-Dep Agent CLI
```bash
node scripts/agent-audit.mjs stats
node scripts/agent-audit.mjs agreement CL-0001
node scripts/agent-audit.mjs preview "Vendor accepts unlimited liability and net 90 payment."
```

---

## License

MIT — see [LICENSE](./LICENSE).
