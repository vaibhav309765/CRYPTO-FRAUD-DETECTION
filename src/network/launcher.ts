import { BlockchainNode } from './node';
import chalk from 'chalk';

interface NetworkConfig {
  nodeCount: number;
  startPort: number;
}

export class NetworkLauncher {
  private nodes: BlockchainNode[] = [];
  private config: NetworkConfig;

  constructor(config: NetworkConfig) {
    this.config = config;
  }

  async launchNetwork(): Promise<void> {
    console.log(chalk.bold.green(`\n🚀 Launching Blockchain Network\n`));
    console.log(chalk.blue(`Nodes: ${this.config.nodeCount}`));
    console.log(chalk.blue(`Starting Port: ${this.config.startPort}\n`));

    // Create nodes
    for (let i = 0; i < this.config.nodeCount; i++) {
      const port = this.config.startPort + i;
      const node = new BlockchainNode(port);
      node.startServer();
      this.nodes.push(node);

      console.log(chalk.cyan(`✓ Node ${i + 1} initialized`));
      console.log(`  Port: ${chalk.yellow(port)}`);
      console.log(`  ID: ${chalk.gray(node.nodeId.slice(0, 12))}\n`);
    }

    // Connect nodes to form network
    console.log(chalk.blue('⚙️  Connecting nodes...\n'));
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const peerUrl = `ws://localhost:${this.config.startPort + j}`;
        const connected = await this.nodes[i].connectToPeer(peerUrl);
        if (connected) {
          console.log(
            chalk.green(
              `✓ Node ${i + 1} <-> Node ${j + 1} connected`,
            ),
          );
        }
      }
    }

    console.log(chalk.bold.green(`\n✅ Network Ready!\n`));
    this.printNetworkStatus();

    // Print status every 15 seconds
    setInterval(() => {
      this.printNetworkStatus();
    }, 15000);
  }

  private printNetworkStatus(): void {
    console.clear();
    console.log(chalk.bold.cyan('╔════ BLOCKCHAIN NETWORK STATUS ════╗\n'));

    let totalTransactions = 0;
    let totalPeers = 0;

    this.nodes.forEach((node, index) => {
      const info = node.getSystemInfo();
      totalTransactions += info.pendingTransactions;
      totalPeers += info.peerCount;

      const nodeDisplay =
        index === 0
          ? chalk.bold.yellow(`⚡ Node ${index + 1} (Primary)`)
          : chalk.yellow(`📦 Node ${index + 1}`);

      console.log(nodeDisplay);
      console.log(`   ID: ${chalk.gray(info.nodeId)}`);
      console.log(`   Blocks: ${chalk.cyan(info.chainLength)}`);
      console.log(`   Pending: ${chalk.yellow(info.pendingTransactions)}`);
      console.log(`   Peers: ${chalk.magenta(info.peerCount)}`);
      console.log(`   Balance: ${chalk.green(info.balance + ' tokens')}\n`);
    });

    console.log(chalk.blue('────────────────────────────────'));
    console.log(`Total Pending Transactions: ${chalk.yellow(totalTransactions)}`);
    console.log(`Network Connections: ${chalk.magenta(totalPeers)}`);
    console.log(chalk.blue('⏰ Timestamp: ' + new Date().toLocaleTimeString()));
    console.log(chalk.blue('║ (Running... Press Ctrl+C to stop) ║\n'));
  }

  stopNetwork(): void {
    console.log(chalk.red('\n\n🛑 Shutting down network...\n'));
    this.nodes.forEach((node) => {
      node.stopServer();
    });
    console.log(chalk.green('✓ Network stopped\n'));
    process.exit(0);
  }
}

// Main execution
const config: NetworkConfig = {
  nodeCount: 5,
  startPort: process.env.START_PORT ? parseInt(process.env.START_PORT) : 9000,
};

const launcher = new NetworkLauncher(config);
launcher.launchNetwork();

// Handle graceful shutdown
process.on('SIGINT', () => {
  launcher.stopNetwork();
});
