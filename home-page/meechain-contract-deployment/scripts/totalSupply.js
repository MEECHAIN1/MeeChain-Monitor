import { ethers } from "ethers";

async function main() {
  const rpcUrl = process.env.MEECHAIN_RPC_URL || "https://rpc.meechain.live";
  const provider = new ethers.providers.JsonRpcProvider(rpcUrl);

  const contractAddress = process.env.TOKEN_ADDRESS;
  if (!contractAddress || contractAddress === "0xYourTokenAddressHere") {
    throw new Error("กรุณาตั้งค่า TOKEN_ADDRESS ใน environment variable ก่อนรัน script นี้");
  }

  let wallet;
  if (process.env.PRIVATEKEY) {
    wallet = new ethers.Wallet(process.env.PRIVATEKEY, provider);
    console.log("Using account:", wallet.address);
  }

  const signer = wallet || provider;
  const abi = ["function totalSupply() view returns (uint256)", "function decimals() view returns (uint8)", "function symbol() view returns (string)"];
  const token = new ethers.Contract(contractAddress, abi, signer);

  const [supply, decimals, symbol] = await Promise.all([
    token.totalSupply(),
    token.decimals().catch(() => 18),
    token.symbol().catch(() => "TOKEN"),
  ]);

  const formatted = ethers.utils.formatUnits(supply, decimals);
  console.log(`Total Supply: ${formatted} ${symbol}`);
  console.log(`Raw value: ${supply.toString()}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
