import { readFileSync } from "node:fs";
import { ContractFactory } from "ethers";
import solc from "solc";

export async function deploy(provider) {
  const source = readFileSync(new URL("../contracts/OpenTender.sol", import.meta.url), "utf8");
  const output = JSON.parse(
    solc.compile(
      JSON.stringify({
        language: "Solidity",
        sources: { "OpenTender.sol": { content: source } },
        settings: {
          optimizer: { enabled: true, runs: 200 },
          viaIR: true,
          evmVersion: "paris",
          outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
        },
      }),
    ),
  );
  for (const error of output.errors ?? []) {
    if (error.severity === "error") throw new Error(error.formattedMessage);
  }
  const { abi, evm } = output.contracts["OpenTender.sol"].OpenTender;
  const factory = new ContractFactory(abi, evm.bytecode.object, await provider.getSigner(0));
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  return contract;
}
