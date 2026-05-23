require("dotenv").config();

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "cancun"
    }
  },
  networks: {
    hardhat: {
      chainId: 13390,
      // ✅ เพิ่มส่วนนี้ — ให้ deployer มี ETH ตั้งต้น
      accounts: [
        {
          privateKey: process.env.PRIVATE_KEY,
          balance: "10000000000000000000000"
        }
      ]
    },
    localhost: {
      chainId: 13390,
      url: "http://127.0.0.1:8545"
    },
    meechain: {
      url: process.env.MEECHAINRPCURL || "http://rpc.meechain.run.place:5005",
      chainId: 13390,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    }
  }
};