import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export interface Transaction {
  id: string;
  from: string;
  to: string;
  amount: number;
  timestamp: number;
  nonce: number;
  data?: any;
}

export interface Block {
  index: number;
  timestamp: number;
  transactions: Transaction[];
  previousHash: string;
  hash: string;
  nonce: number;
  miner: string;
}

export class Blockchain {
  chain: Block[] = [];
  pendingTransactions: Transaction[] = [];
  difficulty: number = 2;
  miningReward: number = 10;
  nodeId: string;

  constructor(nodeId: string) {
    this.nodeId = nodeId;
    this.createGenesisBlock();
  }

  private createGenesisBlock(): void {
    const genesisBlock: Block = {
      index: 0,
      timestamp: Date.now(),
      transactions: [],
      previousHash: '0',
      hash: '',
      nonce: 0,
      miner: 'SYSTEM',
    };
    genesisBlock.hash = this.calculateHash(genesisBlock);
    this.chain.push(genesisBlock);
  }

  calculateHash(block: Block): string {
    const blockString = JSON.stringify({
      index: block.index,
      timestamp: block.timestamp,
      transactions: block.transactions,
      previousHash: block.previousHash,
      nonce: block.nonce,
      miner: block.miner,
    });
    return crypto.createHash('sha256').update(blockString).digest('hex');
  }

  getLatestBlock(): Block {
    return this.chain[this.chain.length - 1];
  }

  addTransaction(transaction: Transaction): boolean {
    // Validate transaction
    if (!transaction.from || !transaction.to || transaction.amount <= 0) {
      return false;
    }

    this.pendingTransactions.push(transaction);
    return true;
  }

  minePendingTransactions(minerAddress: string): Block {
    const block: Block = {
      index: this.chain.length,
      timestamp: Date.now(),
      transactions: [...this.pendingTransactions],
      previousHash: this.getLatestBlock().hash,
      hash: '',
      nonce: 0,
      miner: minerAddress,
    };

    // Proof of Work
    while (!block.hash.startsWith('0'.repeat(this.difficulty))) {
      block.nonce++;
      block.hash = this.calculateHash(block);
    }

    // Add mining reward
    const rewardTx: Transaction = {
      id: uuidv4(),
      from: 'SYSTEM',
      to: minerAddress,
      amount: this.miningReward,
      timestamp: Date.now(),
      nonce: 0,
    };

    // Clear pending transactions (but keep the reward)
    this.pendingTransactions = [rewardTx];

    this.chain.push(block);
    return block;
  }

  getBalance(address: string): number {
    let balance = 0;

    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.from === address) {
          balance -= tx.amount;
        }
        if (tx.to === address) {
          balance += tx.amount;
        }
      }
    }

    return balance;
  }

  validateChain(): boolean {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Check if current block's hash is correct
      if (currentBlock.hash !== this.calculateHash(currentBlock)) {
        return false;
      }

      // Check if previous hash matches
      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }

      // Check if Block satisfies difficulty requirement
      if (!currentBlock.hash.startsWith('0'.repeat(this.difficulty))) {
        return false;
      }
    }

    return true;
  }

  getAllTransactionsByAddress(address: string): Transaction[] {
    const transactions: Transaction[] = [];

    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.from === address || tx.to === address) {
          transactions.push(tx);
        }
      }
    }

    return transactions;
  }

  getBlockByIndex(index: number): Block | undefined {
    return this.chain[index];
  }

  getTransactionById(txId: string): Transaction | undefined {
    for (const block of this.chain) {
      const tx = block.transactions.find((t) => t.id === txId);
      if (tx) return tx;
    }
    return undefined;
  }
}
