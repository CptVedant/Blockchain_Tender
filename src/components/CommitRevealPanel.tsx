import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { VENDOR_ACCOUNTS } from "@/config/demo";
import { connectWallet, localDemo } from "@/blockchain/wallet";
import { submitSealedBid, revealSealedBid } from "@/blockchain/transactions";
import { generateSecretSalt, quoteInRupees } from "@/blockchain/hashes";
import type { Tender } from "@/lib/tenders";

export function CommitRevealPanel({ tender }: { tender: Tender }) {
  const isReveal = tender.phase === "reveal";
  const [amount, setAmount] = useState("");
  const [secret, setSecret] = useState("");
  const [technicalDocumentCid, setTechnicalDocumentCid] = useState("");
  const [account, setAccount] = useState(VENDOR_ACCOUNTS[0] ?? 1);
  const [submitted, setSubmitted] = useState(false);
  const { user, isLoading } = useFirebaseAuth();
  const [transactionStatus, setTransactionStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!tender.id.startsWith("chain-"))
    return (
      <p className="rounded-xl bg-card p-6">
        Sample tender. Open an on-chain record to submit a bid.
      </p>
    );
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

    return (
      <Link className="block rounded-xl bg-gov-deep text-gov-deep-foreground p-6" to="/admin">
        Open the admin portal to award the lowest valid bid
      </Link>
    );
  }

  const requiresLogin = !localDemo && Boolean(import.meta.env["VITE_FIREBASE_API_KEY"]);
  if (requiresLogin && isLoading) {
    return (
      <div className="rounded-2xl bg-gov-deep p-8 text-gov-deep-foreground shadow-lift">
        <h3 className="mb-2 text-2xl font-bold">Submit Sealed Bid</h3>
        <p className="text-sm text-gov-deep-foreground/60">
          Checking your account before opening the commitment form…
        </p>
      </div>
    );
  }

  if (requiresLogin && !user) {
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
      const value = quoteInRupees(amount);
      if (value <= 0n) throw new Error("Enter a positive quote in lakhs.");
      const { signer, address } = await connectWallet(account);
      const id = tender.id.slice(6);
      if (isReveal) {
        const tx = await revealSealedBid(signer, id, value.toString(), secret);
        setTransactionStatus("Reveal confirmed: " + tx);
      } else {
        const result = await submitSealedBid(
          signer,
          id,
          value.toString(),
          secret,
          technicalDocumentCid.trim(),
        );
        if (user?.displayName && address) {
          try {
            const [{ firestore }, { doc, setDoc }] = await Promise.all([
              import("@/lib/firebase"),
              import("firebase/firestore"),
            ]);
            await setDoc(
              doc(firestore, "vendorProfiles", address),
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
        setTransactionStatus(
          `Bidder ${address} / Commitment ${result.commitmentHash} / Transaction ${result.transactionHash}`,
        );
      }
      setSubmitted(true);
    } catch (error) {
      setTransactionStatus(
        (error instanceof Error && error.message.split(" (")[0]) ||
          "Blockchain transaction failed.",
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
        {localDemo && (
          <label className="block">
            Local test bidder
            <select
              className="ml-2 rounded bg-card text-foreground p-2"
              value={account}
              onChange={(e) => {
                setAccount(Number(e.target.value));
                setSubmitted(false);
                setTransactionStatus(null);
                setSecret("");
                setAmount("");
              }}
              disabled={isSubmitting}
            >
              {VENDOR_ACCOUNTS.map((n) => (
                <option key={n} value={n}>
                  Vendor {n}
                </option>
              ))}
            </select>
          </label>
        )}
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

        {!isReveal && (
          <button
            type="button"
            disabled={submitted || isSubmitting}
            className="text-sm underline"
            onClick={() => setSecret(generateSecretSalt())}
          >
            Generate random secret
          </button>
        )}
        {!isReveal && secret && (
          <details>
            <summary>Show secret to save for reveal</summary>
            <code className="break-all">{secret}</code>
          </details>
        )}
        <button
          disabled={!ready || isSubmitting || submitted}
          onClick={() => void submitBid()}
          className="w-full rounded-lg bg-gov-accent py-3 text-sm font-semibold text-gov-accent-foreground transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting
            ? "Confirming blockchain transaction…"
            : isReveal
              ? "Reveal Bid to Contract"
              : "Commit Bid to Ledger"}
        </button>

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
