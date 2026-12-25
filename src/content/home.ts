export const HERO = {
  label: "Sealed-Bid Procurement Protocol",
  headline: "Integrity by Design,",
  secondLine: "Enforced by Code.",
  description:
    "Follow a public works tender from sealed bids to a public award. Explore how contractors commit to a price and reveal it after bidding closes.",
};

export const STEPS = [
  {
    n: "01",
    title: "Hash Submission",
    body: "The bidder's browser combines the bid amount, a secret and the bidder and tender identifiers. It submits the resulting hash to the contract.",
  },
  {
    n: "02",
    title: "Immutable Locking",
    body: "The smart contract locks the submission window at the deadline. No new bids, withdrawals or back-dated modifications can occur.",
  },
  {
    n: "03",
    title: "Public Reveal",
    body: "Contractors upload their raw bid amount and secret. The protocol verifies it against the commitment locked on-chain earlier.",
  },
  {
    n: "04",
    title: "Award",
    body: "After the reveal window closes, an administrator requests finalization to identify the lowest valid bid.",
  },
];
