# Blockchain Fraud Detection Network

A local blockchain network built with Node.js and TypeScript for crypto fraud detection, featuring multi-node consensus, transaction validation, and advanced anomaly detection.

## Features

- **Blockchain Core**
  - Proof of Work consensus mechanism
  - Transaction management and validation
  - Block mining with configurable difficulty
  - Chain validation and integrity verification

- **Fraud Detection Engine**
  - Double-spending detection
  - Wash trading identification (circular transaction patterns)
  - Unusual pattern anomaly detection
  - Blacklist management (address filtering)
  - Suspicion scoring system

- **Network Features**
  - Multi-node peer-to-peer network (5-10 nodes)
  - WebSocket-based communication
  - Automatic block and transaction broadcasting
  - Chain synchronization between nodes
  - Peer discovery and connection management

- **API & CLI**
  - RESTful API for blockchain interaction
  - Command-line interface for network management
  - Transaction creation and mining
  - Real-time fraud monitoring

## Project Structure

```
BLOCK/
├── src/
│   ├── blockchain/          # Core blockchain implementation
│   │   └── blockchain.ts    # Block, transaction, and chain logic
│   ├── fraud-detection/     # Fraud detection engine
│   │   └── engine.ts        # Anomaly & pattern detection
│   ├── network/             # P2P network layer
│   │   ├── node.ts          # BlockchainNode class
│   │   └── launcher.ts      # Network launcher
│   ├── api/                 # REST API server
│   │   └── server.ts        # Express API endpoints
│   ├── cli/                 # Command-line interface
│   │   └── index.ts         # CLI commands
│   └── index.ts             # Main entry point
├── dist/                    # Compiled JavaScript
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run build

# Development mode with ts-node
npm run dev
```

## Usage

### Start a Single Node

```bash
# Start a blockchain node on port 8765
npm run cli node 8765
```

### Launch a Multi-Node Network

```bash
# Start a 5-node network
npm run network 5 8765

# This will:
# - Create 5 blockchain nodes on ports 8765-8769
# - Connect them in a mesh network
# - Display live network status
```

### REST API Server

```bash
# Start API server on port 3000
npm run api

# API will be available at http://localhost:3000
```

### CLI Commands

```bash
# Create a transaction
npm run cli transaction alice bob 50 8765

# Mine a block
npm run cli mine alice 8765

# Check address balance
npm run cli balance alice 8765

# Fraud detection
npm run cli blacklist:add fraudster 8765
npm run cli blacklist:list 8765
npm run cli fraud:report 8765
```

## API Endpoints

### System Information
- `GET /api/system` - Get node info
- `GET /api/blockchain` - Get full blockchain
- `GET /api/block/:index` - Get specific block

### Transactions
- `GET /api/pending-transactions` - List pending transactions
- `POST /api/transaction` - Create new transaction
- `POST /api/mine` - Mine new block
- `GET /api/balance/:address` - Get address balance
- `GET /api/address/:address/transactions` - Get address transactions

### Fraud Detection
- `GET /api/fraud/report` - Fraud detection report
- `GET /api/fraud/blacklist` - Get blacklisted addresses
- `POST /api/fraud/blacklist` - Add to blacklist
- `DELETE /api/fraud/blacklist/:address` - Remove from blacklist

### Network Management
- `GET /api/network/peers` - Get connected peers
- `POST /api/network/peer` - Connect to peer

## API Examples

### Create a Transaction

```bash
curl -X POST http://localhost:3000/api/transaction \
  -H "Content-Type: application/json" \
  -d '{
    "from": "alice",
    "to": "bob",
    "amount": 50,
    "data": "payment"
  }'
```

### Mine a Block

```bash
curl -X POST http://localhost:3000/api/mine \
  -H "Content-Type: application/json" \
  -d '{"minerAddress": "alice"}'
```

### Get Fraud Report

```bash
curl http://localhost:3000/api/fraud/report
```

### Add Address to Blacklist

```bash
curl -X POST http://localhost:3000/api/fraud/blacklist \
  -H "Content-Type: application/json" \
  -d '{"address": "fraudster"}'
```

## Fraud Detection Mechanisms

### 1. **Double-Spending Detection**
Prevents an address from spending more tokens than its available balance by tracking spending patterns.

### 2. **Wash Trading Detection**
Identifies circular transaction patterns (e.g., A → B → C → A) that indicate potential market manipulation.

### 3. **Anomaly Detection**
Scores transactions based on:
- Unusually large amounts (>5x average)
- Unusual transaction frequency
- Transactions at unusual hours (2-5 AM)
- New recipient addresses

### 4. **Blacklist Management**
Blocks all transactions involving blacklisted addresses.

## Network Architecture

```
┌─────────────┐
│  Node 1     │
│ Port 8765   │
└──────┬──────┘
       │
    ┌──┼──┐
   ┌┴──┴──┴┐
   │       │
┌──▼──┐ ┌──▼──┐
│Node2 │ │Node3 │
│8766  │ │8767  │
└──────┘ └──────┘
   │       │
   │   ┌───┼────┐
   │   │   │    │
 ┌─▼─┐│┌──▼─┐ ┌▼──┐
 │N4 ││ │N5  │ │N.. │
 │868││ │8769│ └────┘
 └───┘└─────┘
```

**Features:**
- Automatic peer discovery
- WebSocket-based messaging
- Block and transaction broadcasting
- Chain synchronization
- Graceful connection handling

## Development

### Build

```bash
npm run build
```

### Run in Development Mode

```bash
npm run dev
```

### Run Tests

```bash
npm test
```

## Configuration

### Blockchain Parameters

```typescript
// In src/blockchain/blockchain.ts
difficulty: number = 2;        // Mining difficulty
miningReward: number = 10;     // Reward per block
```

### Fraud Detection Thresholds

```typescript
// In src/fraud-detection/engine.ts
anomalyThreshold: number = 0.6;  // Anomaly score threshold
```

### Network Configuration

```typescript
// In src/network/launcher.ts
const config: NetworkConfig = {
  nodeCount: 5,        // Number of nodes
  startPort: 8765,     // Starting port
};
```

## Performance Notes

- Proof of Work difficulty set to 2 for fast mining
- Each node stores full chain copy (no sharding)
- WebSocket allows real-time synchronization
- Broadcasting to all peers ensures consistency

## Troubleshooting

### Port Already in Use
Change the port numbers in the configuration:
```typescript
const apiConfig = {
  port: 3001,     // Different port
  nodePort: 9765, // Different port
};
```

### WebSocket Connection Errors
Ensure firewall allows WebSocket connections on the specified ports.

### Memory Issues with Large Chains
For production, consider implementing:
- State channels
- Rollups
- Pruning of old blocks

## License

MIT

## Future Enhancements

- [ ] Proof of Stake consensus
- [ ] Smart contracts support
- [ ] Database persistence
- [ ] Web UI dashboard
- [ ] Advanced ML fraud detection
- [ ] Historical data export
- [ ] Transaction fees
- [ ] Account nonce validation
