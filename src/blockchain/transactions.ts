import { ethers } from "ethers";
import type { TenderForm } from "@/lib/tenders";
import { CONTRACT_ABI } from "./abi";
import { computeCommitmentHash, saltBytes, specificationHash } from "./hashes";
import { connectWallet } from "./wallet";

const CONTRACT_ADDRESS = import.meta.env?.["VITE_CONTRACT_ADDRESS"] ?? "";
function requireContractAddress() {
  if (!ethers.isAddress(CONTRACT_ADDRESS)) {
    throw new Error("Set VITE_CONTRACT_ADDRESS in the website environment file.");
  }
  return CONTRACT_ADDRESS;
}

export function getProcurementContract(signerOrProvider: ethers.ContractRunner) {
  return new ethers.Contract(requireContractAddress(), CONTRACT_ABI, signerOrProvider);
}

export async function createTenderOnChain(signer: ethers.JsonRpcSigner, input: TenderForm) {
  const contract = getProcurementContract(signer);
  const specHash = specificationHash(input);
  const transaction = await contract.getFunction("createTender")(
    input.title,
    input.department,
    input.category,
    BigInt(input.estimatedBudget),
    input.documentIpfsCid,
    specHash,
    BigInt(input.commitDurationSeconds),
    BigInt(input.revealDurationSeconds),
  );
  const receipt = await transaction.wait();
  return { specHash, transactionHash: receipt.hash };
}

export async function awardTenderOnChain(id: string) {
  const { signer } = await connectWallet(0);
  const tx = await getProcurementContract(signer).getFunction("finalizeTender")(
    BigInt(id.replace(/^chain-/, "")),
  );
  return (await tx.wait()).hash as string;
}

export async function submitSealedBid(
  signer: ethers.JsonRpcSigner,
  tenderId: string,
  bidAmount: string,
  secretSalt: string,
  technicalDocumentCid: string,
) {
  const bidderAddress = await signer.getAddress();
  const commitmentHash = computeCommitmentHash(tenderId, bidderAddress, bidAmount, secretSalt);
  const contract = getProcurementContract(signer);
  const transaction = await contract.getFunction("submitCommitment")(
    BigInt(tenderId),
    commitmentHash,
    technicalDocumentCid,
  );
  await transaction.wait();
  return { commitmentHash, transactionHash: transaction.hash };
}

export async function revealSealedBid(
  signer: ethers.JsonRpcSigner,
  tenderId: string,
  bidAmount: string,
  secretSalt: string,
) {
  const salt = saltBytes(secretSalt);
  const contract = getProcurementContract(signer);
  const transaction = await contract.getFunction("revealBid")(
    BigInt(tenderId),
    BigInt(bidAmount),
    salt,
  );
  await transaction.wait();
  return transaction.hash;
}
