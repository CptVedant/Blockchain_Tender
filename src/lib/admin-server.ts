import { createServerFn } from "@tanstack/react-start";
import { ethers } from "ethers";
import { CONTRACT_ABI } from "./blockchain";
import type { Tender } from "./tenders";

function connection() {
  const address = process.env["VITE_CONTRACT_ADDRESS"];
  if (!address) return null;
  const url = process.env["ADMIN_RPC_URL"] ?? "http://127.0.0.1:8545";
  const provider = new ethers.JsonRpcProvider(url, 31337);
  const contract = new ethers.Contract(ethers.getAddress(address), CONTRACT_ABI, provider);
  return { provider, contract, address };
}

async function history(contract: ethers.Contract, height: number) {
  const logs = await contract.queryFilter("*", 0, height);
  return logs.filter((log): log is ethers.EventLog => log instanceof ethers.EventLog);
}

export const getChainEvents = createServerFn({ method: "GET" }).handler(async () => {
  const chain = connection();
  if (!chain) return null;
  const { provider, contract } = chain;
  try {
    const events = await history(contract, await provider.getBlockNumber());
    return events.reverse().map((log) => ({
      timestamp: "#" + log.blockNumber,
      event: log.eventName,
      tenderRef: "ONCHAIN-" + log.args[0],
      txHash: log.transactionHash,
      status: "Confirmed",
      vendor: log.eventName === "TenderCreated" ? "" : String(log.args[1]),
      commitment: log.eventName === "BidCommitted" ? String(log.args[2]) : "",
    }));
  } finally {
    provider.destroy();
  }
});

export const getOnChainTenders = createServerFn({ method: "GET" }).handler(async () => {
  const chain = connection();
  if (!chain) return [];
  const { provider, contract, address } = chain;
  try {
    const blockTag = await provider.getBlockNumber();
    const [count, logs] = await Promise.all([
      contract.getFunction("getTenderCount")({ blockTag }),
      history(contract, blockTag),
    ]);
    const tenders: Tender[] = [];
    for (let id = 1; id <= Number(count); id++) {
      const [t, state] = await Promise.all([
        contract.getFunction("getTender")(id, { blockTag }),
        contract.getFunction("getTenderState")(id, { blockTag }),
      ]);
      const phase = (["commit", "reveal", "evaluation", "awarded"] as const)[Number(state) - 1];
      if (!phase) throw new Error("Unsupported contract phase.");
      const events = logs.filter((log) => log.args[0] === BigInt(id));
      const commitDeadline = Number(t.commitDeadline);
      const revealDeadline = Number(t.revealDeadline);
      tenders.push({
        id: "chain-" + id,
        ref: "ONCHAIN-" + id,
        title: String(t.title),
        department: String(t.department),
        scope: t.category + " / Specification CID: " + t.documentIpfsCid,
        phase,
        budgetLakhs: Number(t.estimatedBudget) / 100000,
        commits: Number(t.totalBidsCommitted),
        reveals: Number(t.totalBidsRevealed),
        countdown: "-",
        blockHeight: events.at(-1)?.blockNumber ?? blockTag,
        commitDeadline: formatDate(commitDeadline),
        revealDeadline: formatDate(revealDeadline),
        commitDeadlineTimestamp: commitDeadline,
        revealDeadlineTimestamp: revealDeadline,
        contractAddress: address,
        ...(phase === "awarded" && {
          winner: String(t.winningVendor),
          winningVendorAddress: String(t.winningVendor),
          winningBidLakhs: Number(t.winningBidAmount) / 100000,
        }),
        revealedBids: events
          .filter((log) => log.eventName === "BidRevealed")
          .map((log) => ({
            contractor: String(log.args[1]),
            amountLakhs: Number(log.args[2]) / 100000,
            verified: true,
            txHash: log.transactionHash,
          })),
        milestones: [],
      });
    }
    return tenders.reverse();
  } finally {
    provider.destroy();
  }
});

export const getChainStatus = createServerFn({ method: "GET" }).handler(async () => {
  const chain = connection();
  if (!chain) return null;
  const { provider, contract } = chain;
  try {
    const [network, block] = await Promise.all([
      provider.getNetwork(),
      provider.getBlock("latest"),
      contract.getFunction("getTenderCount")(),
    ]);
    if (!block) return null;
    return {
      chainId: network.chainId.toString(),
      blockNumber: block.number,
      blockTimestamp: block.timestamp,
    };
  } finally {
    provider.destroy();
  }
});

function formatDate(timestamp: number) {
  return (
    new Date(timestamp * 1000).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}
