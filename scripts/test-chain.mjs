import assert from "node:assert/strict";
import hardhat from "hardhat";
import { BrowserProvider, Contract } from "ethers";
import { deploy } from "./contract.mjs";
import { CONTRACT_ABI } from "../src/blockchain/abi.ts";
import { computeCommitmentHash, saltBytes, specificationHash } from "../src/blockchain/hashes.ts";

const provider = new BrowserProvider(hardhat.network.provider);
await provider.send("evm_setIntervalMining", [0]);
const deployed = await deploy(provider);
const admin = new Contract(await deployed.getAddress(), CONTRACT_ABI, await provider.getSigner(0));
const vendors = await Promise.all(
  [1, 2, 3].map(async (index) => {
    const signer = await provider.getSigner(index);
    return {
      address: signer.address,
      contract: admin.connect(signer),
      amount: index === 1 ? 900 : 700,
    };
  }),
);
const [first, second] = vendors;
const form = {
  title: "Road",
  department: "Works",
  category: "Civil",
  estimatedBudget: "1000",
  documentIpfsCid: "test",
  commitDurationSeconds: "90",
  revealDurationSeconds: "90",
};
const args = ["Road", "Works", "Civil", 1000, "test", specificationHash(form), 90, 90];
await assert.rejects(first.contract.createTender.staticCall(...args), /Authority required/);
await assert.rejects(
  admin.createTender.staticCall("Other", ...args.slice(1)),
  /Invalid specification/,
);
for (let i = 0; i < 2; i++) await (await admin.createTender(...args)).wait();
assert.equal(await admin.getTenderCount(), 2n);
const tender = await admin.getTender(1);
assert.equal(tender.specHash, args[5]);
const secret = "sample test secret";
const salt = saltBytes(secret);
for (const vendor of vendors) {
  const hash = computeCommitmentHash(1, vendor.address, vendor.amount, secret);
  await (await vendor.contract.submitCommitment(1, hash, "document")).wait();
  assert.equal((await admin.bids(1, vendor.address)).commitment, hash);
  await assert.rejects(
    vendor.contract.submitCommitment.staticCall(1, hash, "doc"),
    /Already committed/,
  );
}
assert.equal((await admin.getTender(2)).totalBidsCommitted, 0n);
await assert.rejects(first.contract.revealBid.staticCall(1, 900, salt), /Outside reveal/);
async function advance(timestamp) {
  await provider.send("evm_setNextBlockTimestamp", [Number(timestamp)]);
  await provider.send("evm_mine", []);
}
await advance(tender.commitDeadline);
assert.equal(await admin.getTenderState(1), 2n);
await assert.rejects(first.contract.submitCommitment.staticCall(1, salt, "doc"), /closed/);
await assert.rejects(first.contract.revealBid.staticCall(1, 900, saltBytes("wrong")), /mismatch/);
await assert.rejects(admin.finalizeTender.staticCall(1), /Not ready/);
for (const vendor of vendors)
  await (await vendor.contract.revealBid(1, vendor.amount, salt)).wait();
await assert.rejects(first.contract.revealBid.staticCall(1, 900, salt), /repeated/);
await advance(tender.revealDeadline);
await assert.rejects(first.contract.finalizeTender.staticCall(1), /Authority required/);
await (await admin.finalizeTender(1)).wait();
await assert.rejects(admin.finalizeTender.staticCall(1), /Not ready/);
await assert.rejects(admin.finalizeTender.staticCall(2), /No valid/);
const result = await admin.getTender(1);
assert.equal(result.winningVendor, second.address);
assert.equal(result.winningBidAmount, 700n);
assert.equal(result.totalBidsRevealed, 3n);
assert.equal(await admin.getTenderState(1), 4n);
assert.equal((await admin.queryFilter("BidRevealed", 0, "latest")).length, 3);
console.log(
  "Passed: two tenders, three vendors, deadlines, permissions, commitments, reveals, tie and award.",
);
provider.destroy();
