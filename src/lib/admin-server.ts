import { createServerFn } from "@tanstack/react-start";
import type { Tender } from "./tenders";
import { z } from "zod";
import { ethers } from "ethers";

const CONTRACT_ABI = [
  "function createTender(string, string, string, uint256, string, bytes32, uint256, uint256) returns (uint256)",
  "function getTenderCount() view returns (uint256)",
  "function getTender(uint256) view returns (tuple(uint256 id, string title, string department, string category, uint256 estimatedBudget, string documentIpfsCid, bytes32 specHash, address admin, uint256 commitDeadline, uint256 revealDeadline, uint256 createdAt, address winningVendor, uint256 winningBidAmount, uint256 totalBidsCommitted, uint256 totalBidsRevealed))",
  "function getTenderState(uint256) view returns (uint8)",
  "function finalizeTender(uint256)",
  "function submitCommitment(uint256, bytes32, string)",
  "function revealBid(uint256, uint256, bytes32)",
];

const requiredText = z.string().trim().min(1);
const tenderInput = z.object({
  title: requiredText,
  department: requiredText,
  category: requiredText,
  estimatedBudget: requiredText,
  documentIpfsCid: requiredText,
  commitDurationSeconds: requiredText,
  revealDurationSeconds: requiredText,
});
const tenderReference = z.object({ tenderId: requiredText });
const bidInput = tenderReference.extend({ bidAmount: requiredText, secretSalt: z.string().min(1) });

function getVendorContract() {
  const privateKey = process.env["VENDOR_PRIVATE_KEY"];
  const contractAddress = process.env["VITE_CONTRACT_ADDRESS"];
  const rpcUrl = process.env["ADMIN_RPC_URL"] ?? "http://127.0.0.1:8545";
  if (!privateKey || !ethers.isAddress(contractAddress)) {
    throw new Error("VENDOR_PRIVATE_KEY or contract address is not configured.");
  }
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(privateKey, provider);
  return {
    contract: new ethers.Contract(contractAddress, CONTRACT_ABI, signer),
    vendorAddress: signer.address,
  };
}

function normalizeSalt(secretSalt: string) {
  return secretSalt.startsWith("0x") ? secretSalt : ethers.id(secretSalt);
}

function getTenderNumber(tenderId: string) {
  const id = tenderId.replace("chain-", "");
  if (!/^\d+$/.test(id)) throw new Error("Invalid tender ID.");
  return BigInt(id);
}

export const submitBidAsVendor = createServerFn({ method: "POST" })
  .inputValidator(bidInput.extend({ technicalDocumentCid: requiredText }))
  .handler(async ({ data }) => {
    if (!data.bidAmount || !data.secretSalt || !data.technicalDocumentCid) {
      throw new Error("Bid amount, secret key, and technical document CID are required.");
    }
    const { contract, vendorAddress } = getVendorContract();
    const salt = normalizeSalt(data.secretSalt);
    const encoded = ethers.solidityPacked(
      ["uint256", "address", "uint256", "bytes32"],
      [getTenderNumber(data.tenderId), vendorAddress, BigInt(data.bidAmount), salt],
    );
    const commitmentHash = ethers.keccak256(encoded);
    const transaction = await contract.getFunction("submitCommitment")(
      getTenderNumber(data.tenderId),
      commitmentHash,
      data.technicalDocumentCid,
    );
    const receipt = await transaction.wait();
    return { commitmentHash, transactionHash: receipt.hash, vendorAddress };
  });

export const revealBidAsVendor = createServerFn({ method: "POST" })
  .inputValidator(bidInput)
  .handler(async ({ data }) => {
    if (!data.bidAmount || !data.secretSalt) {
      throw new Error("Bid amount and the original secret key are required.");
    }
    const { contract } = getVendorContract();
    const transaction = await contract.getFunction("revealBid")(
      getTenderNumber(data.tenderId),
      BigInt(data.bidAmount),
      normalizeSalt(data.secretSalt),
    );
    const receipt = await transaction.wait();
    return { transactionHash: receipt.hash };
  });

