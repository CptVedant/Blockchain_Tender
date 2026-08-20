import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TenderCard } from "@/components/TenderCard";
import { getOnChainTenders } from "@/lib/admin-server";
import { formatCrore, TENDERS, type Phase } from "@/lib/tenders";

const TITLE = "Tender Registry — Live Public Works Contracts | OpenTender";
const DESCRIPTION =
  "Browse every public works tender by phase: sealed commit, public reveal, or awarded to the lowest valid bidder. Budgets, submission counts and deadlines are on-chain.";

export const Route = createFileRoute("/tenders/")({
  loader: async () => {
    const onChainTenders = await getOnChainTenders().catch(() => []);
    return { tenders: [...onChainTenders, ...TENDERS] };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: TenderRegistry,
});

const FILTERS: { key: Phase | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "commit", label: "Commit Phase" },
  { key: "reveal", label: "Reveal Phase" },
  { key: "evaluation", label: "Ready for Award" },
  { key: "awarded", label: "Awarded" },
];

function TenderRegistry() {
  const { tenders } = Route.useLoaderData();
  const router = useRouter();
  const [filter, setFilter] = useState<Phase | "all">("all");

  useEffect(() => {
    const refresh = window.setInterval(() => {
      void router.invalidate();
    }, 5000);
    return () => window.clearInterval(refresh);
  }, [router]);
  const visible = filter === "all" ? tenders : tenders.filter((t) => t.phase === filter);
  const totalValue = tenders.reduce((sum, t) => sum + t.budgetLakhs, 0);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 border-b border-hairline pb-8">
        <p className="label-caps mb-3 text-gov-accent">निविदा तालिका / Tender Registry</p>
        <h2 className="mb-3 text-4xl font-bold">Active Public Works Tenders</h2>
        <p className="max-w-2xl text-muted-foreground">
          Every tender below is governed by an on-chain commit-reveal contract. No authority,
          administrator or validator can read a financial bid before its reveal window opens.
        </p>
      </div>

      <div className="mb-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {[
          { label: "Tenders on chain", value: String(tenders.length) },
          { label: "Aggregate estimate", value: formatCrore(totalValue) },
          {
            label: "Sealed commitments",
            value: String(tenders.reduce((s, t) => s + t.commits, 0)),
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-hairline bg-card p-6">
            <p className="label-caps text-muted-foreground">{stat.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-8 inline-flex flex-wrap gap-2 rounded-lg bg-surface-strong p-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
              filter === f.key
                ? "bg-card shadow-panel"
                : "text-muted-foreground hover:text-gov-deep"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((tender) => (
          <TenderCard key={tender.id} tender={tender} />
        ))}
      </div>
    </div>
  );
}
