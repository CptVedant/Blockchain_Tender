import { JsonRpcProvider } from "ethers";
import { createServer } from "vite";
import { deploy } from "./contract.mjs";

const url = "http://127.0.0.1:8545";
const provider = new JsonRpcProvider(url, 31337, { staticNetwork: true });
try {
  if (
    BigInt(await provider.send("eth_chainId", [])) !== 31337n ||
    !(await provider.send("web3_clientVersion", [])).includes("Hardhat")
  ) {
    throw new Error("Start the local Hardhat node with npm run chain first.");
  }
  const contract = await deploy(provider);
  process.env.ADMIN_RPC_URL = url;
  process.env.VITE_CONTRACT_ADDRESS = await contract.getAddress();
  process.env.VITE_LOCAL_DEMO = "true";
  console.log("OpenTender deployed at", process.env.VITE_CONTRACT_ADDRESS);
} finally {
  provider.destroy();
}
const server = await createServer({ server: { host: "127.0.0.1" } });
await server.listen();
server.printUrls();
