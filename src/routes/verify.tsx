import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { computeCommitmentHash } from "@/lib/blockchain";
import { parseUnits } from "ethers";

const TITLE = "Verify Commitment Hash — Independent Bid Check | OpenTender";
const DESCRIPTION = "Compare a Keccak-256 commitment with a hash computed locally.";

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: VerifyPage,
});

function VerifyPage() {
  const [amount, setAmount] = useState("");
  const [secret, setSecret] = useState("");
  const [expected, setExpected] = useState("");
  const [id, setId] = useState("");
  const [vendor, setVendor] = useState("");
  let computed = "";
  if (id && vendor && secret && amount) {
    try {
      computed = computeCommitmentHash(
        id.trim().replace(/^(chain-|ONCHAIN-)/i, ""),
        vendor.trim(),
        parseUnits(amount.trim(), 5),
        secret,
      );
    } catch {
      computed = "";
    }
  }
  const trimmedExpected = expected.trim().toLowerCase().replace(/^0x/, "");
  const match = Boolean(computed && trimmedExpected && computed.slice(2) === trimmedExpected);

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <div className="mb-10 border-b border-hairline pb-8">
        <p className="label-caps mb-3 text-gov-accent">Independent Verification</p>
        <h2 className="mb-3 text-4xl font-bold">Verify a Bid Commitment</h2>
        <p className="max-w-2xl text-muted-foreground">
          Copy the tender reference, bidder address and commitment from a BidCommitted event in the
          ledger. Enter the original quote in lakhs and the exact secret.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Field
          label="Tender number or reference"
          value={id}
          onChange={setId}
          placeholder="ONCHAIN-1"
        />
        <Field label="Bidder address" value={vendor} onChange={setVendor} placeholder="0x..." />
        <Field
          label="Revealed Bid Amount (₹ Lakhs)"
          value={amount}
          onChange={setAmount}
          placeholder="485"
        />
        <Field label="Secret Salt" value={secret} onChange={setSecret} placeholder="xyz123" />
      </div>

      <div className="mt-6">
        <Field
          label="On-Chain Commitment Hash"
          value={expected}
          onChange={setExpected}
          placeholder="0x7e8823b1297594…"
        />
      </div>

      <div className="mt-8 rounded-2xl border border-hairline bg-card p-6 shadow-panel">
        {id && vendor && secret && amount && !computed && (
          <p>Check the tender number, address and amount.</p>
        )}
        <p className="label-caps mb-2">Locally computed Keccak-256</p>
        <p className="hash-text rounded-lg bg-surface-strong p-3 text-xs">{computed || "—"}</p>

        {trimmedExpected && computed && (
          <div
            className={`mt-6 rounded-xl px-4 py-3 text-sm font-semibold ${
              match ? "bg-gov-trust/10 text-gov-trust" : "bg-destructive/10 text-destructive"
            }`}
          >
            {match
              ? "Match — this reveal is consistent with the sealed commitment."
              : "No match — the revealed values do not produce the locked commitment."}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <label className="label-caps mb-2 block text-muted-foreground">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-input bg-card px-4 py-3 font-mono text-sm outline-none transition-colors focus:border-gov-accent"
      />
    </div>
  );
}
