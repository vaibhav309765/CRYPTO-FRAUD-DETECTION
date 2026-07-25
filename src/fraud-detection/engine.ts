import { Transaction } from '../blockchain/blockchain';

interface AnomalyReport {
  isAnomalous: boolean;
  score: number;
  reasons: string[];
  timestamp: number;
}

interface FraudPattern {
  name: string;
  check: (tx: Transaction, addresses: Map<string, any>) => boolean;
}

export class FraudDetectionEngine {
  private blacklist: Set<string> = new Set();
  private suspiciousAddresses: Map<string, number> = new Map();
  private transactionPatterns: Map<string, Transaction[]> = new Map();
  private anomalyThreshold: number = 0.6;

  addToBlacklist(address: string): void {
    this.blacklist.add(address);
  }

  removeFromBlacklist(address: string): void {
    this.blacklist.delete(address);
  }

  isBlacklisted(address: string): boolean {
    return this.blacklist.has(address);
  }

  getBlacklist(): string[] {
    return Array.from(this.blacklist);
  }

  // Detect double-spending attempts
  detectDoubleSpending(
    transactions: Transaction[],
    allAddresses: Set<string>,
  ): Transaction[] {
    const suspiciousTransactions: Transaction[] = [];
    const balances: Map<string, number> = new Map();
    const seenNonces: Map<string, Set<number>> = new Map();

    const getDemoBalance = (tx: Transaction): number => {
      const configuredBalance =
        tx.data?.demoBalanceEth ??
        tx.data?.demoBalance ??
        tx.data?.initialBalance;

      if (typeof configuredBalance === 'number' && configuredBalance >= 0) {
        return configuredBalance;
      }

      return 100;
    };

    const ensureAddress = (address: string, tx: Transaction): void => {
      if (!address || address === 'SYSTEM' || balances.has(address)) return;
      balances.set(address, getDemoBalance(tx));
      allAddresses.add(address);
    };

    for (const tx of transactions) {
      ensureAddress(tx.from, tx);
      ensureAddress(tx.to, tx);

      if (tx.from === 'SYSTEM') {
        balances.set(tx.to, (balances.get(tx.to) || 0) + tx.amount);
        continue;
      }

      const nonceSet = seenNonces.get(tx.from) || new Set<number>();
      const repeatedNonce = nonceSet.has(tx.nonce);
      nonceSet.add(tx.nonce);
      seenNonces.set(tx.from, nonceSet);

      const senderBalance = balances.get(tx.from) || 0;

      if (repeatedNonce || senderBalance < tx.amount) {
        suspiciousTransactions.push(tx);
      }

      balances.set(tx.from, senderBalance - tx.amount);
      balances.set(tx.to, (balances.get(tx.to) || 0) + tx.amount);
    }

    return suspiciousTransactions;
  }

  // Detect wash trading (circular transactions)
  detectWashTrading(transactions: Transaction[]): Transaction[] {
    const suspiciousTransactions: Transaction[] = [];
    const graph: Map<string, Set<string>> = new Map();

    for (const tx of transactions) {
      if (!graph.has(tx.from)) graph.set(tx.from, new Set());
      graph.get(tx.from)!.add(tx.to);
    }

    // Find cycles
    for (const tx of transactions) {
      if (this.hasCycle(graph, tx.to, tx.from, new Set())) {
        suspiciousTransactions.push(tx);
      }
    }

    return suspiciousTransactions;
  }

  private hasCycle(
    graph: Map<string, Set<string>>,
    start: string,
    target: string,
    visited: Set<string>,
  ): boolean {
    if (start === target && visited.size > 0) return true;
    if (visited.has(start)) return false;

    visited.add(start);

    const neighbors = graph.get(start) || new Set();
    for (const neighbor of neighbors) {
      if (this.hasCycle(graph, neighbor, target, new Set(visited))) {
        return true;
      }
    }

    return false;
  }

  // Detect unusual transaction patterns
  detectUnusualPatterns(
    transaction: Transaction,
    historicalTransactions: Transaction[],
  ): AnomalyReport {
    const reasons: string[] = [];
    const weights: number[] = [];

    // Check amount anomaly
    const avgAmount = this.calculateAverageAmount(historicalTransactions);
    if (transaction.amount > avgAmount * 5) {
      reasons.push('Unusually large transaction amount');
      weights.push(0.3);
    }

    // Check frequency anomaly
    const frequency = this.calculateTransactionFrequency(
      transaction.from,
      historicalTransactions,
    );
    if (frequency > 100) {
      reasons.push('Unusual transaction frequency');
      weights.push(0.25);
    }

    // Check time-based anomaly
    if (this.isUnusualTime(transaction.timestamp)) {
      reasons.push('Unusual transaction time');
      weights.push(0.15);
    }

    // Check recipient novelty
    const newRecipient = !historicalTransactions.some(
      (tx) => tx.to === transaction.to && tx.from === transaction.from,
    );
    if (newRecipient) {
      reasons.push('New recipient address');
      weights.push(0.2);
    }

    const anomalyScore = weights.reduce((a, b) => a + b, 0) / weights.length || 0;

    return {
      isAnomalous: anomalyScore > this.anomalyThreshold,
      score: anomalyScore,
      reasons,
      timestamp: Date.now(),
    };
  }

  private calculateAverageAmount(transactions: Transaction[]): number {
    if (transactions.length === 0) return 0;
    const sum = transactions.reduce((acc, tx) => acc + tx.amount, 0);
    return sum / transactions.length;
  }

  private calculateTransactionFrequency(
    address: string,
    transactions: Transaction[],
  ): number {
    const count = transactions.filter(
      (tx) => tx.from === address || tx.to === address,
    ).length;
    return count;
  }

  private isUnusualTime(timestamp: number): boolean {
    const hour = new Date(timestamp).getHours();
    // Flag transactions between 2 AM and 5 AM as unusual
    return hour >= 2 && hour <= 5;
  }

  // Mark address as suspicious
  markSuspicious(address: string, score: number): void {
    this.suspiciousAddresses.set(address, score);
  }

  getSuspicionScore(address: string): number {
    return this.suspiciousAddresses.get(address) || 0;
  }

  getSuspiciousAddresses(): Map<string, number> {
    return new Map(this.suspiciousAddresses);
  }

  // Generate fraud report
  generateFraudReport(
    transactions: Transaction[],
    allAddresses: Set<string>,
  ): {
    doubleSpending: Transaction[];
    washTrading: Transaction[];
    blacklisted: Transaction[];
  } {
    return {
      doubleSpending: this.detectDoubleSpending(transactions, allAddresses),
      washTrading: this.detectWashTrading(transactions),
      blacklisted: transactions.filter(
        (tx) => this.isBlacklisted(tx.from) || this.isBlacklisted(tx.to),
      ),
    };
  }
}
