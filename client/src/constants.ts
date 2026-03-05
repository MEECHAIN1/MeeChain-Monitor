import { ChainMap } from '../types';

// 1. ABIs
export const ERC20_ABI = [
	"function name() view returns (string)",
	"function symbol() view returns (string)",
	"function balanceOf(address) view returns (uint256)",
	"function transfer(address to, uint amount)",
	"function approve(address spender, uint256 amount) returns (bool)",
	"function decimals() view returns (uint8)",
	"function mint(address to, uint256 amount)"
];

export const ERC721_ABI = [
	"function name() view returns (string)",
	"function symbol() view returns (string)",
	"function mint(address to, string memory tokenURI) external",
	"function ownerOf(uint256 tokenId) view returns (address)",
	"function safeTransferFrom(address from, address to, uint256 tokenId) external",
	"function approve(address to, uint256 tokenId) external",
	"function tokenURI(uint256 tokenId) view returns (string)", // ✅ เพิ่ม: เพื่อให้อ่านรูปภาพ/metadata ได้
	"event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)" // ✅ เพิ่ม: เพื่อให้ติดตาม Log การ Mint ได้
];

export const STAKING_ABI = [
	"function stake(uint256 tokenId) external",
	"function unstake(uint256 index) external",
	"function getStakes(address user) view returns (tuple(uint256 tokenId, uint256 stakedAt)[])"
];

export const PORTAL_ABI = [
	"function summon(uint256 amount) external",
	"function userLuck(address) view returns (uint256)",
	"function MAX_LUCK() view returns (uint256)",
	"event SummonResult(address indexed user, string grade, uint256 tokenId)"
];

export const GREETER_ABI = [
	"function greet() view returns (string)",
	"function setGreeting(string) external"
];

export const REGISTRY_ABI = [
	{"constant":false,"inputs":[{"name":"token","type":"address"},{"name":"index","type":"uint32"}],"name":"unregisterConverter","outputs":[],"payable":false,"stateMutability":"nonpayable","type":"function"},
	{"constant":true,"inputs":[{"name":"","type":"uint256"}],"name":"tokens","outputs":[{"name":"","type":"address"}],"payable":false,"stateMutability":"view","type":"function"},
	{"constant":true,"inputs":[{"name":"token","type":"address"}],"name":"converterCount","outputs":[{"name":"","type":"uint32"}],"payable":false,"stateMutability":"view","type":"function"},
	{"constant":false,"inputs":[{"name":"token","type":"address"},{"name":"converter","type":"address"}],"name":"registerConverter","outputs":[],"payable":false,"stateMutability":"nonpayable","type":"function"}
];

