export type TenderForm = {
  title: string;
  department: string;
  category: string;
  estimatedBudget: string;
  documentIpfsCid: string;
  commitDurationSeconds: string;
  revealDurationSeconds: string;
};

export type Phase = "commit" | "reveal" | "evaluation" | "awarded";

export type RevealedBid = {
  contractor: string;
  amountLakhs: number;
  verified: boolean;
  txHash: string;
};

export type Milestone = {
  label: string;
  percent: number;
  status: "released" | "verified" | "pending";
  amountLakhs: number;
};

export type Tender = {
  id: string;
  ref: string;
  title: string;
  department: string;
  scope: string;
  phase: Phase;
  budgetLakhs: number;
  commits: number;
  reveals: number;
  countdown: string;
  blockHeight: number;
  commitDeadline: string;
  revealDeadline: string;
  commitDeadlineTimestamp?: number;
  revealDeadlineTimestamp?: number;
  contractAddress: string;
  winner?: string;
  winnerName?: string;
  winningBidLakhs?: number;
  winningVendorAddress?: string;
  revealedBids: RevealedBid[];
  milestones: Milestone[];
};

export function formatCrore(lakhs: number): string {
  if (lakhs < 100) return "\u20b9" + Math.round(lakhs * 100000).toLocaleString("en-IN");
  return `₹${(lakhs / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 7 })} Crores`;
}

export function shortenAddress(address?: string): string {
  if (!address) return "Not available";
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}

export type LedgerEvent = {
  timestamp: string;
  event: string;
  txHash: string;
  status: "Confirmed" | "Pending";
  tenderRef: string;
};

export function truncateHash(hash: string, lead = 6, tail = 4): string {
  if (hash.length <= lead + tail + 3) return hash;
  return `${hash.slice(0, lead)}…${hash.slice(-tail)}`;
}
