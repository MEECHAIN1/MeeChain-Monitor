import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

async function main() {
  const rpcUrl = process.env.MEECHAINRPCURL || "https://rpc.meechain.run.place:5005";
  console.log("Connecting to RPC:", rpcUrl);

  const provider = new ethers.providers.StaticJsonRpcProvider(
    { url: rpcUrl, timeout: 30000 },
    { chainId: 13390, name: "meechain" }
  );

  try {
    const network = await provider.getNetwork();
    console.log("Network:", network.name, "ChainID:", network.chainId);

    const blockNumber = await provider.getBlockNumber();
    console.log("Latest block:", blockNumber);

    const gasPrice = await provider.getGasPrice();
    console.log("Gas price:", ethers.utils.formatUnits(gasPrice, "gwei"), "gwei");

    if (process.env.PRIVATE_KEY) {
      const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
      const balance = await provider.getBalance(wallet.address);
      console.log("Wallet:", wallet.address);
      console.log("Balance:", ethers.utils.formatEther(balance), "MEE");
    }

    console.log("\nRPC connection OK ✅");
  } catch (err) {
    console.error("RPC connection FAILED ❌", err.message);
    process.exitCode = 1;
  }
}

main().catch(console.error);
