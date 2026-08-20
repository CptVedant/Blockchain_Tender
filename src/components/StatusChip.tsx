import type { Phase } from "@/lib/tenders";

const MAP: Record<Phase, { label: string; className: string }> = {
  commit: { label: "Commit Phase", className: "bg-gov-warn-soft text-gov-warn" },
  reveal: { label: "Reveal Phase", className: "bg-gov-accent/10 text-gov-accent" },
  evaluation: { label: "Evaluation", className: "bg-gov-accent/10 text-gov-accent" },
  awarded: { label: "Awarded", className: "bg-gov-trust text-gov-trust-foreground" },
};

export function StatusChip({ phase }: { phase: Phase }) {
  const { label, className } = MAP[phase];
  return <div className={`label-caps rounded px-3 py-1 ${className}`}>{label}</div>;
}
