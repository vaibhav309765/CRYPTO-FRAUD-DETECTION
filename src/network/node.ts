import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { Blockchain, Transaction, Block } from '../blockchain/blockchain';
import { FraudDetectionEngine } from '../fraud-detection/engine';

interface NodeMessage {
  type: 'TRANSACTION' | 'BLOCK' | 'SYNC' | 'SYNC_REQUEST' | 'PING';
  nodeId: string;
  data: any;
  timestamp: number;
}

export class BlockchainNode {
  nodeId: string;
  blockchain: Blockchain;
  fraudEngine: FraudDetectionEngine;
  peers: Set<WebSocket> = new Set();
  server: WebSocket.Server | null = null;
  port: number;
  allAddresses: Set<string> = new Set();
  connections: Map<string, { ws: WebSocket; nodeId: string }> = new Map();

  constructor(port: number) {
    this.port = port;
    this.nodeId = uuidv4();
    this.blockchain = new Blockchain(this.nodeId);
    this.fraudEngine = new FraudDetectionEngine();
  }

  startServer(): void {
    this.server = new WebSocket.Server({ port: this.port });

    this.server.on('connection', (ws: WebSocket) => {
      console.log(`[${this.nodeId.slice(0, 8)}] New peer connected on port ${this.port}`);

      const messageHandler = (data: WebSocket.Data) => {
        try {
          const message: NodeMessage = JSON.parse(data.toString());
          this.handleMessage(message, ws);
        } catch (error) {
          console.error('Failed to parse message:', error);
        }
      };

      ws.on('message', messageHandler);
      ws.on('close', () => {
        console.log(`[${this.nodeId.slice(0, 8)}] Peer disconnected`);
        this.peers.delete(ws);
      });

      this.peers.add(ws);
    });

    console.log(
      `[${this.nodeId.slice(0, 8)}] Node server started on port ${this.port}`,
    );
  }

  connectToPeer(peerUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const ws = new WebSocket(peerUrl);

        ws.on('open', () => {
          console.log(
            `[${this.nodeId.slice(0, 8)}] Connected to peer at ${peerUrl}`,
          );
          this.peers.add(ws);

          // Send sync request
          const syncMessage: NodeMessage = {
            type: 'SYNC_REQUEST',
            nodeId: this.nodeId,
            data: { chainLength: this.blockchain.chain.length },
            timestamp: Date.now(),
          };
          ws.send(JSON.stringify(syncMessage));

          resolve(true);
        });

        ws.on('message', (data: WebSocket.Data) => {
          try {
            const message: NodeMessage = JSON.parse(data.toString());
            this.handleMessage(message, ws);
          } catch (error) {
            console.error('Failed to parse message:', error);
          }
        });

        ws.on('close', () => {
          this.peers.delete(ws);
        });

        ws.on('error', (error) => {
          console.error(`Failed to connect to peer ${peerUrl}:`, error.message);
          resolve(false);
        });
      } catch (error) {
        console.error('Connection error:', error);
        resolve(false);
      }
    });
  }

  private handleMessage(message: NodeMessage, ws: WebSocket): void {
    switch (message.type) {
      case 'TRANSACTION':
        this.handleTransaction(message.data);
        break;
      case 'BLOCK':
        this.handleBlock(message.data);
        break;
      case 'SYNC_REQUEST':
        this.handleSyncRequest(message, ws);
        break;
      case 'SYNC':
        this.handleSync(message.data);
        break;
      case 'PING':
        this.sendPong(ws);
        break;
    }
  }

  private handleTransaction(txData: Transaction): void {
    const tx: Transaction = {
      ...txData,
      id: txData.id || uuidv4(),
      timestamp: txData.timestamp || Date.now(),
    };

    // Check for fraud
    if (
      this.fraudEngine.isBlacklisted(tx.from) ||
      this.fraudEngine.isBlacklisted(tx.to)
    ) {
      console.log(`[${this.nodeId.slice(0, 8)}] Blocked transaction with blacklisted address`);
      return;
    }

    if (this.blockchain.addTransaction(tx)) {
      console.log(
        `[${this.nodeId.slice(0, 8)}] Received transaction: ${tx.id.slice(0, 8)}... (${tx.amount} tokens)`,
      );
      this.broadcastTransaction(tx);
    }
  }

  private handleBlock(blockData: Block): void {
    // Verify block
    if (this.blockchain.calculateHash(blockData) === blockData.hash) {
      this.blockchain.chain.push(blockData);
      this.blockchain.pendingTransactions = [];
      console.log(
        `[${this.nodeId.slice(0, 8)}] Received block #${blockData.index} from ${blockData.miner.slice(0, 8)}`,
      );
      this.broadcastBlock(blockData);
    } else {
      console.log(`[${this.nodeId.slice(0, 8)}] Invalid block rejected`);
    }
  }

  private handleSyncRequest(message: NodeMessage, ws: WebSocket): void {
    const peerChainLength = message.data.chainLength;
    if (this.blockchain.chain.length > peerChainLength) {
      const syncMessage: NodeMessage = {
        type: 'SYNC',
        nodeId: this.nodeId,
        data: { chain: this.blockchain.chain },
        timestamp: Date.now(),
      };
      ws.send(JSON.stringify(syncMessage));
    }
  }

  private handleSync(data: { chain: Block[] }): void {
    if (data.chain && data.chain.length > this.blockchain.chain.length) {
      this.blockchain.chain = data.chain;
      console.log(
        `[${this.nodeId.slice(0, 8)}] Synchronized with peer (${data.chain.length} blocks)`,
      );
    }
  }

  private sendPong(ws: WebSocket): void {
    const pong: NodeMessage = {
      type: 'PING',
      nodeId: this.nodeId,
      data: { alive: true },
      timestamp: Date.now(),
    };
    ws.send(JSON.stringify(pong));
  }

  broadcastTransaction(tx: Transaction): void {
    const message: NodeMessage = {
      type: 'TRANSACTION',
      nodeId: this.nodeId,
      data: tx,
      timestamp: Date.now(),
    };

    const msgStr = JSON.stringify(message);
    for (const peer of this.peers) {
      if (peer.readyState === WebSocket.OPEN) {
        peer.send(msgStr);
      }
    }
  }

  broadcastBlock(block: Block): void {
    const message: NodeMessage = {
      type: 'BLOCK',
      nodeId: this.nodeId,
      data: block,
      timestamp: Date.now(),
    };

    const msgStr = JSON.stringify(message);
    for (const peer of this.peers) {
      if (peer.readyState === WebSocket.OPEN) {
        peer.send(msgStr);
      }
    }
  }

  addAddress(address: string): void {
    this.allAddresses.add(address);
  }

  getSystemInfo(): {
    nodeId: string;
    chainLength: number;
    pendingTransactions: number;
    peerCount: number;
    balance: number;
  } {
    return {
      nodeId: this.nodeId.slice(0, 8),
      chainLength: this.blockchain.chain.length,
      pendingTransactions: this.blockchain.pendingTransactions.length,
      peerCount: this.peers.size,
      balance: this.blockchain.getBalance(this.nodeId),
    };
  }

  stopServer(): void {
    if (this.server) {
      this.server.close();
      console.log(`[${this.nodeId.slice(0, 8)}] Server stopped`);
    }
  }
}
