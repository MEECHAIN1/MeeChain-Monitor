import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

async function main() {
  const rpcUrl = process.env.MEECHAINRPCURL || "https://rpc.meechain.run.place:5005";
  const provider = new ethers.providers.StaticJsonRpcProvider(
    { url: rpcUrl, timeout: 30000 },
    { chainId: 13390, name: "meechain" }
  );

  const contractAddress = process.env.TOKEN_ADDRESS;
  if (!contractAddress) throw new Error("Missing TOKEN_ADDRESS in .env");

  const wallet = process.env.PRIVATE_KEY
    ? new ethers.Wallet(process.env.PRIVATE_KEY, provider)
    : null;

  const signer = wallet || provider;
  const abi = [
    "function totalSupply() view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)"
  ];
  const token = new ethers.Contract(contractAddress, abi, signer);

  const [supply, decimals, symbol] = await Promise.all([
    token.totalSupply(),
    token.decimals().catch(() => 18),
    token.symbol().catch(() => "TOKEN")
  ]);

  console.log(`Total Supply: ${ethers.utils.formatUnits(supply, decimals)} ${symbol}`);
  console.log(`Raw value: ${supply.toString()}`);
}

main().catch(console.error);
