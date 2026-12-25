import { ethers } from "ethers";
import type { TenderForm } from "../lib/tenders";

// The bid form and verifier both accept lakhs. Solidity expects whole rupees.
export function quoteInRupees(lakhs: string) {
  return ethers.parseUnits(lakhs.trim(), 5);
}

export function generateSecretSalt() {
  return ethers.hexlify(ethers.randomBytes(32));
}

export function specificationHash(input: TenderForm) {
  return ethers.keccak256(
    ethers.AbiCoder.defaultAbiCoder().encode(
      ["string", "string", "string", "uint256", "string", "uint256", "uint256"],
      [
        input.title,
        input.department,
        input.category,
        input.estimatedBudget,
        input.documentIpfsCid,
        input.commitDurationSeconds,
        input.revealDurationSeconds,
      ],
    ),
  );
}

export function saltBytes(secret: string) {
  if (!secret.trim()) throw new Error("Enter a bid secret.");
  return ethers.isHexString(secret, 32) ? secret : ethers.id(secret);
}

export function computeCommitmentHash(
  tenderId: string | number | bigint,
  bidderAddress: string,
  bidAmount: string | number | bigint,
  secretSalt: string,
) {
  const salt = saltBytes(secretSalt);
  const encoded = ethers.solidityPacked(
    ["uint256", "address", "uint256", "bytes32"],
    [BigInt(tenderId), bidderAddress, BigInt(bidAmount), salt],
  );
  return ethers.keccak256(encoded);
}
