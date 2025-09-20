import Web3 from 'web3';

interface BlockchainConfig {
  rpcUrl: string;
  contractAddress: string;
  privateKey: string;
}

class BlockchainService {
  private web3: Web3;
  private contract: any;
  private account: any;
  private config: BlockchainConfig;

  constructor() {
    this.config = {
      rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://localhost:8545',
      contractAddress: process.env.CONTRACT_ADDRESS || '',
      privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY || ''
    };

    this.web3 = new Web3(this.config.rpcUrl);
    
    if (this.config.privateKey) {
      this.account = this.web3.eth.accounts.privateKeyToAccount(this.config.privateKey);
      this.web3.eth.accounts.wallet.add(this.account);
    }

    // ABI for the Academic Certificate Registry contract
    const contractABI = [
      {
        "inputs": [
          {"internalType": "string", "name": "_certHash", "type": "string"}
        ],
        "name": "addCertificate",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
      },
      {
        "inputs": [
          {"internalType": "string", "name": "_certHash", "type": "string"}
        ],
        "name": "verifyCertificate",
        "outputs": [
          {"internalType": "bool", "name": "", "type": "bool"}
        ],
        "stateMutability": "view",
        "type": "function"
      },
      {
        "inputs": [
          {"internalType": "string", "name": "_certHash", "type": "string"}
        ],
        "name": "getCertificateDetails",
        "outputs": [
          {"internalType": "uint256", "name": "", "type": "uint256"},
          {"internalType": "address", "name": "", "type": "address"}
        ],
        "stateMutability": "view",
        "type": "function"
      }
    ];

    if (this.config.contractAddress) {
      this.contract = new this.web3.eth.Contract(contractABI, this.config.contractAddress);
    }
  }

  async addCertificateHash(certificateHash: string): Promise<string> {
    if (!this.contract || !this.account) {
      throw new Error('Blockchain not configured properly');
    }

    try {
      const gasPrice = await this.web3.eth.getGasPrice();
      const gasEstimate = await this.contract.methods.addCertificate(certificateHash).estimateGas({
        from: this.account.address
      });

      const transaction = await this.contract.methods.addCertificate(certificateHash).send({
        from: this.account.address,
        gas: gasEstimate,
        gasPrice: gasPrice
      });

      return transaction.transactionHash;
    } catch (error: any) {
      console.error('Blockchain addCertificate error:', error);
      throw new Error(`Failed to add certificate to blockchain: ${error.message}`);
    }
  }

  async verifyCertificateHash(certificateHash: string, txHash?: string): Promise<boolean> {
    if (!this.contract) {
      throw new Error('Blockchain not configured properly');
    }

    try {
      const exists = await this.contract.methods.verifyCertificate(certificateHash).call();
      return exists;
    } catch (error: any) {
      console.error('Blockchain verifyCertificate error:', error);
      throw new Error(`Failed to verify certificate on blockchain: ${error.message}`);
    }
  }

  async getCertificateDetails(certificateHash: string): Promise<{timestamp: number, issuer: string}> {
    if (!this.contract) {
      throw new Error('Blockchain not configured properly');
    }

    try {
      const [timestamp, issuer] = await this.contract.methods.getCertificateDetails(certificateHash).call();
      return {
        timestamp: parseInt(timestamp),
        issuer: issuer
      };
    } catch (error: any) {
      console.error('Blockchain getCertificateDetails error:', error);
      throw new Error(`Failed to get certificate details from blockchain: ${error.message}`);
    }
  }

  async getConnectionStatus(): Promise<boolean> {
    try {
      await this.web3.eth.getBlockNumber();
      return true;
    } catch (error) {
      return false;
    }
  }

  async batchAddCertificates(certificateHashes: string[]): Promise<string[]> {
    const results: string[] = [];
    
    // Process in batches to avoid overwhelming the network
    const batchSize = 10;
    for (let i = 0; i < certificateHashes.length; i += batchSize) {
      const batch = certificateHashes.slice(i, i + batchSize);
      const batchPromises = batch.map(hash => this.addCertificateHash(hash));
      
      try {
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);
      } catch (error: any) {
        console.error(`Batch ${i / batchSize + 1} failed:`, error);
        // Add placeholders for failed items
        results.push(...new Array(batch.length).fill(''));
      }
    }
    
    return results;
  }
}

export const blockchainService = new BlockchainService();
