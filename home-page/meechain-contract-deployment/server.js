import express from "express";
import { ethers } from "ethers";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "dashboard")));

app.get("/api/totalSupply", async (req, res) => {
  try {
    const rpcUrl = process.env.MEECHAINRPCURL || "http://63.141.252.124:5005";
    const provider = new ethers.providers.StaticJsonRpcProvider(
      { url: rpcUrl, timeout: 30000 },
      { chainId: 13390, name: "meechain" }
    );

    const contractAddress = process.env.TOKEN_ADDRESS;
    if (!contractAddress) return res.status(400).json({ error: "TOKEN_ADDRESS not set in .env" });

    const token = new ethers.Contract(
      contractAddress,
      [
        "function totalSupply() view returns (uint256)",
        "function decimals() view returns (uint8)",
        "function symbol() view returns (string)"
      ],
      provider
    );

    const [supply, decimals, symbol] = await Promise.all([
      token.totalSupply(),
      token.decimals().catch(() => 18),
      token.symbol().catch(() => "TOKEN")
    ]);

    res.json({
      supply: ethers.utils.formatUnits(supply, decimals),
      symbol,
      raw: supply.toString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => console.log(`MeeChain API running on http://localhost:${port}`));