export const createTenderAsAdmin = createServerFn({ method: "POST" })
  .inputValidator(tenderInput)
  .handler(async ({ data }) => {
    const rpcUrl = process.env["ADMIN_RPC_URL"] ?? "http://127.0.0.1:8545";
    const privateKey = process.env["ADMIN_PRIVATE_KEY"];
    const contractAddress = process.env["VITE_CONTRACT_ADDRESS"];

    if (!privateKey) {
      throw new Error("ADMIN_PRIVATE_KEY is not configured on the website server.");
    }
    if (!ethers.isAddress(contractAddress)) {
      throw new Error("VITE_CONTRACT_ADDRESS is not configured on the website server.");
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
    const specHash = ethers.keccak256(
      ethers.toUtf8Bytes(`${data.title}${data.department}${data.estimatedBudget}`),
    );
    const transaction = await contract.getFunction("createTender")(
      data.title,
      data.department,
      data.category,
      BigInt(data.estimatedBudget),
      data.documentIpfsCid,
      specHash,
      BigInt(data.commitDurationSeconds),
      BigInt(data.revealDurationSeconds),
    );
    const receipt = await transaction.wait();

    return {
      specHash,
      transactionHash: receipt.hash,
      adminAddress: signer.address,
    };
  });

export const getOnChainTenders = createServerFn({ method: "GET" }).handler(async () => {
  const rpcUrl = process.env["ADMIN_RPC_URL"] ?? "http://127.0.0.1:8545";
  const contractAddress = process.env["VITE_CONTRACT_ADDRESS"];

  if (!ethers.isAddress(contractAddress)) {
    return [];
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);
  const count = Number(await contract.getFunction("getTenderCount")());
  const tenders: Tender[] = [];
  for (let id = 1; id <= count; id += 1) {
    const [tender, state] = await Promise.all([
      contract.getFunction("getTender")(id),
      contract.getFunction("getTenderState")(id),
    ]);
    const commitDeadline = Number(tender.commitDeadline);
    const revealDeadline = Number(tender.revealDeadline);
    const now = Math.floor(Date.now() / 1000);
    const storedState = Number(state);
    const phase =
      storedState >= 4
        ? "awarded"
        : now < commitDeadline
          ? "commit"
          : now < revealDeadline
            ? "reveal"
            : "evaluation";
    tenders.push({
      id: `chain-${id}`,
      ref: `ONCHAIN-${id}`,
      title: tender.title,
      department: tender.department,
      scope: `${tender.category} procurement tender recorded on the blockchain.`,
      phase,
      budgetLakhs: Number(tender.estimatedBudget) / 100000,
      commits: Number(tender.totalBidsCommitted),
      reveals: Number(tender.totalBidsRevealed),
      countdown: phase === "commit" ? formatDeadline(commitDeadline) : "-",
      blockHeight: 0,
      commitDeadline: formatDate(commitDeadline),
      revealDeadline: formatDate(revealDeadline),
      commitDeadlineTimestamp: commitDeadline,
      revealDeadlineTimestamp: revealDeadline,
      contractAddress,
      ...(tender.winningVendor !== ethers.ZeroAddress && {
        winner: tender.winningVendor,
        winningVendorAddress: tender.winningVendor,
      }),
      ...(tender.winningBidAmount > 0 && {
        winningBidLakhs: Number(tender.winningBidAmount) / 100000,
      }),
      revealedBids: [],
      milestones: [],
    });
  }

  return tenders.reverse();
});

export const finalizeTenderAsAdmin = createServerFn({ method: "POST" })
  .inputValidator(tenderReference)
  .handler(async ({ data }) => {
    const privateKey = process.env["ADMIN_PRIVATE_KEY"];
    const contractAddress = process.env["VITE_CONTRACT_ADDRESS"];
    const rpcUrl = process.env["ADMIN_RPC_URL"] ?? "http://127.0.0.1:8545";
    if (!privateKey || !ethers.isAddress(contractAddress)) {
      throw new Error("Admin blockchain configuration is incomplete.");
    }
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
    const transaction = await contract.getFunction("finalizeTender")(
      BigInt(data.tenderId.replace("chain-", "")),
    );
    const receipt = await transaction.wait();
    return { transactionHash: receipt.hash };
  });

export const getChainStatus = createServerFn({ method: "GET" }).handler(async () => {
  const rpcUrl = process.env["ADMIN_RPC_URL"] ?? "http://127.0.0.1:8545";
  if (!process.env["VITE_CONTRACT_ADDRESS"] && !process.env["ADMIN_RPC_URL"]) return null;
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  try {
    const [network, block] = await Promise.all([
      provider.getNetwork(),
      provider.getBlock("latest"),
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
  return new Date(timestamp * 1000).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function formatDeadline(timestamp: number) {
  const remainingSeconds = Math.max(0, timestamp - Math.floor(Date.now() / 1000));
  const hours = Math.floor(remainingSeconds / 3600)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor((remainingSeconds % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (remainingSeconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}
