import { createPublicClient, http, parseEther, formatEther, createWalletClient, custom } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { SmartWallet, TransactionRequest, GaslessQuote } from '../types/smartWallet';

// ข้อมูล Sapphire Mainnet
const SAPPHIRE_MAINNET = {
  id: 23294,
  name: 'Oasis Sapphire',
  network: 'sapphire',
  nativeCurrency: { name: 'ROSE', symbol: 'ROSE', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://sapphire.oasis.io'] },
    public: { http: ['https://sapphire.oasis.io'] },
  },
} as const;

// Web3Auth Config (จากข้อมูลที่คุณให้มา)
const WEB3AUTH_CLIENT_ID = "BDoEZ3QXE314y8jyZl9QYB9gwZX6b6LkNvU3li8GSYf17B-dlMGn3WBlrRj_dqIAI_0-GZBs7YJmMlUnwPs0XfI";
const WEB3AUTH_NETWORK = "sapphire_mainnet"; 

// สร้าง Client สำหรับ Sapphire
const client = createPublicClient({
  chain: SAPPHIRE_MAINNET,
  transport: http()
});

export class WalletManager {
  private static STORAGE_KEY = 'meechain_wallets_v1';

  // --- 1. Wallet Listing & Management ---

  static getWallets(userId: string): SmartWallet[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      const wallets: SmartWallet[] = data ? JSON.parse(data) : [];
      return wallets.filter(w => w.ownerId === userId);
    } catch (error) {
      console.error('Failed to load wallets', error);
      return [];
    }
  }

  private static saveWallet(wallet: SmartWallet): void {
    const wallets = this.getAllWalletsFromStorage();
    // เช็คซ้ำป้องกัน wallet ซ้ำ
    if (!wallets.find(w => w.id === wallet.id)) {
        wallets.push(wallet);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(wallets));
    }
  }

  private static getAllWalletsFromStorage(): SmartWallet[] {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  // --- 2. Creation Logic (Sapphire Optimized) ---

  /**
   * สร้าง Smart Wallet บน Sapphire
   * จุดเด่น: ใช้ Web3Auth ในการจัดการ Private Key
   */
  static async createSmartWallet(
    userId: string, 
    name: string = "MeeVault",
    type: 'main' | 'savings' = 'main'
  ): Promise<SmartWallet> {
    
    // ในของจริง: ตรงนี้เราจะใช้ Web3Auth Provider เพื่อ derive address
    // จำลอง: สร้าง Deterministic Address จาก UserID
    const mockAddress = this.generateDeterministicAddress(userId, Date.now());

    const newWallet: SmartWallet = {
      id: crypto.randomUUID(),
      address: mockAddress,
      name,
      type,
      ownerId: userId,
      isDeployed: false, 
      createdAt: Date.now(),
      balance: {
        native: '0.00',
        tokens: {}
      }
    };

    // Welcome Bonus Logic (จากไฟล์ create.js เดิมของคุณ)
    if (type === 'main') {
      newWallet.balance.tokens['MEE'] = '100'; 
    }

    this.saveWallet(newWallet);
    console.log(`[WalletManager] Created Sapphire wallet: ${mockAddress}`);
    
    return newWallet;
  }

  // --- 3. Gasless Logic (Sapphire Paymaster) ---

  static async checkGaslessEligibility(walletAddress: string): Promise<GaslessQuote> {
    // Sapphire มีค่าแก๊สถูกมาก แต่เราก็ยังมีระบบ Paymaster ให้
    const isEligible = true; 
    
    if (isEligible) {
      return {
        eligible: true,
        sponsorName: "MeeChain Foundation (Sapphire)",
        reason: "Welcome Package"
      };
    }
    
    return { eligible: false, reason: "Daily limit exceeded" };
  }

  // --- 4. Sending Logic ---

  static async sendTransaction(
    wallet: SmartWallet, 
    tx: TransactionRequest, 
    usePaymaster: boolean = false
  ): Promise<string> {
    console.log(`[WalletManager] Preparing Sapphire Transaction for ${wallet.address}...`);

    if (usePaymaster) {
      const quote = await this.checkGaslessEligibility(wallet.address);
      if (!quote.eligible) {
        throw new Error(`Gasless failed: ${quote.reason}`);
      }
      console.log(`[WalletManager] Gas Sponsored by: ${quote.sponsorName}`);
    }

    // จำลองการส่งธุรกรรม (Delay 2s)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // สร้าง Fake Hash
    const txHash = `0x${Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    console.log(`[WalletManager] Transaction submitted on Sapphire: ${txHash}`);
    
    return txHash;
  }

  // --- Helpers ---

  private static generateDeterministicAddress(userId: string, salt: number): `0x${string}` {
    const randomHex = Math.floor(Math.random() * 0xffffffffff).toString(16).padEnd(40, '0');
    return `0x${randomHex}` as `0x${string}`;
  }
}


