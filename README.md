# OpenTender

OpenTender is a hackathon prototype for sealed bidding on public works. A contractor commits to a price by submitting a hash. After bidding closes, the contractor reveals the amount and secret. The contract can then check the reveal against the original commitment before the award.

## Run the demo

Use Node.js 22.12+ and npm. The sample registry, ledger and hash calculator work without credentials or a blockchain node.

```sh
git clone https://github.com/CptVedant/Blockchain_Tender.git
cd Blockchain_Tender
npm ci
npm run dev
```

Open the local URL printed by Vite.

1. In **Current Tenders**, search for `NHAI` or `NIT-2024-NHAI-772`. Change the phase to see how the totals respond, then clear the filters.
2. Open a sample tender to inspect its deadlines and bid history. Sample dates and ledger entries come from [the fixture data](src/lib/tenders.ts).
3. In **Verify Hash**, enter a sample amount and secret. Copy the computed hash into the comparison field, then change one character in the secret to see the mismatch.
4. Open **Public Ledger** to explore the example event history.

## Optional integrations

Copy only the settings you need from [.env.example](.env.example) into an ignored `.env` file. Restart Vite after changes. Use disposable development accounts and keep private keys server-side. Variables beginning with `VITE_` are public.

| Feature | Configuration |
| --- | --- |
| Sign-in and vendor profiles | Set all six `VITE_FIREBASE_*` values from a Firebase web app. Enable email/password authentication and configure Firestore for the `vendorProfiles` collection. Set `VITE_ADMIN_EMAIL` for the admin UI. |
| Chain reads | Set `ADMIN_RPC_URL` and `VITE_CONTRACT_ADDRESS` for a compatible multi-tender deployment. The default RPC endpoint is `http://127.0.0.1:8545`. |
| Local test transactions | The server uses `ADMIN_PRIVATE_KEY` to create and finalize tenders and `VENDOR_PRIVATE_KEY` to commit and reveal bids. |

The [server adapter](src/lib/admin-server.ts) expects a multi-tender contract with methods such as `getTenderCount`, `createTender` and `submitCommitment`. The included [Solidity example](contracts/TenderCommitReveal.sol) manages one tender per deployment and has a different interface. The matching multi-tender deployment tooling is outside this repository.

## Prototype limits

- The browser calculator uses SHA-256 over the trimmed text `amount:secret`. The vendor server uses Keccak-256 over the tender number, vendor address, amount and salt. The calculator checks sample hashes only.
- The server receives the bid and secret and signs with shared development keys. The write handlers need server-side identity and role checks before public use. Keep this workflow on a private test network with synthetic bids.
- Connected tenders provide counts and award data. Individual revealed prices can be unavailable. The ledger page uses sample events even when a node is connected.

## Development

The app uses React, TypeScript, TanStack Start, Tailwind CSS, Firebase and ethers. Routes live in [src/routes](src/routes), with shared UI in [src/components](src/components).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Build the client and server bundles |
| `npm run preview` | Preview the build locally |
