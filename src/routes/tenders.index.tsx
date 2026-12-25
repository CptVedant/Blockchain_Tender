import { REFRESH_MS } from "@/config/demo";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TenderCard } from "@/components/TenderCard";
import { getOnChainTenders } from "@/blockchain/queries";
import { TENDERS } from "@/content/samples";
import { formatCrore, type Phase } from "@/lib/tenders";

const TITLE = "Tender Registry — Public Works Contracts | OpenTender";
const DESCRIPTION =
  "Search sample and on-chain tenders by reference, department or title and filter by procurement phase.";

export const Route = createFileRoute("/tenders/")({
  loader: async () => {
    const onChainTenders = await getOnChainTenders().catch(() => null);
    return {
      tenders: [...(onChainTenders ?? []), ...TENDERS],
      unavailable: onChainTenders === null,
    };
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
  const { tenders, unavailable } = Route.useLoaderData();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Phase | "all">("all");

  useEffect(() => {
    const refresh = window.setInterval(() => {
      void router.invalidate();
    }, REFRESH_MS);
    return () => window.clearInterval(refresh);
  }, [router]);
  const search = query.trim().toLowerCase();
  const visible = tenders.filter(
    (tender) =>
      (filter === "all" || tender.phase === filter) &&
      [tender.title, tender.ref, tender.department, tender.scope].some((field) =>
        field.toLowerCase().includes(search),
      ),
  );
  const totalValue = visible.reduce((sum, t) => sum + t.budgetLakhs, 0);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 border-b border-hairline pb-8">
        <p className="label-caps mb-3 text-gov-accent">निविदा तालिका / Tender Registry</p>
        <h2 className="mb-3 text-4xl font-bold">Public Works Tenders</h2>
        <p className="max-w-2xl text-muted-foreground">
          Sample records illustrate each stage of bidding. Totals reflect the records matching your
          filters.
          {unavailable && (
            <span role="status" className="block mt-2 font-semibold">
              Chain data is unavailable. Showing samples while we retry.
            </span>
          )}
        </p>
      </div>

      <div className="mb-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {[
          { label: "Matching tenders", value: String(visible.length) },
          { label: "Aggregate estimate", value: formatCrore(totalValue) },
          {
            label: "Commitments",
            value: String(visible.reduce((s, t) => s + t.commits, 0)),
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-hairline bg-card p-6">
            <p className="label-caps text-muted-foreground">{stat.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <input
        type="search"
        aria-label="Search tenders"
        placeholder="Search by title, reference, department or scope"
        className="mb-4 w-full rounded-xl border border-hairline bg-card px-4 py-3 text-sm focus-visible:outline-gov-accent"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="mb-8 inline-flex flex-wrap gap-2 rounded-lg bg-surface-strong p-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            aria-pressed={filter === f.key}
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
        {visible.length === 0 && (
          <div className="col-span-full rounded-2xl border border-hairline bg-card p-10 text-center">
            <p role="status">No tenders match your search and phase.</p>
            <button
              className="mt-3 font-semibold text-gov-accent underline"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
        {visible.map((tender) => (
          <TenderCard key={tender.id} tender={tender} />
        ))}
      </div>
    </div>
  );
}
