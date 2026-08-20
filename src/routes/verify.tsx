import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { buildPreimage, computeCommitment } from "@/lib/commit-hash";

const TITLE = "Verify Commitment Hash — Independent Bid Check | OpenTender";
const DESCRIPTION =
  "Recompute any sealed bid commitment locally and compare it against the hash locked on-chain. Anyone can verify a reveal without trusting the tendering authority.";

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
  const [computed, setComputed] = useState("");

  useEffect(() => {
    if (!amount && !secret) {
      setComputed("");
      return;
    }
    let active = true;
    computeCommitment(amount, secret).then((h) => {
      if (active) setComputed(h);
    });
    return () => {
      active = false;
    };
  }, [amount, secret]);

  const trimmedExpected = expected.trim().toLowerCase().replace(/^0x/, "");
  const match = Boolean(computed && trimmedExpected && computed === trimmedExpected);

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <div className="mb-10 border-b border-hairline pb-8">
        <p className="label-caps mb-3 text-gov-accent">Independent Verification</p>
        <h2 className="mb-3 text-4xl font-bold">Verify a Commitment Hash</h2>
        <p className="max-w-2xl text-muted-foreground">
          Enter a revealed bid amount and its secret to recompute the commitment in your own
          browser. If the digest matches the one locked on-chain, the reveal is honest.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Field label="Revealed Bid Amount (₹ Lakhs)" value={amount} onChange={setAmount} placeholder="485" />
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
        <p className="label-caps mb-2 text-muted-foreground">Preimage</p>
        <p className="hash-text mb-6 rounded-lg bg-surface-strong p-3 text-xs">
          {amount || secret ? buildPreimage(amount, secret) : "—"}
        </p>
        <p className="label-caps mb-2 text-muted-foreground">Locally computed SHA-256</p>
        <p className="hash-text rounded-lg bg-surface-strong p-3 text-xs">{computed || "—"}</p>

        {trimmedExpected && computed && (
          <div
            className={`mt-6 rounded-xl px-4 py-3 text-sm font-semibold ${
              match
                ? "bg-gov-trust/10 text-gov-trust"
                : "bg-destructive/10 text-destructive"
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
