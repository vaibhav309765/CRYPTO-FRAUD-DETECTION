import express, { Express, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { BlockchainNode } from '../network/node';
import { Transaction } from '../blockchain/blockchain';
import { dashboardHTML } from './dashboard';

interface APIConfig {
  port: number;
  nodePort: number;
}

export class BlockchainAPI {
  app: Express;
  node: BlockchainNode;
  config: APIConfig;

  constructor(config: APIConfig) {
    this.config = config;
    this.app = express();
    this.node = new BlockchainNode(config.nodePort);
    this.setupMiddleware();
    this.setupRoutes();
  }

  private getObservableTransactions(): Transaction[] {
    return [
      ...this.node.blockchain.chain.flatMap((b) => b.transactions),
      ...this.node.blockchain.pendingTransactions,
    ];
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private setupRoutes(): void {
    // System info
    this.app.get('/api/system', (req: Request, res: Response) => {
      res.json(this.node.getSystemInfo());
    });

    // Get blockchain
    this.app.get('/api/blockchain', (req: Request, res: Response) => {
      res.json({
        length: this.node.blockchain.chain.length,
        blocks: this.node.blockchain.chain,
      });
    });

    // Get specific block
    this.app.get('/api/block/:index', (req: Request, res: Response) => {
      const index = parseInt(req.params.index);
      const block = this.node.blockchain.getBlockByIndex(index);
      if (block) {
        res.json(block);
      } else {
        res.status(404).json({ error: 'Block not found' });
      }
    });

    // Get balance of address
    this.app.get('/api/balance/:address', (req: Request, res: Response) => {
      const address = req.params.address;
      const balance = this.node.blockchain.getBalance(address);
      res.json({ address, balance });
    });

    // Create transaction
    this.app.post('/api/transaction', (req: Request, res: Response) => {
      try {
        const { from, to, amount, data } = req.body;

        if (!from || !to || !amount || amount <= 0) {
          return res.status(400).json({ error: 'Invalid transaction data' });
        }

        const tx: Transaction = {
          id: uuidv4(),
          from,
          to,
          amount,
          timestamp: Date.now(),
          nonce: 0,
          data,
        };

        this.node.addAddress(from);
        this.node.addAddress(to);

        // Check for fraud
        const fraudReport = this.node.fraudEngine.generateFraudReport(
          [...this.getObservableTransactions(), tx],
          this.node.allAddresses,
        );

        if (fraudReport.blacklisted.length > 0) {
          return res.status(403).json({ error: 'Blacklisted address detected' });
        }

        const anomalyReport = this.node.fraudEngine.detectUnusualPatterns(
          tx,
          this.node.blockchain.getAllTransactionsByAddress(from),
        );

        if (this.node.blockchain.addTransaction(tx)) {
          this.node.broadcastTransaction(tx);
          res.json({
            success: true,
            transaction: tx,
            anomalyDetected: anomalyReport.isAnomalous,
            anomalyScore: anomalyReport.score,
            anomalyReasons: anomalyReport.reasons,
          });
        } else {
          res.status(400).json({ error: 'Failed to add transaction' });
        }
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      }
    });

    // Mine block
    this.app.post('/api/mine', (req: Request, res: Response) => {
      try {
        const { minerAddress } = req.body;

        if (!minerAddress) {
          return res.status(400).json({ error: 'Miner address required' });
        }

        const block = this.node.blockchain.minePendingTransactions(minerAddress);
        this.node.broadcastBlock(block);

        res.json({
          success: true,
          block,
          message: `Block #${block.index} mined successfully`,
        });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      }
    });

    // Get pending transactions
    this.app.get('/api/pending-transactions', (req: Request, res: Response) => {
      res.json({
        count: this.node.blockchain.pendingTransactions.length,
        transactions: this.node.blockchain.pendingTransactions,
      });
    });

    // Get address transactions
    this.app.get('/api/address/:address/transactions', (req: Request, res: Response) => {
      const address = req.params.address;
      const transactions = this.node.blockchain.getAllTransactionsByAddress(address);
      res.json({ address, transactions: transactions.length, data: transactions });
    });

    // Fraud detection endpoints
    this.app.get('/api/fraud/blacklist', (req: Request, res: Response) => {
      res.json({
        count: this.node.fraudEngine.getBlacklist().length,
        addresses: this.node.fraudEngine.getBlacklist(),
      });
    });

    this.app.post('/api/fraud/blacklist', (req: Request, res: Response) => {
      const { address } = req.body;
      if (!address) {
        return res.status(400).json({ error: 'Address required' });
      }

      this.node.fraudEngine.addToBlacklist(address);
      res.json({ success: true, message: `${address} added to blacklist` });
    });

    this.app.delete('/api/fraud/blacklist/:address', (req: Request, res: Response) => {
      const address = req.params.address;
      this.node.fraudEngine.removeFromBlacklist(address);
      res.json({ success: true, message: `${address} removed from blacklist` });
    });

    this.app.get('/api/fraud/report', (req: Request, res: Response) => {
      const allTransactions = this.getObservableTransactions();
      const report = this.node.fraudEngine.generateFraudReport(
        allTransactions,
        this.node.allAddresses,
      );

      res.json({
        reportTime: new Date().toISOString(),
        doubleSpendingCount: report.doubleSpending.length,
        washTradingCount: report.washTrading.length,
        blacklistedTransactionCount: report.blacklisted.length,
        details: report,
      });
    });

    this.app.post('/api/evm/record', (req: Request, res: Response) => {
      try {
        const {
          hash,
          from,
          to,
          valueEth,
          nonce,
          blockNumber,
          status,
          demoBalanceEth,
          label,
        } = req.body;

        const amount = Number(valueEth);
        if (!hash || !from || !to || !Number.isFinite(amount) || amount <= 0) {
          return res.status(400).json({
            error: 'hash, from, to, and positive valueEth are required',
          });
        }

        const tx: Transaction = {
          id: hash,
          from,
          to,
          amount,
          timestamp: Date.now(),
          nonce: Number.isFinite(Number(nonce)) ? Number(nonce) : 0,
          data: {
            source: 'metamask-hardhat',
            hash,
            blockNumber,
            status: status || 'submitted',
            demoBalanceEth:
              Number.isFinite(Number(demoBalanceEth)) && Number(demoBalanceEth) >= 0
                ? Number(demoBalanceEth)
                : 0.075,
            label,
          },
        };

        this.node.addAddress(from);
        this.node.addAddress(to);

        const accepted = this.node.blockchain.addTransaction(tx);
        if (!accepted) {
          return res.status(400).json({ error: 'Failed to record EVM transaction' });
        }

        const allTransactions = this.getObservableTransactions();
        const fraudReport = this.node.fraudEngine.generateFraudReport(
          allTransactions,
          this.node.allAddresses,
        );

        res.json({
          success: true,
          transaction: tx,
          fraudReport: {
            doubleSpendingCount: fraudReport.doubleSpending.length,
            washTradingCount: fraudReport.washTrading.length,
            blacklistedTransactionCount: fraudReport.blacklisted.length,
            details: fraudReport,
          },
        });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      }
    });

    this.postEvmDemoTransactionRoute();
    this.postFraudDemoRoutes();

    this.app.post('/api/network/peer', (req: Request, res: Response) => {
      const { peerUrl } = req.body;
      if (!peerUrl) {
        return res.status(400).json({ error: 'Peer URL required' });
      }

      this.node.connectToPeer(peerUrl).then((success) => {
        res.json({
          success,
          message: success ? `Connected to ${peerUrl}` : `Failed to connect to ${peerUrl}`,
        });
      });
    });

    this.app.get('/api/network/peers', (req: Request, res: Response) => {
      res.json({
        peerCount: this.node.peers.size,
        peers: Array.from(this.node.peers).map((p) => ({
          connected: p.readyState === 1,
        })),
      });
    });

    // Home endpoint - serve dashboard
    this.app.get('/', (req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(dashboardHTML);
    });

    // API info endpoint
    this.app.get('/api', (req: Request, res: Response) => {
      res.json({
        name: 'Blockchain Fraud Detection API',
        version: '1.0.0',
        endpoints: {
          system: '/api/system',
          blockchain: '/api/blockchain',
          transaction: '/api/transaction',
          mine: '/api/mine',
          fraud: '/api/fraud/report',
        },
      });
    });
  }

  private postEvmDemoTransactionRoute(): void {
    this.app.post('/api/evm/demo-double-spend', (req: Request, res: Response) => {
      try {
        const {
          from,
          firstTo = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
          secondTo = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
          amountEth = 0.05,
          demoBalanceEth = 0.075,
        } = req.body;

        if (!from) {
          return res.status(400).json({ error: 'from address is required' });
        }

        const now = Date.now();
        const txs: Transaction[] = [
          {
            id: `demo-intent-${uuidv4()}`,
            from,
            to: firstTo,
            amount: Number(amountEth),
            timestamp: now,
            nonce: 0,
            data: {
              source: 'hardhat-demo-intent',
              demoBalanceEth: Number(demoBalanceEth),
              label: 'first dummy spend',
            },
          },
          {
            id: `demo-intent-${uuidv4()}`,
            from,
            to: secondTo,
            amount: Number(amountEth),
            timestamp: now + 1,
            nonce: 1,
            data: {
              source: 'hardhat-demo-intent',
              demoBalanceEth: Number(demoBalanceEth),
              label: 'double-spend demo',
            },
          },
        ];

        for (const tx of txs) {
          this.node.addAddress(tx.from);
          this.node.addAddress(tx.to);
          this.node.blockchain.addTransaction(tx);
        }

        const fraudReport = this.node.fraudEngine.generateFraudReport(
          this.getObservableTransactions(),
          this.node.allAddresses,
        );

        res.json({
          success: true,
          transactions: txs,
          fraudReport: {
            doubleSpendingCount: fraudReport.doubleSpending.length,
            washTradingCount: fraudReport.washTrading.length,
            blacklistedTransactionCount: fraudReport.blacklisted.length,
            details: fraudReport,
          },
        });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      }
    });
  }

  private postFraudDemoRoutes(): void {
    this.app.post('/api/fraud/demo-blacklist', (req: Request, res: Response) => {
      try {
        const {
          from = '0xBaD0000000000000000000000000000000000001',
          to = '0x0000000000000000000000000000000000000001',
          amountEth = 0.02,
        } = req.body;

        this.node.fraudEngine.addToBlacklist(from);

        const tx: Transaction = {
          id: `blacklist-demo-${uuidv4()}`,
          from,
          to,
          amount: Number(amountEth),
          timestamp: Date.now(),
          nonce: Date.now(),
          data: {
            source: 'fraud-demo',
            label: 'blacklisted wallet demo',
            demoBalanceEth: 1,
          },
        };

        this.node.addAddress(from);
        this.node.addAddress(to);
        this.node.blockchain.addTransaction(tx);

        const fraudReport = this.node.fraudEngine.generateFraudReport(
          this.getObservableTransactions(),
          this.node.allAddresses,
        );

        res.json({
          success: true,
          scenario: 'blacklisted wallet',
          transactions: [tx],
          blacklistedAddress: from,
          fraudReport: {
            doubleSpendingCount: fraudReport.doubleSpending.length,
            washTradingCount: fraudReport.washTrading.length,
            blacklistedTransactionCount: fraudReport.blacklisted.length,
            details: fraudReport,
          },
        });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      }
    });

    this.app.post('/api/fraud/demo-wash-trading', (req: Request, res: Response) => {
      try {
        const {
          first = '0x1000000000000000000000000000000000000001',
          second = '0x2000000000000000000000000000000000000002',
          amountEth = 0.03,
        } = req.body;

        const now = Date.now();
        const txs: Transaction[] = [
          {
            id: `wash-demo-${uuidv4()}`,
            from: first,
            to: second,
            amount: Number(amountEth),
            timestamp: now,
            nonce: 0,
            data: {
              source: 'fraud-demo',
              label: 'wash trade leg 1',
              demoBalanceEth: 1,
            },
          },
          {
            id: `wash-demo-${uuidv4()}`,
            from: second,
            to: first,
            amount: Number(amountEth),
            timestamp: now + 1,
            nonce: 0,
            data: {
              source: 'fraud-demo',
              label: 'wash trade leg 2',
              demoBalanceEth: 1,
            },
          },
        ];

        for (const tx of txs) {
          this.node.addAddress(tx.from);
          this.node.addAddress(tx.to);
          this.node.blockchain.addTransaction(tx);
        }

        const fraudReport = this.node.fraudEngine.generateFraudReport(
          this.getObservableTransactions(),
          this.node.allAddresses,
        );

        res.json({
          success: true,
          scenario: 'wash trading',
          transactions: txs,
          fraudReport: {
            doubleSpendingCount: fraudReport.doubleSpending.length,
            washTradingCount: fraudReport.washTrading.length,
            blacklistedTransactionCount: fraudReport.blacklisted.length,
            details: fraudReport,
          },
        });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      }
    });
  }

  start(): void {
    this.node.startServer();
    this.app.listen(this.config.port, () => {
      console.log(`API server started on http://localhost:${this.config.port}`);
    });
  }

  getNode(): BlockchainNode {
    return this.node;
  }
}
