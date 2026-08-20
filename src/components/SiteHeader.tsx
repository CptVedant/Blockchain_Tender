import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getChainStatus } from "@/lib/admin-server";

const NAV = [
  { to: "/tenders", label: "Current Tenders" },
  { to: "/verify", label: "Verify Hash" },
  { to: "/ledger", label: "Public Ledger" },
  { to: "/login", label: "User Sign In" },
  { to: "/admin", label: "Admin" },
] as const;

export function SiteHeader() {
  const [chainStatus, setChainStatus] = useState<{
    blockNumber: number;
    blockTimestamp: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const status = await getChainStatus();
        if (active) setChainStatus(status);
      } catch {
        if (active) setChainStatus(null);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const updatedTime = chainStatus
    ? new Date(chainStatus.blockTimestamp * 1000).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "connecting";

  return (
    <>
      <div className="label-caps flex flex-wrap items-center justify-between gap-2 bg-gov-deep px-6 py-2 text-gov-deep-foreground/60">
        <div className="flex gap-4">
          <span>Network: Hardhat Local · Chain 31337</span>
          <span className="font-mono">
            Block: {chainStatus?.blockNumber.toLocaleString("en-IN") ?? "connecting"}
          </span>
        </div>
        <div className="flex gap-4">
          <span className="text-gov-trust">● Protocol Active · {updatedTime}</span>
          <span className="hidden sm:inline">भारत सरकार / Government of India</span>
        </div>
      </div>

      <nav className="sticky top-0 z-50 border-b border-hairline bg-card">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded bg-gov-accent text-xl font-bold text-gov-accent-foreground">
              Σ
            </div>
            <div>
              <h1 className="text-lg font-bold leading-none tracking-tight">OPENTENDER</h1>
              <p className="label-caps mt-1 text-muted-foreground">
                Ministry of Digital Infrastructure
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium md:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-muted-foreground transition-colors hover:text-gov-deep"
                activeProps={{ className: "text-gov-accent" }}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="hidden rounded-lg border border-hairline px-4 py-2.5 text-sm font-semibold hover:bg-surface-strong sm:inline-flex"
            >
              User Sign In
            </Link>
            <Link
              to="/admin"
              className="rounded-lg bg-gov-deep px-5 py-2.5 text-sm font-semibold text-gov-deep-foreground transition-all hover:opacity-90"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </nav>
    </>
  );
}
