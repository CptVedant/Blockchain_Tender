import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { StatusChip } from "@/components/StatusChip";
import { formatCrore, shortenAddress, type Tender } from "@/lib/tenders";

export function TenderCard({ tender }: { tender: Tender }) {
  const sample = !tender.id.startsWith("chain-");
  const awarded = tender.phase === "awarded";
  const l1 = tender.revealedBids
    .filter((b) => b.verified)
    .sort((a, b) => a.amountLakhs - b.amountLakhs)[0];
  const deadlineTimestamp =
    tender.phase === "commit"
      ? tender.commitDeadlineTimestamp
      : tender.phase === "reveal"
        ? tender.revealDeadlineTimestamp
        : undefined;
  const liveCountdown = useCountdown(deadlineTimestamp);
  const showBid = tender.phase === "reveal" || tender.phase === "evaluation";
  const lowestBid = l1
    ? formatCrore(l1.amountLakhs)
    : tender.reveals
      ? "Unavailable"
      : "No reveals yet";
  let statusLabel = "Revealed bids";
  let statusValue = `${tender.reveals} / ${tender.commits}`;
  if (tender.phase === "evaluation") {
    statusLabel = "Award status";
    statusValue = "Awaiting admin";
  } else if (liveCountdown) {
    statusLabel = tender.phase === "commit" ? "Ends in" : "Reveal ends in";
    statusValue = liveCountdown;
  } else if (tender.phase === "commit") {
    statusLabel = "Commit deadline";
    statusValue = tender.commitDeadline;
  }

  return (
    <div
      className={`group rounded-2xl border border-hairline p-6 transition-all ${
        awarded ? "bg-surface-strong/60" : "bg-card hover:shadow-panel"
      }`}
    >
      <div className="mb-6 flex items-start justify-between">
        <StatusChip phase={tender.phase} />
        <div className="text-right">
          <p className="label-caps text-muted-foreground">{statusLabel}</p>
          <p className="font-mono text-sm font-semibold">{statusValue}</p>
        </div>
      </div>

      <p className="mb-1 text-xs text-muted-foreground">
        {sample ? "Sample" : "On-chain"} / {tender.ref}
      </p>
      <h3 className="mb-2 text-lg font-bold transition-colors group-hover:text-gov-accent">
        {tender.title}
      </h3>
      <p className="mb-6 line-clamp-3 text-sm text-muted-foreground">{tender.scope}</p>

      <div className="space-y-3 border-t border-hairline pt-4">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">
            {awarded ? "Winning Contractor" : showBid ? "Current L1 Bid" : "Estimated Budget"}
          </span>
          <span className={`font-semibold ${tender.phase === "reveal" ? "text-gov-trust" : ""}`}>
            {awarded
              ? (tender.winnerName ?? shortenAddress(tender.winner))
              : showBid
                ? lowestBid
                : formatCrore(tender.budgetLakhs)}
          </span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">
            {awarded
              ? "Final Contract Value"
              : tender.phase === "reveal"
                ? "Reveal Deadline"
                : "Bids Submitted"}
          </span>
          <span className="font-mono font-semibold">
            {awarded
              ? tender.winningBidLakhs == null
                ? "Unavailable"
                : formatCrore(tender.winningBidLakhs)
              : tender.phase === "reveal"
                ? tender.revealDeadline
                : tender.commits}
          </span>
        </div>
      </div>

      <Link
        to="/tenders/$tenderId"
        params={{ tenderId: tender.id }}
        className={`mt-6 block rounded-xl py-3 text-center text-sm font-bold transition-all ${
          tender.phase === "reveal"
            ? "bg-gov-accent text-gov-accent-foreground hover:shadow-accent"
            : awarded
              ? "border border-hairline bg-card text-muted-foreground"
              : "border border-hairline bg-surface-strong text-gov-deep hover:bg-gov-deep hover:text-gov-deep-foreground"
        }`}
      >
        {sample
          ? "View sample tender"
          : tender.phase === "commit"
            ? "Submit Secure Bid"
            : tender.phase === "reveal"
              ? "Reveal Bid Secret"
              : tender.phase === "evaluation"
                ? "Open Award Desk"
                : "View Award Record"}
      </Link>
    </div>
  );
}

function useCountdown(deadlineTimestamp?: number) {
  const [remaining, setRemaining] = useState(() => getRemaining(deadlineTimestamp));

  useEffect(() => {
    if (!deadlineTimestamp) return;
    const update = () => setRemaining(getRemaining(deadlineTimestamp));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deadlineTimestamp]);

  return remaining;
}

function getRemaining(deadlineTimestamp?: number) {
  if (!deadlineTimestamp) return null;
  const seconds = Math.max(0, deadlineTimestamp - Math.floor(Date.now() / 1000));
  const hours = Math.floor(seconds / 3600)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor((seconds % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${remainder}`;
}
