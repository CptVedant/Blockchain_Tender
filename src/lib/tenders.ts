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

export const TENDERS: Tender[] = [
  {
    id: "nhai-772",
    ref: "NIT-2024-NHAI-772",
    title: "NH-44 Highway Maintenance Expansion",
    department: "NHAI / North Zone",
    scope:
      "Routine maintenance and structural reinforcement for a 45 km stretch from Sector 4 to Bypass Road, including shoulder widening and crash barrier replacement.",
    phase: "commit",
    budgetLakhs: 1240,
    commits: 14,
    reveals: 0,
    countdown: "14:22:05",
    blockHeight: 19432012,
    commitDeadline: "24 Oct 2024, 17:00 IST",
    revealDeadline: "26 Oct 2024, 10:00 IST",
    contractAddress: "0x9f3ac41b8e0d5a7c2f11de4490bb7c3a51e02f8d",
    revealedBids: [],
    milestones: [
      { label: "Mobilisation & survey", percent: 10, status: "pending", amountLakhs: 124 },
      { label: "Sub-base completion", percent: 35, status: "pending", amountLakhs: 434 },
      { label: "Bituminous layers", percent: 35, status: "pending", amountLakhs: 434 },
      { label: "Final inspection", percent: 20, status: "pending", amountLakhs: 248 },
    ],
  },
  {
    id: "mcd-smartgrid",
    ref: "NIT-2024-MCD-118",
    title: "Municipal Smart Grid Integration",
    department: "Municipal Corporation / South District",
    scope:
      "Installation of AI-enabled smart meters and a central monitoring station for 42,000 households across the South District.",
    phase: "reveal",
    budgetLakhs: 520,
    commits: 12,
    reveals: 8,
    countdown: "02:45:10",
    blockHeight: 19432009,
    commitDeadline: "12 Oct 2024, 17:00 IST",
    revealDeadline: "14 Oct 2024, 17:00 IST",
    contractAddress: "0x41c9b7d0aa62e5183fbb0c7714de9a02cc31f770",
    revealedBids: [
      {
        contractor: "Meridian Utilities Pvt Ltd",
        amountLakhs: 485,
        verified: true,
        txHash: "0x72c4a1f9bb02d5e77c3149ab00f91a",
      },
      {
        contractor: "Sundar Electricals Ltd",
        amountLakhs: 498,
        verified: true,
        txHash: "0x88e17bb02cd419aa5510ee12c31c22",
      },
      {
        contractor: "Trilok Power Systems",
        amountLakhs: 512,
        verified: true,
        txHash: "0xa41d9002bb17ce5541aa30f7c199bb",
      },
      {
        contractor: "Nova Grid Contractors",
        amountLakhs: 470,
        verified: false,
        txHash: "0xd0117caa39be0025f1c8e4409b2201",
      },
    ],
    milestones: [
      { label: "Meter procurement", percent: 40, status: "pending", amountLakhs: 194 },
      { label: "Field installation", percent: 40, status: "pending", amountLakhs: 194 },
      { label: "Monitoring station handover", percent: 20, status: "pending", amountLakhs: 97 },
    ],
  },
  {
    id: "pwd-bridge-oakhaven",
    ref: "NIT-2024-PWD-039",
    title: "Bridge Reconstruction: Oakhaven Crossing",
    department: "State PWD / Bridges Circle",
    scope:
      "Replacement of the existing timber bridge with a pre-cast concrete span, solar illumination and approach road realignment.",
    phase: "awarded",
    budgetLakhs: 940,
    commits: 9,
    reveals: 9,
    countdown: "—",
    blockHeight: 19432001,
    commitDeadline: "02 Sep 2024, 17:00 IST",
    revealDeadline: "04 Sep 2024, 17:00 IST",
    contractAddress: "0x77bb31c04ade9012f5a7cc4410be2093d81f0a55",
    winner: "Apex Infra Ltd.",
    winningBidLakhs: 892,
    revealedBids: [
      {
        contractor: "Apex Infra Ltd.",
        amountLakhs: 892,
        verified: true,
        txHash: "0xbc39d4421aa88b21c430e3223055ff",
      },
      {
        contractor: "Girdhar Constructions",
        amountLakhs: 915,
        verified: true,
        txHash: "0x51ab0c9927de4410bb32aa77c00e19",
      },
      {
        contractor: "Rampur Civil Works",
        amountLakhs: 963,
        verified: true,
        txHash: "0x2f7bb0491cae5530de1102aa9c4471",
      },
    ],
    milestones: [
      { label: "Piling & foundation", percent: 30, status: "released", amountLakhs: 267 },
      { label: "Span erection", percent: 40, status: "verified", amountLakhs: 357 },
      { label: "Illumination & handover", percent: 30, status: "pending", amountLakhs: 268 },
    ],
  },
];

export function getTender(id: string): Tender | undefined {
  return TENDERS.find((t) => t.id === id);
}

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

export const LEDGER_EVENTS: LedgerEvent[] = [
  {
    timestamp: "2024-10-24 14:02:11",
    event: "Bid_Commit_Recorded",
    txHash: "0x72c4a1f9bb02d5e77c3149ab00f91a",
    status: "Confirmed",
    tenderRef: "NIT-2024-NHAI-772",
  },
  {
    timestamp: "2024-10-24 13:58:45",
    event: "Tender_Phase_Shift",
    txHash: "0x88e17bb02cd419aa5510ee12c31c22",
    status: "Confirmed",
    tenderRef: "NIT-2024-MCD-118",
  },
  {
    timestamp: "2024-10-24 13:42:01",
    event: "Contract_Awarded_L1",
    txHash: "0xa41d9002bb17ce5541aa30f7c199bb",
    status: "Confirmed",
    tenderRef: "NIT-2024-PWD-039",
  },
  {
    timestamp: "2024-10-24 12:20:33",
    event: "Bid_Reveal_Verified",
    txHash: "0xd0117caa39be0025f1c8e4409b2201",
    status: "Confirmed",
    tenderRef: "NIT-2024-MCD-118",
  },
  {
    timestamp: "2024-10-24 11:05:44",
    event: "Milestone_Payment_Released",
    txHash: "0xbc39d4421aa88b21c430e3223055ff",
    status: "Confirmed",
    tenderRef: "NIT-2024-PWD-039",
  },
  {
    timestamp: "2024-10-24 10:47:02",
    event: "Tender_Published",
    txHash: "0x51ab0c9927de4410bb32aa77c00e19",
    status: "Confirmed",
    tenderRef: "NIT-2024-NHAI-772",
  },
];
