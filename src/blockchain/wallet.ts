import { ethers } from "ethers";
const LOCAL_CHAIN_ID = 31337n;
export const localDemo = Boolean(
  import.meta.env?.DEV && import.meta.env?.["VITE_LOCAL_DEMO"] === "true",
);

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

declare global {
  interface Window {
    ethereum?: ethers.Eip1193Provider & {
      isMetaMask?: boolean;
      providers?: Array<ethers.Eip1193Provider & { isMetaMask?: boolean }>;
    };
  }
}
