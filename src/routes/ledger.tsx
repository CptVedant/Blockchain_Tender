import { createFileRoute } from "@tanstack/react-router";
import { LEDGER_EVENTS } from "@/lib/tenders";

const TITLE = "Public Ledger — Immutable Procurement Audit Trail | OpenTender";
const DESCRIPTION =
  "Every commit, reveal, award and milestone payment recorded as an immutable on-chain event. Citizens can verify that contracts went to the lowest valid bidder.";

export const Route = createFileRoute("/ledger")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: LedgerPage,
});

function LedgerPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 border-b border-hairline pb-8">
        <p className="label-caps mb-3 text-gov-accent">Citizen Audit Access</p>
        <h2 className="mb-3 text-4xl font-bold">Public Ledger</h2>
        <p className="max-w-2xl text-muted-foreground">
          Append-only record of every protocol action. Entries cannot be edited or deleted by any
          department, which makes back-dated evaluation changes structurally impossible.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-panel">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="label-caps bg-surface-strong/60 text-muted-foreground">
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Event</th>
                <th className="px-6 py-4">Tender</th>
                <th className="px-6 py-4">Transaction Hash</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {LEDGER_EVENTS.map((e) => (
                <tr key={e.txHash} className="border-b border-hairline transition-colors hover:bg-surface-strong/50">
                  <td className="px-6 py-5 font-mono text-muted-foreground">{e.timestamp}</td>
                  <td className="px-6 py-5 font-mono font-semibold">{e.event}</td>
                  <td className="px-6 py-5 font-medium">{e.tenderRef}</td>
                  <td className="hash-text px-6 py-5 text-xs text-gov-accent">{e.txHash}</td>
                  <td className="px-6 py-5">
                    <span className="label-caps rounded bg-gov-trust/10 px-2 py-1 text-gov-trust">
                      {e.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
