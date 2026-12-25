# OpenTender

OpenTender is a hackathon prototype for sealed bidding on public works. A contractor commits to a price by submitting a hash. After bidding closes, the contractor reveals the amount and secret. The contract can then check the reveal against the original commitment before the award.

## Contributors

- [@suyashparulekar9890nova-netizen](https://github.com/suyashparulekar9890nova-netizen) — Original procurement platform and frontend integration.
- [@CptVedant](https://github.com/CptVedant) — Multi-tender blockchain integration, interface improvements, tests and documentation.

## Editing OpenTender

Start with the [editing guide](docs/EDITING.md) for common changes, file locations and checks. The [blockchain guide](docs/BLOCKCHAIN.md) maps each user action to its contract call and event.

## Run a local blockchain

Use Node.js 22.13+ and npm. From the project directory, start a disposable Hardhat network in one terminal.

```sh
npm ci
npm run chain
```

In a second terminal, deploy [OpenTender.sol](contracts/OpenTender.sol) and start the web app.

```sh
npm run dev:chain
```

Open the URL printed by Vite. Look for chain 31337 and an advancing block number. The app uses Hardhat account 0 as the administrator and accounts 1 through 3 as test vendors. The node listens on 127.0.0.1:8545. These unlocked accounts are for synthetic bids on an isolated development network. No Firebase credentials, private key files or wallet extension are needed for this demo.

Each run of `dev:chain` deploys a new contract. Restarting the node clears its in-memory chain. For an offline tour, `npm run dev` without configuration shows read-only sample records.

## Try a complete award

1. Open **Admin**. Create a tender with a budget of 2000000 whole rupees and 120 seconds for each window. Fill in the title, department, category and specification CID. The demo accepts placeholder document references such as `demo-spec`. It stores references only.
2. Open **Current Tenders** and select the new on-chain record. Choose Vendor 1, enter 18.25 lakhs and a technical document reference, then generate and save the secret before committing. Repeat as Vendor 2 with a different quote and secret.
3. Open **Public Ledger**. Each BidCommitted event shows the bidder address, commitment and tender reference. Use those values, the amount and the original secret in **Verify Hash** to check the digest locally.
4. When the commit window closes, return to the same tender. Reveal each bid using its original vendor, amount and secret. The table ranks confirmed reveals by price.
5. Once the reveal deadline passes, select **Finalize and Award** in **Admin**. Check the winning address, amount and block on the tender page and the TenderAwarded event in the ledger.

## How it works

- [Browser transactions](src/blockchain/hashes.ts) convert lakhs to whole rupees using five decimal places. The commitment is Keccak-256 over the packed tender ID, bidder address, rupee amount and 32-byte salt. A 32-byte hex secret is used directly. Other strings are hashed as UTF-8. Only the digest and technical document reference are sent at commit time.
- Solidity enforces the deadlines, one commitment per vendor per tender, and authority-only creation and finalization. An invalid reveal reverts and can be retried inside the window. The lowest valid quote wins. Equal quotes favor the first confirmed reveal. A tender with no valid reveals stays unawarded.
- [Server reads](src/blockchain/queries.ts) use contract state and logs at the same block. The public ledger reads contract events when connected. The home page illustrates the workflow with samples.
- The original [single-tender example](contracts/TenderCommitReveal.sol) is separate. The integrated contract covers procurement through award. Milestone payments are illustrative sample data.

## Optional configuration

For an existing local OpenTender deployment, set `VITE_CONTRACT_ADDRESS` and `ADMIN_RPC_URL` in an ignored `.env` file and run `npm run dev`. Use MetaMask on the same local chain (31337) with the deployment account for admin actions and distinct test accounts for bidding. The server only reads data. Keep private keys out of the app.

Firebase sign-in and vendor profiles are optional. See [.env.example](.env.example) for the web configuration. Enable email/password authentication, configure Firestore access for vendorProfiles and set VITE_ADMIN_EMAIL for the admin screen. The smart contract checks the signing account independently. All VITE_ variables are public.

## Checks

| Command                                | Purpose                                                                                                                                      |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:chain`                   | Compile locally and exercise two tenders, three vendors, deadlines, authorization, retry, tie handling and finalization on an isolated chain |
| `npx tsc --noEmit --incremental false` | Check TypeScript                                                                                                                             |
| `npm run lint`                         | Run ESLint                                                                                                                                   |
| `npm run build`                        | Build the TanStack Start client and server                                                                                                   |
