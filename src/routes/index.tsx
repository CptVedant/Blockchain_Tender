import { createFileRoute, Link } from "@tanstack/react-router";
import protocolVisual from "@/assets/protocol-visual.jpg";
import { TenderCard } from "@/components/TenderCard";
import { LEDGER_EVENTS, TENDERS } from "@/lib/tenders";
import { truncateHash } from "@/lib/commit-hash";

const TITLE = "OpenTender — Transparent Public E-Procurement on Blockchain";
const DESCRIPTION =
  "Explore sealed bidding for public works with sample tenders, commitment checks and award records.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: Index,
});

const STEPS = [
  {
    n: "01",
    title: "Hash Submission",
    body: "The bidder's browser combines the bid amount, a secret and the bidder and tender identifiers. It submits the resulting hash to the contract.",
  },
  {
    n: "02",
    title: "Immutable Locking",
    body: "The smart contract locks the submission window at the deadline. No new bids, withdrawals or back-dated modifications can occur.",
  },
  {
    n: "03",
    title: "Public Reveal",
    body: "Contractors upload their raw bid amount and secret. The protocol verifies it against the commitment locked on-chain earlier.",
  },
  {
    n: "04",
    title: "Award",
    body: "After the reveal window closes, an administrator requests finalization to identify the lowest valid bid.",
  },
];

function Index() {
  return (
    <>
      <section className="overflow-hidden bg-card py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2">
          <div>
            <span className="label-caps mb-6 inline-block rounded-full bg-gov-accent/10 px-3 py-1 text-gov-accent">
              Sealed-Bid Procurement Protocol
            </span>
            <h2 className="mb-6 text-5xl font-bold leading-[1.1]">
              Integrity by Design,
              <br />
              <span className="text-muted-foreground/70">Enforced by Code.</span>
            </h2>
            <p className="mb-8 max-w-xl text-lg text-muted-foreground">
              Follow a public works tender from sealed bids to a public award. Explore how
              contractors commit to a price and reveal it after bidding closes.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/tenders"
                className="rounded-xl bg-gov-accent px-8 py-4 font-bold text-gov-accent-foreground shadow-accent transition-all hover:-translate-y-0.5"
              >
                Submit Sealed Bid
              </Link>
              <Link
                to="/ledger"
                className="rounded-xl border border-hairline bg-card px-8 py-4 font-bold transition-all hover:bg-surface-strong"
              >
                Inspect Public Ledger
              </Link>
            </div>
          </div>

          <div className="relative">
            <img
              src={protocolVisual}
              alt="Isometric illustration of a cryptographic lock connected to a chain of ledger blocks"
              width={1024}
              height={1024}
              className="aspect-square w-full rounded-3xl object-cover"
            />
            <div className="absolute -bottom-6 -left-6 flex items-center gap-4 rounded-2xl border border-hairline bg-card p-6 shadow-lift">
              <div className="flex size-12 items-center justify-center rounded-full bg-gov-trust/10">
                <div className="size-3 animate-pulse rounded-full bg-gov-trust" />
              </div>
              <div>
                <p className="label-caps text-muted-foreground">Sample transaction</p>
                <p className="font-mono text-sm font-medium">
                  {truncateHash(LEDGER_EVENTS[0]?.txHash ?? "")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="mb-2 text-2xl font-bold">Sample Tenders</h3>
            <p className="text-muted-foreground">
              Explore a sealed bid, a public reveal and a completed award.
            </p>
          </div>
          <Link
            to="/tenders"
            className="label-caps text-gov-accent transition-opacity hover:opacity-70"
          >
            Full Registry →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {TENDERS.map((tender) => (
            <TenderCard key={tender.id} tender={tender} />
          ))}
        </div>
      </section>

      <section className="bg-gov-deep py-24 text-gov-deep-foreground">
        <div className="mx-auto max-w-7xl px-6">
          <h3 className="mb-12 max-w-3xl text-3xl font-bold">The Commit-Reveal Standard</h3>
          <div className="grid grid-cols-1 gap-12 md:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.n} className="relative">
                <div className="mb-6 font-mono text-5xl font-bold text-gov-accent/50">{step.n}</div>
                <h4 className="mb-4 text-xl font-bold">{step.title}</h4>
                <p className="text-sm leading-relaxed text-gov-deep-foreground/60">{step.body}</p>
                {i < STEPS.length - 1 && (
                  <div className="absolute top-6 right-0 hidden h-px w-full translate-x-1/2 bg-gov-deep-foreground/10 md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="overflow-hidden rounded-3xl border border-hairline bg-card shadow-panel">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline p-8">
            <div>
              <h3 className="text-xl font-bold">Integrity Explorer</h3>
              <p className="label-caps mt-1 text-muted-foreground">Sample audit trail</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="label-caps bg-surface-strong/60 text-muted-foreground">
                  <th className="px-8 py-4">Timestamp</th>
                  <th className="px-8 py-4">Event Type</th>
                  <th className="px-8 py-4">Transaction Hash</th>
                  <th className="px-8 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono text-sm">
                {LEDGER_EVENTS.slice(0, 3).map((e) => (
                  <tr
                    key={e.txHash}
                    className="border-b border-hairline transition-colors hover:bg-surface-strong/50"
                  >
                    <td className="px-8 py-5 text-muted-foreground">{e.timestamp}</td>
                    <td className="px-8 py-5 font-semibold">{e.event}</td>
                    <td className="px-8 py-5 text-gov-accent">{truncateHash(e.txHash)}</td>
                    <td className="px-8 py-5 text-gov-trust">{e.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-center border-t border-hairline bg-surface-strong/60 p-6">
            <Link to="/ledger" className="label-caps text-gov-accent hover:underline">
              View sample ledger
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
