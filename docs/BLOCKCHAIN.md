# Following a tender through the code

The active contract is [OpenTender.sol](../contracts/OpenTender.sol). The [deployment script](../scripts/contract.mjs) compiles this file with the installed Solidity compiler. The older TenderCommitReveal.sol file is a standalone example.

## Writes

The browser selects a signing account in [wallet.ts](../src/blockchain/wallet.ts). [transactions.ts](../src/blockchain/transactions.ts) submits each write and waits for its receipt. The contract enforces the permissions and deadlines.

| Action | Browser function | Solidity call | Ledger event |
| --- | --- | --- | --- |
| Create | `createTenderOnChain` | `createTender` | `TenderCreated` |
| Seal a bid | `submitSealedBid` | `submitCommitment` | `BidCommitted` |
| Reveal | `revealSealedBid` | `revealBid` | `BidRevealed` |
| Award | `awardTenderOnChain` | `finalizeTender` | `TenderAwarded` |

## Reads and verification

[queries.ts](../src/blockchain/queries.ts) reads the contract and its event logs. The registry and detail page use `getOnChainTenders`. The ledger uses `getChainEvents`. The header uses `getChainStatus`. Tender number `1` appears as `ONCHAIN-1` in the UI and `chain-1` in the URL.

[hashes.ts](../src/blockchain/hashes.ts) handles specification hashes, bid commitments and units. For example, `quoteInRupees("18.25")` produces `1825000n`. The admin budget already uses whole rupees. A reveal needs the original signing account, tender number, amount and exact secret.

## When changing the contract

1. Update [abi.ts](../src/blockchain/abi.ts) when a function signature, returned tuple or event changes. The ABI tells ethers how to encode calls and decode results.
2. Follow the affected action through the table above. A new field in the specification hash also needs matching field order and types in `specificationHash` and Solidity's `abi.encode`.
3. Run `npm run test:chain`. The [test script](../scripts/test-chain.mjs) uses an isolated chain and exercises the actual ABI and hash helpers.
4. Restart `npm run dev:chain` to deploy the changed contract. This creates a fresh address. Follow the [award walkthrough](../README.md#try-a-complete-award) to check the UI.

If the header says **Chain offline**, check that the Hardhat terminal is running and that you opened the URL printed by `dev:chain`. If you restarted Hardhat, deploy again. If a bid fails to reveal, check the selected vendor, time window, units and secret against the original commitment in **Verify Hash**.
