import express from "express";
import https from "https";
import http from "http";
import { ethers } from "ethers";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3000;
const httpsPort = process.env.HTTPS_PORT || 3443;

app.use(express.static(path.join(__dirname, "dashboard")));

// Health check endpoint (ใช้ใน Docker healthcheck)
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    chain: "meechain",
    chainId: 13390
  });
});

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

// แปลง \n literal → newline จริง (กรณี env var เก็บแบบ escaped)
function fixPem(pem) {
  return pem.replace(/\\n/g, "\n").trim();
}

// ถ้ามี SSL cert ใน environment → เปิด HTTPS ด้วย
if (process.env.SSL_FULLCHAIN && process.env.SSL_PRIVKEY) {
  const sslOptions = {
    cert: fixPem(process.env.SSL_FULLCHAIN),
    key: fixPem(process.env.SSL_PRIVKEY),
  };

  https.createServer(sslOptions, app).listen(httpsPort, () => {
    console.log(`MeeChain Dashboard (HTTPS) running on https://rpc.meechain.run.place (port ${httpsPort})`);
  });

  // HTTP redirect → HTTPS
  http.createServer((req, res) => {
    res.writeHead(301, { Location: `https://${req.headers.host}${req.url}` });
    res.end();
  }).listen(port, () => {
    console.log(`HTTP redirect running on port ${port}`);
  });
} else {
  // fallback HTTP only (development)
  app.listen(port, () => {
    console.log(`MeeChain Dashboard (HTTP) running on http://localhost:${port}`);
  });
}