export const MEE_CHAIN_SUPPLY_ABI = [
	{"inputs":[{"internalType":"address","name":"user","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"confirmReplay","outputs":[],"stateMutability":"nonpayable","type":"function"},
	{"inputs":[{"internalType":"address","name":"user","type":"address"}],"name":"triggerSupply","outputs":[],"stateMutability":"nonpayable","type":"function"},
	{"inputs":[{"internalType":"address","name":"user","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"processRefund","outputs":[],"stateMutability":"nonpayable","type":"function"},
	{"anonymous":false,"inputs":[{"indexed":true,"internalType":"address","name":"user","type":"address"},{"indexed":false,"internalType":"uint256","name":"amount","type":"uint256"}],"name":"ReplayConfirmed","type":"event"},
	{"anonymous":false,"inputs":[{"indexed":true,"internalType":"address","name":"user","type":"address"}],"name":"SupplyTriggered","type":"event"}
];

export const MINING_ABI = [
	"function startMining() external",
	"function claim() external",
	"function pendingRewards(address _user) view returns (uint256)",
	"function miners(address _user) view returns (uint256 lastUpdate, uint256 accumulated, bool isMining)"
];

// 2. Addresses
export const REGISTRY_CONTRACT_ADDRESS = "0x89456efA718884f48b51f4790557B4981ffC0aa2";
export const MEE_CHAIN_SUPPLY_ADDRESS = "0x0d6a54c05cf57c0fb4c209872f2caf6fd2e89a85"; 
export const MINING_CONTRACT_ADDRESS = "0x0d6a54c05cf57c0fb4c209872f2caf6fd2e89a85"; // ใช้ Address เดียวกับ Supply ไปก่อนหากยังไม่ได้ Deploy แยก

export const DEVELOPER_API_KEYS = (import.meta.env.VITE_DEVELOPER_API_KEYS || "").split(",").filter(Boolean);

export const T2P_TOKEN_ADDRESS_MINTME = "0x318059eb1254ad209bcc0950451197333cef650c";
export const T2P_TOKEN_ADDRESS_BNB = "0x765ddcca3849ef7cf3b8203ca79705bebf864444";
export const MEE_TOKEN_ADDRESS_BNB = "0x765ddcca3849ef7cf3b8203ca79705bebf864444";

// ✅ อัปเดต Address ของ MCB Token (Mainnet & Testnet)
export const MCB_TOKEN_ADDRESS_BNB = "0x8Da6Eb1cd5c0C8cf84bD522AB7c11747DB1128C9"; // Mainnet
export const MCB_TOKEN_ADDRESS_BNB_TESTNET = "0x45b6c114287f465597262d7981c4d29914a2a579"; // Testnet

export const MINTME_OAUTH_CLIENT_ID = import.meta.env.VITE_MINTME_OAUTH_CLIENT_ID || "";
export const MINTME_PUBLIC_KEY = import.meta.env.VITE_MINTME_PUBLIC_KEY || "";

// 3. Chain Configurations
export const CHAINS: ChainMap = {
	local: {
		name: "Local Node",
		rpc: "http://127.0.0.1:8545",
		symbol: "MCB",
		chainId: 31337
	},
	mintme: { 
		name: "MintMe", 
		api: "https://api.mintme.com/wallet/balance", 
		type: "api", 
		symbol: "MINT", 
		nativeAddress: "0x0000000000000000000000000000000000000000",
		contract: "0x381911b21E0Cd8C3F4A57B332adCcfC0a64E26c5",
		token: T2P_TOKEN_ADDRESS_MINTME
	},
	bsc: {
		name: "BNB Smart Chain",
		rpc: `https://bnb-mainnet.g.alchemy.com/v2/${import.meta.env.VITE_ALCHEMY_API_KEY || ""}`,
		symbol: "BNB",
		chainId: 56,
		contract: MEE_CHAIN_SUPPLY_ADDRESS,
		token: MCB_TOKEN_ADDRESS_BNB // ใช้ Mainnet Address
	},
	// ✅ เพิ่ม BSC Testnet
	bscTestnet: {
		name: "BNB Smart Chain Testnet",
		rpc: "https://data-seed-prebsc-1-s1.binance.org:8545",
		symbol: "tBNB",
		chainId: 97,
		contract: MEE_CHAIN_SUPPLY_ADDRESS,
		token: MCB_TOKEN_ADDRESS_BNB_TESTNET // ใช้ Testnet Address
	},
	shape: {
		name: "Shape Mainnet",
		rpc: `https://shape-mainnet.g.alchemy.com/v2/${import.meta.env.VITE_ALCHEMY_API_KEY || ""}`,
		symbol: "ETH",
		chainId: 11011
	},
	cronos: { 
		name: "Cronos", 
		rpc: "https://evm.cronos.org", 
		contract: "0x6aB6d61428fde767387c5AEc82C092BDBCF1ab7A", 
		abi: ERC20_ABI, 
		symbol: "CRO", 
		chainId: 25 
	},
	polygon: { 
		name: "Polygon", 
		rpc: "https://polygon-rpc.com", 
		contract: "0x7D1AfA7B718a287236e768D37D5b8d2d4107bc05", 
		abi: ERC20_ABI, 
		symbol: "MATIC", 
		chainId: 137 
	},
	arbitrum: {
		name: "Arbitrum One",
		rpc: "https://arb1.arbitrum.io/rpc",
		symbol: "ETH",
		chainId: 42161
	},
	optimism: {
		name: "Optimism",
		rpc: "https://mainnet.optimism.io",
		symbol: "ETH",
		chainId: 10
	},
	mintmeDEX: {
		name: "MintMe DEX",
		router: "0xa6c72da53025c5291d326fadc5a1277aa21fef2c",
		weth: "0x067fa59cd5d5cd62be16c8d1df0d80e35a1d88dc",
		bone: "0x9D8dd79F2d4ba9E1C3820d7659A5F5D2FA1C22eF",
		symbol: "DEX"
	}
};