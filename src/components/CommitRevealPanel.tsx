import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { buildPreimage, computeCommitment } from "@/lib/commit-hash";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { finalizeTenderAsAdmin, revealBidAsVendor, submitBidAsVendor } from "@/lib/admin-server";
import type { Tender } from "@/lib/tenders";

export function CommitRevealPanel({ tender }: { tender: Tender }) {
  const isReveal = tender.phase === "reveal";
  const [amount, setAmount] = useState("");
  const [secret, setSecret] = useState("");
  const [technicalDocumentCid, setTechnicalDocumentCid] = useState("");
  const [hash, setHash] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { user, isLoading } = useFirebaseAuth();
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [finalizeStatus, setFinalizeStatus] = useState<string | null>(null);
  const [transactionStatus, setTransactionStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!amount && !secret) {
      setHash("");
      return;
    }
    let active = true;
    computeCommitment(amount, secret).then((h) => {
      if (active) setHash(h);
    });
    return () => {
      active = false;
    };
  }, [amount, secret]);

  if (tender.phase === "awarded") {
    return (
      <div className="rounded-2xl border border-hairline bg-card p-8">
        <h3 className="mb-2 text-xl font-bold">Tender Closed</h3>
        <p className="text-sm text-muted-foreground">
          Awarded on-chain at block #{tender.blockHeight}. The submission and reveal windows are
          permanently sealed.
        </p>
      </div>
    );
  }

  if (tender.phase === "evaluation") {
    if (tender.reveals === 0) {
      return (
        <div className="rounded-2xl border border-hairline bg-card p-8">
          <h3 className="mb-2 text-xl font-bold">No bids to award</h3>
          <p className="text-sm text-muted-foreground">
            This tender has no confirmed revealed bids on-chain. A bid must be committed and
            revealed before the administrator can award the tender.
          </p>
        </div>
      );
    }

    const adminEmail = (
      import.meta.env["VITE_ADMIN_EMAIL"] ?? "admin@opentender.local"
    ).toLowerCase();
    const isAdmin = user?.email?.toLowerCase() === adminEmail;

    async function finalize() {
      setIsFinalizing(true);
      setFinalizeStatus(null);
      try {
        const result = await finalizeTenderAsAdmin({ data: { tenderId: tender.id } });
        setFinalizeStatus(`Tender awarded. Transaction: ${result.transactionHash}`);
      } catch (error) {
        setFinalizeStatus(error instanceof Error ? error.message : "Finalization failed.");
      } finally {
        setIsFinalizing(false);
      }
    }

    return (
      <div className="rounded-2xl bg-gov-deep p-8 text-gov-deep-foreground shadow-lift">
        <h3 className="mb-2 text-2xl font-bold">Ready for Award</h3>
        <p className="mb-6 text-sm text-gov-deep-foreground/60">
          The reveal deadline has passed. The contract will award the highest valid
          technically-qualified bid.
        </p>
        {isAdmin ? (
          <button
            type="button"
            disabled={isFinalizing}
            onClick={finalize}
            className="w-full rounded-lg bg-gov-accent py-3 text-sm font-semibold text-gov-accent-foreground disabled:opacity-50"
          >
            {isFinalizing ? "Finalizing…" : "Finalize and Award Tender"}
          </button>
        ) : (
          <p className="text-sm text-gov-deep-foreground/60">
            An administrator must finalize this tender.
          </p>
        )}
        {finalizeStatus && (
          <p className="mt-4 break-all text-xs text-gov-trust">{finalizeStatus}</p>
        )}
      </div>
    );
  }

  if (!isReveal && isLoading) {
    return (
      <div className="rounded-2xl bg-gov-deep p-8 text-gov-deep-foreground shadow-lift">
        <h3 className="mb-2 text-2xl font-bold">Submit Sealed Bid</h3>
        <p className="text-sm text-gov-deep-foreground/60">
          Checking your account before opening the commitment form…
        </p>
      </div>
    );
  }

  if (!isReveal && !user) {
    return (
      <div className="rounded-2xl bg-gov-deep p-8 text-gov-deep-foreground shadow-lift">
        <h3 className="mb-2 text-2xl font-bold">Sign in to submit</h3>
        <p className="mb-6 text-sm text-gov-deep-foreground/60">
          You must have a user account and be signed in before committing a sealed bid.
        </p>
        <Link
          to="/login"
          className="block w-full rounded-lg bg-gov-accent py-3 text-center text-sm font-semibold text-gov-accent-foreground hover:opacity-90"
        >
          Sign in or create account
        </Link>
      </div>
    );
  }

  const ready =
    amount.trim().length > 0 &&
    secret.trim().length > 0 &&
    (isReveal || technicalDocumentCid.trim().length > 0);

  async function submitBid() {
    setIsSubmitting(true);
    setTransactionStatus(null);
    try {
      if (isReveal) {
        const result = await revealBidAsVendor({
          data: { tenderId: tender.id, bidAmount: amount, secretSalt: secret },
        });
        setTransactionStatus(`Reveal confirmed: ${result.transactionHash}`);
      } else {
        const result = await submitBidAsVendor({
          data: {
            tenderId: tender.id,
            bidAmount: amount,
            secretSalt: secret,
            technicalDocumentCid,
          },
        });
        if (user?.displayName && result.vendorAddress) {
          try {
            const [{ firestore }, { doc, setDoc }] = await Promise.all([
              import("@/lib/firebase"),
              import("firebase/firestore"),
            ]);
            await setDoc(
              doc(firestore, "vendorProfiles", result.vendorAddress),
              {
                displayName: user.displayName,
                email: user.email ?? "",
                updatedAt: new Date().toISOString(),
              },
              { merge: true },
            );
          } catch {
            // The blockchain commit is already confirmed; profile storage is optional.
          }
        }
        setTransactionStatus(`Commit confirmed: ${result.transactionHash}`);
      }
      setSubmitted(true);
    } catch (error) {
      setTransactionStatus(
        error instanceof Error ? error.message : "Blockchain transaction failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl bg-gov-deep p-8 text-gov-deep-foreground shadow-lift">
      <h3 className="mb-2 text-2xl font-bold">
        {isReveal ? "Reveal Sealed Bid" : "Submit Sealed Bid"}
      </h3>
      <p className="mb-6 text-sm text-gov-deep-foreground/60">
        {isReveal
          ? "Provide the original amount and secret. The contract recomputes the digest and rejects any mismatch."
          : "Your bid is hashed in this browser. Only the digest is written on-chain — the price stays unreadable to everyone."}
      </p>

      <div className="space-y-5">
        <PanelField
          label="Financial Quote (₹ Lakhs)"
          value={amount}
          onChange={setAmount}
          placeholder="Enter amount in lakhs"
        />
        <PanelField
          label="Secret Commitment Key"
          value={secret}
          onChange={setSecret}
          placeholder="Random alphanumeric string"
          type="password"
        />
        {!isReveal && (
          <PanelField
            label="Technical Document IPFS CID"
            value={technicalDocumentCid}
            onChange={setTechnicalDocumentCid}
            placeholder="Paste the uploaded document CID"
          />
        )}

        <div className="rounded-lg border border-dashed border-gov-deep-foreground/20 bg-gov-deep-foreground/5 p-4">
          <p className="label-caps mb-2 text-gov-deep-foreground/40">Preimage (local only)</p>
          <p className="hash-text mb-4 text-[11px] text-gov-deep-foreground/70">
            {amount || secret ? buildPreimage(amount, secret).slice(0, 48) : "awaiting input"}
          </p>
          <p className="label-caps mb-2 text-gov-deep-foreground/40">Local preview only</p>
          <p className="hash-text text-[11px] text-gov-trust">{hash || "—"}</p>
        </div>

        <button
          disabled={!ready}
          onClick={() => void submitBid()}
          className="w-full rounded-lg bg-gov-accent py-3 text-sm font-semibold text-gov-accent-foreground transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting
            ? "Confirming blockchain transaction…"
            : isReveal
              ? "Reveal Bid to Contract"
              : "Commit Bid to Ledger"}
        </button>

        {submitted && !transactionStatus && (
          <p className="rounded-lg bg-gov-trust/15 px-4 py-3 text-xs font-semibold text-gov-trust">
            {isReveal
              ? "Reveal accepted — digest matches the sealed commitment."
              : "Commitment queued for the contract. Store your secret safely; without it you cannot reveal."}
          </p>
        )}

        {transactionStatus && (
          <p className="break-all rounded-lg bg-gov-trust/15 px-4 py-3 text-xs font-semibold text-gov-trust">
            {transactionStatus}
          </p>
        )}

        <p className="px-2 text-center text-[10px] leading-relaxed text-gov-deep-foreground/40">
          Once submitted the hash is immutable. You must supply the identical amount and secret
          during the reveal phase to qualify for evaluation.
        </p>
      </div>
    </div>
  );
}

function PanelField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
}) {
  return (
    <div>
      <label className="label-caps mb-2 block text-gov-deep-foreground/50">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gov-deep-foreground/10 bg-gov-deep-foreground/5 px-4 py-3 text-sm text-gov-deep-foreground outline-none transition-colors placeholder:text-gov-deep-foreground/30 focus:border-gov-accent"
      />
    </div>
  );
}
