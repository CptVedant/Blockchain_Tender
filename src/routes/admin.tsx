import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AdminAccess } from "@/components/AdminAccess";
import {
  connectWallet,
  createTenderOnChain,
  awardTenderOnChain,
  localDemo,
} from "@/lib/blockchain";
import { getOnChainTenders } from "@/lib/admin-server";
import type { Tender } from "@/lib/tenders";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Tender Creation — OpenTender" },
      { name: "description", content: "Create an immutable procurement tender on-chain." },
    ],
  }),
  component: AdminTenderPage,
});

type TenderForm = {
  title: string;
  department: string;
  category: string;
  estimatedBudget: string;
  documentIpfsCid: string;
  commitDurationSeconds: string;
  revealDurationSeconds: string;
};

const initialForm: TenderForm = {
  title: "",
  department: "",
  category: "",
  estimatedBudget: "",
  documentIpfsCid: "",
  commitDurationSeconds: "120",
  revealDurationSeconds: "120",
};

function AdminTenderPage() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingAwards, setPendingAwards] = useState<Tender[]>([]);
  const [isLoadingAwards, setIsLoadingAwards] = useState(true);
  const [awardStatus, setAwardStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () =>
      getOnChainTenders()
        .then((tenders) => {
          if (active) {
            setPendingAwards(
              tenders.filter((tender) => tender.phase === "evaluation" && tender.reveals > 0),
            );
          }
        })
        .catch(() => {
          if (active) setPendingAwards([]);
        })
        .finally(() => {
          if (active) setIsLoadingAwards(false);
        });
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => {
      window.clearInterval(timer);
      active = false;
    };
  }, [awardStatus]);

  async function awardTender(tender: Tender) {
    setAwardStatus(null);
    try {
      const hash = await awardTenderOnChain(tender.id);
      setAwardStatus(`${tender.title} awarded. Transaction: ${hash}`);
    } catch (error) {
      setAwardStatus(error instanceof Error ? error.message : "Tender award failed.");
    }
  }

  function updateField(field: keyof TenderForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    setIsSubmitting(true);

    try {
      const { signer } = await connectWallet(0);
      const result = await createTenderOnChain(signer, form);
      setStatus(`Tender confirmed. Transaction: ${result.transactionHash}`);
      setForm(initialForm);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error ? submissionError.message : "Tender creation failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <div className="mb-10 border-b border-hairline pb-8">
        <p className="label-caps mb-3 text-gov-accent">Administrator Portal</p>
        <h2 className="mb-3 text-4xl font-bold">Create a Tender</h2>
        <p className="max-w-2xl text-muted-foreground">
          This form sends the tender metadata and its specification hash to the deployed smart
          contract.{" "}
          {localDemo
            ? "Local test account 0 signs as administrator."
            : "Use the deployment wallet to sign."}
        </p>
      </div>

      <AdminAccess>
        <section className="mb-8 rounded-2xl border border-hairline bg-card p-8 shadow-panel">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label-caps mb-2 text-gov-accent">Post-Reveal Actions</p>
              <h3 className="text-2xl font-bold">Award Pending Tenders</h3>
            </div>
            <p className="text-sm text-muted-foreground">Lowest valid revealed bid wins.</p>
          </div>
          {isLoadingAwards ? (
            <p className="text-sm text-muted-foreground">Checking pending awards…</p>
          ) : pendingAwards.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tenders are waiting for award.</p>
          ) : (
            <div className="space-y-3">
              {pendingAwards.map((tender) => (
                <div
                  key={tender.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-hairline p-4"
                >
                  <div>
                    <p className="font-semibold">{tender.title}</p>
                    <p className="label-caps mt-1 text-muted-foreground">
                      {tender.ref} · {tender.reveals} revealed bids
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void awardTender(tender)}
                    className="rounded-lg bg-gov-accent px-5 py-2.5 text-sm font-semibold text-gov-accent-foreground hover:opacity-90"
                  >
                    Finalize and Award
                  </button>
                </div>
              ))}
            </div>
          )}
          {awardStatus && <p className="mt-4 break-all text-sm text-gov-trust">{awardStatus}</p>}
        </section>

        <form
          onSubmit={handleSubmit}
          className="space-y-8 rounded-2xl border border-hairline bg-card p-8 shadow-panel"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <Field
              label="Tender title"
              value={form.title}
              onChange={(value) => updateField("title", value)}
              required
            />
            <Field
              label="Department"
              value={form.department}
              onChange={(value) => updateField("department", value)}
              required
            />
            <Field
              label="Category"
              value={form.category}
              onChange={(value) => updateField("category", value)}
              required
            />
            <Field
              label="Estimated budget (whole INR)"
              value={form.estimatedBudget}
              onChange={(value) => updateField("estimatedBudget", value)}
              type="number"
              min="1"
              required
            />
            <Field
              label="Commit duration (seconds)"
              value={form.commitDurationSeconds}
              onChange={(value) => updateField("commitDurationSeconds", value)}
              type="number"
              min="1"
              required
            />
            <Field
              label="Reveal duration (seconds)"
              value={form.revealDurationSeconds}
              onChange={(value) => updateField("revealDurationSeconds", value)}
              type="number"
              min="1"
              required
            />
          </div>

          <Field
            label="Specification IPFS CID"
            value={form.documentIpfsCid}
            onChange={(value) => updateField("documentIpfsCid", value)}
            placeholder="Upload the document first, then paste its CID"
            required
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-gov-accent px-6 py-3 text-sm font-semibold text-gov-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-50"
          >
            {isSubmitting ? "Creating tender…" : "Create Tender on Blockchain"}
          </button>

          {status && (
            <p className="break-all rounded-lg bg-gov-trust/10 px-4 py-3 text-sm text-gov-trust">
              {status}
            </p>
          )}
          {error && (
            <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
      </AdminAccess>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  min,
  placeholder,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  min?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="label-caps mb-2 block text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        min={min}
        placeholder={placeholder}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-gov-accent"
      />
    </label>
  );
}
