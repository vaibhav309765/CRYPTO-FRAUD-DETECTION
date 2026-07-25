/**
 * Main entry point for running the multi-node blockchain network
 * This is the primary command: npm run network
 */

import { NetworkLauncher } from './network/launcher';

// Network configuration
const config = {
  nodeCount: 5,      // Number of blockchain nodes
  startPort: 8765,   // Starting WebSocket port (nodes will use 8765, 8766, 8767, etc.)
};

console.log('\n╔════════════════════════════════════════════════════════╗');
console.log('║     BLOCKCHAIN FRAUD DETECTION NETWORK                 ║');
console.log('║           Multi-Node P2P Network Launcher              ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

// Launch the network
const launcher = new NetworkLauncher(config);
launcher.launchNetwork();

// Graceful shutdown handler
process.on('SIGINT', () => {
  launcher.stopNetwork();
});
