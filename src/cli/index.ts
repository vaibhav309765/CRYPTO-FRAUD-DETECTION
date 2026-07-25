import { Command } from 'commander';
import chalk from 'chalk';
import { BlockchainNode } from '../network/node';
import { v4 as uuidv4 } from 'uuid';

const program = new Command();

interface CLIOptions {
  port: number;
  mine?: string;
  debug?: boolean;
}

function createNode(port: number): BlockchainNode {
  const node = new BlockchainNode(port);
  node.startServer();
  return node;
}

function printNodeInfo(node: BlockchainNode): void {
  const info = node.getSystemInfo();
  console.log(chalk.blue('\n=== NODE INFORMATION ==='));
  console.log(`Node ID: ${chalk.yellow(info.nodeId)}`);
  console.log(`Chain Length: ${chalk.cyan(info.chainLength)}`);
  console.log(`Pending Transactions: ${chalk.cyan(info.pendingTransactions)}`);
  console.log(`Connected Peers: ${chalk.cyan(info.peerCount)}`);
  console.log(`Node Balance: ${chalk.green(info.balance)} tokens\n`);
}

program
  .name('blockchain-cli')
  .description('Local blockchain network CLI for fraud detection')
  .version('1.0.0');

// Standalone node command
program
  .command('node [port]')
  .description('Start a standalone blockchain node')
  .action((port?: string) => {
    const nodePort = port ? parseInt(port) : 8765;
    console.log(chalk.green(`Starting node on port ${nodePort}...`));

    const node = createNode(nodePort);
    printNodeInfo(node);

    console.log(chalk.blue('Type "help" for commands\n'));
  });

// Network launcher command
program
  .command('network <nodes> [startPort]')
  .description('Start a multi-node blockchain network')
  .action((nodesCount: string, startPort?: string) => {
    const nodes = parseInt(nodesCount);
    const port = startPort ? parseInt(startPort) : 8765;

    console.log(chalk.green(`\nLaunching ${nodes} blockchain nodes...\n`));

    const nodeInstances: BlockchainNode[] = [];

    for (let i = 0; i < nodes; i++) {
      const nodePort = port + i;
      const node = createNode(nodePort);
      nodeInstances.push(node);

      console.log(chalk.cyan(`✓ Node ${i + 1} started on port ${nodePort}`));
      console.log(`  Node ID: ${node.nodeId.slice(0, 8)}`);
    }

    // Connect nodes to each other
    console.log(chalk.blue('\nConnecting nodes...'));
    for (let i = 0; i < nodeInstances.length; i++) {
      for (let j = i + 1; j < nodeInstances.length; j++) {
        const peerUrl = `ws://localhost:${port + j}`;
        nodeInstances[i].connectToPeer(peerUrl);
      }
    }

    console.log(chalk.green(`\n✓ Network with ${nodes} nodes established\n`));

    // Print network info
    setInterval(() => {
      console.clear();
      console.log(chalk.bold.cyan('=== BLOCKCHAIN NETWORK STATUS ===\n'));

      nodeInstances.forEach((node, index) => {
        const info = node.getSystemInfo();
        console.log(
          chalk.yellow(`Node ${index + 1} (${info.nodeId}):`),
        );
        console.log(`  Chain: ${chalk.cyan(info.chainLength)} blocks`);
        console.log(`  Pending: ${chalk.cyan(info.pendingTransactions)} transactions`);
        console.log(`  Peers: ${chalk.cyan(info.peerCount)}`);
        console.log(`  Balance: ${chalk.green(info.balance)} tokens`);
        console.log();
      });

      console.log(chalk.gray('Network running... (updates every 10 seconds)'));
    }, 10000);
  });

// Transaction command
program
  .command('transaction <from> <to> <amount> <nodePort>')
  .description('Create a transaction on the network')
  .action((from: string, to: string, amountStr: string, nodePort: string) => {
    const node = new BlockchainNode(parseInt(nodePort));
    const amount = parseFloat(amountStr);

    if (isNaN(amount) || amount <= 0) {
      console.error(chalk.red('Invalid amount'));
      return;
    }

    const tx = {
      id: uuidv4(),
      from,
      to,
      amount,
      timestamp: Date.now(),
      nonce: 0,
    };

    node.blockchain.addTransaction(tx);
    console.log(chalk.green(`✓ Transaction created: ${tx.id.slice(0, 8)}`));
    console.log(`  From: ${from}`);
    console.log(`  To: ${to}`);
    console.log(`  Amount: ${amount} tokens\n`);
  });

// Mine command
program
  .command('mine <minerAddress> <nodePort>')
  .description('Mine a new block')
  .action((minerAddress: string, nodePort: string) => {
    const node = new BlockchainNode(parseInt(nodePort));
    console.log(chalk.blue('Mining block...'));

    const block = node.blockchain.minePendingTransactions(minerAddress);

    console.log(chalk.green(`\n✓ Block mined successfully!\n`));
    console.log(`Block Index: ${chalk.cyan(block.index)}`);
    console.log(`Miner: ${chalk.yellow(minerAddress)}`);
    console.log(`Transactions: ${chalk.cyan(block.transactions.length)}`);
    console.log(`Hash: ${chalk.gray(block.hash)}\n`);
  });

// Balance command
program
  .command('balance <address> <nodePort>')
  .description('Get balance of an address')
  .action((address: string, nodePort: string) => {
    const node = new BlockchainNode(parseInt(nodePort));
    const balance = node.blockchain.getBalance(address);

    console.log(chalk.blue(`\nBalance for ${address}:`));
    console.log(chalk.green(`${balance} tokens\n`));
  });

// Fraud detection commands
program
  .command('blacklist:add <address> <nodePort>')
  .description('Add an address to the fraud blacklist')
  .action((address: string, nodePort: string) => {
    const node = new BlockchainNode(parseInt(nodePort));
    node.fraudEngine.addToBlacklist(address);

    console.log(chalk.green(`✓ ${address} added to blacklist\n`));
  });

program
  .command('blacklist:list <nodePort>')
  .description('List all blacklisted addresses')
  .action((nodePort: string) => {
    const node = new BlockchainNode(parseInt(nodePort));
    const blacklist = node.fraudEngine.getBlacklist();

    console.log(chalk.blue('\n=== BLACKLISTED ADDRESSES ==='));
    if (blacklist.length === 0) {
      console.log(chalk.gray('No blacklisted addresses\n'));
    } else {
      blacklist.forEach((addr, i) => {
        console.log(`${i + 1}. ${chalk.red(addr)}`);
      });
      console.log();
    }
  });

program
  .command('fraud:report <nodePort>')
  .description('Generate a fraud detection report')
  .action((nodePort: string) => {
    const node = new BlockchainNode(parseInt(nodePort));
    const allTransactions = node.blockchain.chain.flatMap((b) => b.transactions);
    const report = node.fraudEngine.generateFraudReport(
      allTransactions,
      node.allAddresses,
    );

    console.log(chalk.blue('\n=== FRAUD DETECTION REPORT ===\n'));
    console.log(`Double Spending Attempts: ${chalk.red(report.doubleSpending.length)}`);
    console.log(`Wash Trading Detected: ${chalk.red(report.washTrading.length)}`);
    console.log(`Blacklisted Transactions: ${chalk.red(report.blacklisted.length)}\n`);
  });

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  program.outputHelp();
}
