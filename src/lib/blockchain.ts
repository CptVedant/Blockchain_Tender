import { ethers } from "ethers";

const LOCAL_CHAIN_ID = 31337n;
const CONTRACT_ADDRESS = import.meta.env?.["VITE_CONTRACT_ADDRESS"] ?? "";
export const localDemo = Boolean(
  import.meta.env?.DEV && import.meta.env?.["VITE_LOCAL_DEMO"] === "true",
);

export const CONTRACT_ABI = [
  "function getTenderCount() view returns (uint256)",
  "function getTender(uint256) view returns (tuple(uint256 id, string title, string department, string category, uint256 estimatedBudget, string documentIpfsCid, bytes32 specHash, address admin, uint256 commitDeadline, uint256 revealDeadline, uint256 createdAt, address winningVendor, uint256 winningBidAmount, uint256 totalBidsCommitted, uint256 totalBidsRevealed))",
  "function getTenderState(uint256) view returns (uint8)",
  "function finalizeTender(uint256)",
  "function authority() view returns (address)",
  "function bids(uint256, address) view returns (bytes32 commitment, string documentCid, uint256 amount)",
  "event TenderCreated(uint256 indexed id)",
  "event BidCommitted(uint256 indexed id, address indexed vendor, bytes32 commitment)",
  "event BidRevealed(uint256 indexed id, address indexed vendor, uint256 amount)",
  "event TenderAwarded(uint256 indexed id, address indexed vendor, uint256 amount)",
  "function createTender(string, string, string, uint256, string, bytes32, uint256, uint256) returns (uint256)",
  "function submitCommitment(uint256, bytes32, string)",
  "function revealBid(uint256, uint256, bytes32)",
];

export type WalletConnection = {
  provider: ethers.BrowserProvider | ethers.JsonRpcProvider;
  signer: ethers.JsonRpcSigner;
  address: string;
  chainId: bigint;
};

function getEthereum() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("Install MetaMask to connect a wallet.");
  }

  const providers = window.ethereum.providers;
  if (Array.isArray(providers)) {
    const metaMask = providers.find((provider) => provider.isMetaMask);
    if (metaMask) return metaMask;
  }

  if (!window.ethereum.isMetaMask) {
    throw new Error(
      "MetaMask was not detected. Open this site in a browser with MetaMask enabled.",
    );
  }

  return window.ethereum;
}

export async function connectWallet(account = 1): Promise<WalletConnection> {
  if (localDemo && ["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    if ((await provider.getNetwork()).chainId !== LOCAL_CHAIN_ID)
      throw new Error("Expected local chain 31337.");
    const signer = await provider.getSigner(account);
    return { provider, signer, address: signer.address, chainId: LOCAL_CHAIN_ID };
  }
  const provider = new ethers.BrowserProvider(getEthereum());
  try {
    await provider.send("eth_requestAccounts", []);
  } catch (error) {
    if (error instanceof Error && error.message.includes("eth_requestAccounts")) {
      throw new Error(
        "MetaMask could not open the account request. Unlock MetaMask, select an account, disconnect and reconnect 127.0.0.1:8080, then try again.",
      );
    }
    throw error;
  }
  const network = await provider.getNetwork();

  if (network.chainId !== LOCAL_CHAIN_ID) {
    throw new Error("Switch MetaMask to the Hardhat Local network (chain ID 31337).");
  }

  const signer = await provider.getSigner();
  return {
    provider,
    signer,
    address: await signer.getAddress(),
    chainId: network.chainId,
  };
}

function requireContractAddress() {
  if (!ethers.isAddress(CONTRACT_ADDRESS)) {
    throw new Error("Set VITE_CONTRACT_ADDRESS in the website environment file.");
  }
  return CONTRACT_ADDRESS;
}

export function getProcurementContract(signerOrProvider: ethers.ContractRunner) {
  return new ethers.Contract(requireContractAddress(), CONTRACT_ABI, signerOrProvider);
}

export function generateSecretSalt() {
  return ethers.hexlify(ethers.randomBytes(32));
}

export async function createTenderOnChain(
  signer: ethers.JsonRpcSigner,
  input: {
    title: string;
    department: string;
    category: string;
    estimatedBudget: string;
    documentIpfsCid: string;
    commitDurationSeconds: string;
    revealDurationSeconds: string;
  },
) {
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

export function specificationHash(input: Parameters<typeof createTenderOnChain>[1]) {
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

export async function awardTenderOnChain(id: string) {
  const { signer } = await connectWallet(0);
  const tx = await getProcurementContract(signer).getFunction("finalizeTender")(
    BigInt(id.replace(/^chain-/, "")),
  );
  return (await tx.wait()).hash as string;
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

declare global {
  interface Window {
    ethereum?: ethers.Eip1193Provider & {
      isMetaMask?: boolean;
      providers?: Array<ethers.Eip1193Provider & { isMetaMask?: boolean }>;
    };
  }
}
