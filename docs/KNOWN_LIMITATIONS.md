# Known limitations

These are intentional.

* Ink only.
* ETH plus one ERC-20 per deployment (native USDC, USDC.e) — no arbitrary tokens.
* Maximum 50 recipients per batch; larger lists are split into multiple **non-atomic** transactions.
* Atomic-only within a batch; no best-effort mode.
* **Paying the same address twice in one batch is not supported** — duplicates are rejected on-chain and must be combined.
* A contract recipient that rejects ETH will fail the whole batch.
* **A blacklisted or paused token will fail the whole batch** (Circle's FiatToken is blacklistable and pausable).
* Fee-on-transfer and rebasing tokens are unsupported (neither configured token is one). Observed with `FeeOnTransferToken`: recipients receive 99% of `amounts[i]`.
* Exact approval may require a separate approval transaction.
* Forced ETH sent via `SELFDESTRUCT` or pre-funding is permanently locked in the contract; there is deliberately no admin sweep.
* No recurring payments, scheduling, private transfers, bridging, swaps, ENS resolution, account abstraction, or gas sponsorship.
* No WalletConnect in V1 — injected wallets only.
* **Safe / smart-contract wallets are not supported in V1**: the injected-wallet flow and the receipt model both assume an EOA sender.
* Simulation reflects current chain state and cannot guarantee future execution.
* L2 confirmation is not L1 finality.


## V2 preview

- Activity looks at the latest 8,000 blocks, not lifetime usage; all RPC errors are reported, not replaced with fake zero activity.
- Automate prepares a local draft and suggests due dates. There is no unattended signer, scheduler service or guarantee of recurring execution. The CLI only prepares due drafts, and refuses to overwrite an existing output.
- Holder rewards can resolve up to 100 explicitly supplied ERC-721 token IDs at one fixed block. No automatic collection-wide indexing, historical enumeration or eligibility checks. Confirm selection and ownership before payouts.
- Discord requires an application public key, a selected guild, registered slash commands and an explicit trusted HTTPS origin. It does not sign funds.
- Stablecoin gas is a future wallet integration; it is not active. x402 discovery is not x402 settlement.
- Never circulate funds between controlled wallets to inflate usage. Testnet and project QA should remain clearly labeled.
