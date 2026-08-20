import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-card py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 px-6 md:flex-row">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded bg-surface-strong text-lg font-bold text-muted-foreground">
            Σ
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            © 2026 OpenTender Protocol. An open initiative for public good.
          </p>
        </div>
        <div className="flex gap-6 text-sm font-semibold text-muted-foreground">
          <Link to="/verify" className="transition-colors hover:text-gov-deep">
            Verify Hash
          </Link>
          <Link to="/ledger" className="transition-colors hover:text-gov-deep">
            Audit Trail
          </Link>
          <Link to="/tenders" className="transition-colors hover:text-gov-deep">
            Tender Registry
          </Link>
        </div>
      </div>
    </footer>
  );
}
