# Editing OpenTender

For text, sample data and styling, run `npm run dev` and open the URL Vite prints. On a fresh checkout, run `npm ci` first. Save a file to see your edits in the browser. Use the [local blockchain setup](../README.md#run-a-local-blockchain) for transactions.

## Where to edit

| Change | File | What to look for |
| --- | --- | --- |
| Homepage headline and explanation | [home.ts](../src/content/home.ts) | `HERO` and `STEPS` |
| Demo tenders and ledger entries | [samples.ts](../src/content/samples.ts) | `TENDERS` and `LEDGER_EVENTS` |
| Time limits and test vendors | [demo.ts](../src/config/demo.ts) | Defaults in seconds, refresh interval in milliseconds and account numbers |
| Colors, fonts and spacing | [styles.css](../src/styles.css) | Shared theme variables and utility classes |
| Navigation and footer | [SiteHeader](../src/components/SiteHeader.tsx) and [SiteFooter](../src/components/SiteFooter.tsx) | Main links, network status and footer links |
| Search and tender cards | [Registry](../src/routes/tenders.index.tsx) and [TenderCard](../src/components/TenderCard.tsx) | Filters, totals and card layout |
| Tender page and bid form | [Detail page](../src/routes/tenders.$tenderId.tsx) and [CommitRevealPanel](../src/components/CommitRevealPanel.tsx) | Rankings, phase-specific controls and submission |
| New tender fields | [Admin](../src/routes/admin.tsx) and [shared types](../src/lib/tenders.ts) | `initialForm`, `TenderForm` and `Tender` |

## Two quick edits

**Shorten a demo.** Set `DEFAULT_COMMIT_SECONDS` and `DEFAULT_REVEAL_SECONDS` to `60` in [demo.ts](../src/config/demo.ts). Reload Admin and create a new tender. Existing tenders keep the deadlines stored on the blockchain. To change just one tender, enter the durations in the form before creating it.

**Add a sample project.** Copy a complete object in `TENDERS`. Give it a unique URL-safe `id` such as `library-repairs` and a unique `ref`. The `chain-` prefix is reserved for connected tenders. Set `budgetLakhs` to `20` for ₹20,00,000. Keep the phase, bid counts and winner consistent. Add matching ledger rows using the same `tenderRef` if needed. Search the registry by reference and open the card to check the detail page.

## Check your work

Run `npm run lint`, `npx tsc --noEmit --incremental false` and `npm run build`. Run `npm run test:chain` after [blockchain changes](BLOCKCHAIN.md).

TanStack builds the route tree from [src/routes](../src/routes). Edit the route files directly and let Vite regenerate `src/routeTree.gen.ts`. Keep local settings in an ignored `.env`. The [example file](../.env.example) lists the available settings.
