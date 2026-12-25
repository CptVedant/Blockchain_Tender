import { REFRESH_MS } from "@/config/demo";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { CommitRevealPanel } from "@/components/CommitRevealPanel";
import { PhaseRail } from "@/components/PhaseRail";
import { StatusChip } from "@/components/StatusChip";
import { getOnChainTenders } from "@/blockchain/queries";
import { getTender } from "@/content/samples";
import { formatCrore, shortenAddress } from "@/lib/tenders";

export const Route = createFileRoute("/tenders/$tenderId")({
  loader: async ({ params }) => {
    const tender =
      getTender(params.tenderId) ??
      (await getOnChainTenders().catch(() => [])).find((item) => item.id === params.tenderId);
    if (!tender) throw notFound();
    return { tender };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Tender not found — OpenTender" }, { name: "robots", content: "noindex" }],
      };
    }
    const title = `${loaderData.tender.title} — ${loaderData.tender.ref} | OpenTender`;
    const description = loaderData.tender.scope.slice(0, 155);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: TenderDetail,
});

function TenderDetail() {
  const { tender } = Route.useLoaderData();
  const router = useRouter();
  const [registeredWinnerName, setRegisteredWinnerName] = useState(tender.winnerName);

  useEffect(() => {
    if (!tender.id.startsWith("chain-")) return;
    const refresh = window.setInterval(() => {
      void router.invalidate();
    }, REFRESH_MS);
    return () => window.clearInterval(refresh);
  }, [router, tender.id]);

  useEffect(() => {
    if (!tender.winner) return;
    import("@/lib/firebase")
      .then(({ firestore }) =>
        import("firebase/firestore").then(({ doc, getDoc }) =>
          getDoc(doc(firestore, "vendorProfiles", tender.winner!)),
        ),
      )
      .then((snapshot) => {
        const profile = snapshot.data() as { displayName?: string } | undefined;
        if (profile?.displayName) setRegisteredWinnerName(profile.displayName);
      })
      .catch(() => undefined);
  }, [tender.winner]);

  const valid = tender.revealedBids
    .filter((b) => b.verified)
    .sort((a, b) => a.amountLakhs - b.amountLakhs);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-hairline bg-card p-8 shadow-panel">
            <div className="mb-6 flex flex-wrap items-center gap-4">
              <StatusChip phase={tender.phase} />
              <span className="label-caps text-muted-foreground">{tender.ref}</span>
              <span className="hash-text text-xs text-muted-foreground">
                {tender.contractAddress}
              </span>
            </div>
            <h2 className="mb-2 text-4xl leading-tight font-bold">{tender.title}</h2>
            <p className="mb-2 text-sm font-medium text-gov-accent">{tender.department}</p>

            <PhaseRail phase={tender.phase} />

            <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
              {tender.scope}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-8 border-y border-hairline py-6 sm:grid-cols-4">
              <Meta label="Estimated Value" value={formatCrore(tender.budgetLakhs)} />
              <Meta label="Commit Deadline" value={tender.commitDeadline} />
              <Meta label="Reveal Deadline" value={tender.revealDeadline} />
              <Meta label="Sealed Commitments" value={`${tender.commits}`} />
            </div>
          </div>

          {tender.phase === "awarded" && tender.winner && (
            <section className="mt-8 rounded-2xl border border-gov-trust/30 bg-gov-trust/10 p-8">
              <p className="label-caps mb-3 text-gov-trust">Award Confirmed On-Chain</p>
              <h3 className="mb-2 text-2xl font-bold">Tender awarded successfully</h3>
              <p className="mb-6 text-sm text-muted-foreground">
                The lowest valid revealed bid was selected by the smart contract.
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Meta
                  label="Winning contractor"
                  value={registeredWinnerName ?? shortenAddress(tender.winner)}
                />
                <Meta label="Contractor wallet" value={shortenAddress(tender.winner)} />
                <Meta label="Winning bid amount" value={formatCrore(tender.winningBidLakhs ?? 0)} />
              </div>
              <p className="mt-6 break-all text-xs text-muted-foreground">
                Full on-chain identity: {tender.winner}
              </p>
            </section>
          )}

          <section className="mt-12">
            <h3 className="label-caps mb-6">Lowest Bid Evaluation</h3>
            {valid.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-sm text-muted-foreground">
                No confirmed reveals for this tender.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-hairline bg-card">
                <table className="w-full text-left">
                  <thead>
                    <tr className="label-caps bg-surface-strong/60 text-muted-foreground">
                      <th className="px-6 py-4">Rank</th>
                      <th className="px-6 py-4">Contractor</th>
                      <th className="px-6 py-4">Revealed Quote</th>
                      <th className="px-6 py-4">Reveal Tx</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {valid.map((bid, i) => (
                      <tr
                        key={bid.txHash}
                        className={`border-b border-hairline ${i === 0 ? "bg-gov-trust/5" : ""}`}
                      >
                        <td className="px-6 py-5 font-mono font-semibold">
                          {i === 0 ? (
                            <span className="rounded bg-gov-trust px-2 py-1 text-xs text-gov-trust-foreground">
                              L1
                            </span>
                          ) : (
                            `L${i + 1}`
                          )}
                        </td>
                        <td className="px-6 py-5 font-medium">{bid.contractor}</td>
                        <td className="px-6 py-5 font-mono">{formatCrore(bid.amountLakhs)}</td>
                        <td className="hash-text px-6 py-5 text-xs text-gov-accent">
                          {bid.txHash}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {tender.revealedBids.some((b) => !b.verified) && (
                  <p className="border-t border-hairline bg-surface-strong/60 px-6 py-4 text-xs text-muted-foreground">
                    {tender.revealedBids.filter((b) => !b.verified).length} submission(s) rejected —
                    revealed values did not match the sealed commitment.
                  </p>
                )}
              </div>
            )}
          </section>

          {tender.milestones.length > 0 && (
            <section className="mt-12">
              <h3 className="label-caps mb-6">Milestone Payments</h3>
              <div className="space-y-3">
                {tender.milestones.map((m) => (
                  <div
                    key={m.label}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-hairline bg-card p-5"
                  >
                    <div>
                      <p className="text-sm font-semibold">{m.label}</p>
                      <p className="label-caps mt-1 text-muted-foreground">
                        {m.percent}% · {formatCrore(m.amountLakhs)}
                      </p>
                    </div>
                    <span
                      className={`label-caps rounded px-3 py-1 ${
                        m.status === "released"
                          ? "bg-gov-trust/10 text-gov-trust"
                          : m.status === "verified"
                            ? "bg-gov-accent/10 text-gov-accent"
                            : "bg-surface-strong text-muted-foreground"
                      }`}
                    >
                      {m.status === "released"
                        ? "Payment Released"
                        : m.status === "verified"
                          ? "Inspector Verified"
                          : "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="sticky top-28 lg:col-span-4">
          <CommitRevealPanel key={tender.id + tender.phase} tender={tender} />
        </aside>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label-caps mb-1 text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
