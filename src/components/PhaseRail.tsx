import type { Phase } from "@/lib/tenders";

const STEPS = ["Published", "Commit", "Reveal", "Award"] as const;

const REACHED: Record<Phase, number> = {
  commit: 1,
  reveal: 2,
  evaluation: 2,
  awarded: 3,
};

export function PhaseRail({ phase }: { phase: Phase }) {
  const reached = REACHED[phase];

  return (
    <div className="relative flex items-center py-8">
      <div className="absolute top-1/2 h-0.5 w-full -translate-y-1/2 bg-surface-strong" />
      {STEPS.map((step, i) => {
        const done = i < reached;
        const current = i === reached;
        return (
          <div key={step} className="relative flex flex-1 flex-col items-center">
            <div
              className={`z-10 size-4 rounded-full ring-4 ring-card ${
                done
                  ? "bg-gov-trust"
                  : current
                    ? "animate-pulse bg-gov-accent"
                    : "bg-surface-strong ring-1"
              }`}
            />
            <span
              className={`label-caps mt-3 ${
                done ? "text-gov-trust" : current ? "text-gov-accent" : "text-muted-foreground/60"
              }`}
            >
              {step}
            </span>
          </div>
        );
      })}
    </div>
  );
}
