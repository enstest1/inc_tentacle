# ABYSS — Ink Sepolia deployment

Commissioned 2026-12-18. Testnet only; the owner must approve opening the mint.

- Contract: [0xe32E07177e83ee664b919B42955958B05a51E98f](https://explorer-sepolia.inkonchain.com/address/0xe32E07177e83ee664b919B42955958B05a51E98f)
- Chain ID: 763373
- Deployment transaction: [0xdc9008199fc2c76bfa0efd3042d8769663eed819e844380e339853c2a277c576](https://explorer-sepolia.inkonchain.com/tx/0xdc9008199fc2c76bfa0efd3042d8769663eed819e844380e339853c2a277c576)
- Deployment block: 68606136
- Owner and immutable treasury: `0x699AF17AC7142cdF4CdF1C103b46FE02F6d6aA10`
- Collection supply: 1024, mint price: 0 test ETH (network gas applies), lifetime limit: 3 per wallet
- Mint status at deployment: closed; total supply: 0
- Public collection seed: `0xace1ac9900d93e3fc2222ccf1dd5b882067038a0d9ef3c8c9bcb445916ff527c`
- Runtime Keccak-256: `0xff7d503e2850349a19467db5f506bb6510b4caf9b1ae84cac3d21a0b2f81194f`
- Compiler: v0.8.36+commit.8a079791, Cancun EVM, optimizer 200 runs, CBOR metadata omitted.
- Runtime matched reviewed compilation outside immutable references; all immutable constructor values and owner were validated against on-chain getters. Blockscout reports partial source verification, not full verification or an independent audit.
- Temporary deployer was funded by the official Ink Sepolia faucet. The owner wallet received 0.00001 test ETH to approve the opening and test mint: [funding proof](https://explorer-sepolia.inkonchain.com/tx/0xaa466ae5bd1ed136db38240346842fb9c03d2d73e89433743a57fdec113400de). No mainnet transactions or real funds.
- The mint page is configured with the exact public owner, contract and runtime hash. A user must connect the owner wallet on Ink Sepolia, review and sign the opening transaction; the app never opens it automatically.

This is a historical deployment record, not a current live supply or mint-status report. Read the contract for live state.
