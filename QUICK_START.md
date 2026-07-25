# Quick Start Guide

## One-Command Startup

### Launch Full 5-Node Network with Live Monitoring

```bash
npm run network
```

This will:
- Create 5 blockchain nodes on ports 8765-8769
- Connect them in a mesh P2P network
- Display live real-time network status (updates every 15 seconds)
- Show block count, pending transactions, and peer connections for each node

**UI Display:**
```
╔════ BLOCKCHAIN NETWORK STATUS ════╗

⚡ Node 1 (Primary)
   ID: abc123def456
   Blocks: 1
   Pending: 0
   Peers: 4
   Balance: 0 tokens

📦 Node 2
   ID: xyz789uvw012
   Blocks: 1
   Pending: 0
   Peers: 4
   Balance: 0 tokens
   
[... 3 more nodes ...]
```

## Detailed Commands

### 1. Start REST API Server (on separate terminal)

```bash
npm run api
```
- API: http://localhost:3000
- WebSocket: ws://localhost:8765
- View docs: http://localhost:3000

### 2. Run CLI Commands (on another terminal)

Create transactions and interact with the network:

```bash
# Create a transaction
npm run cli transaction alice bob 50 8765

# Mine a block
npm run cli mine alice 8765

# Check balance
npm run cli balance alice 8765

# Run fraud detection report
npm run cli fraud:report 8765
```

### 3. Test with cURL

```bash
# Get system info
curl http://localhost:3000/api/system

# Create a transaction
curl -X POST http://localhost:3000/api/transaction \
  -H "Content-Type: application/json" \
  -d '{"from":"alice","to":"bob","amount":100}'

# Mine a block
curl -X POST http://localhost:3000/api/mine \
  -H "Content-Type: application/json" \
  -d '{"minerAddress":"alice"}'

# Get blockchain
curl http://localhost:3000/api/blockchain

# Fraud detection report
curl http://localhost:3000/api/fraud/report
```

## Project Structure

```
BLOCK/
├── src/
│   ├── blockchain/        # Core blockchain
│   ├── fraud-detection/   # Fraud detection engine
│   ├── network/           # P2P networking
│   ├── api/               # REST API
│   ├── cli/               # CLI interface
│   └── index.ts           # Main entry
├── dist/                  # Compiled JS
├── package.json
├── tsconfig.json
├── README.md              # Full documentation
└── QUICK_START.md         # This file
```

## Key Features

✅ **Blockchain Core**
- Proof of Work consensus
- Transaction management
- Chain validation

✅ **Fraud Detection**
- Double-spending prevention
- Wash trading detection
- Anomaly scoring
- Blacklist management

✅ **Multi-Node Network**
- 5+ nodes with WebSocket P2P
- Automatic synchronization
- Real-time block broadcasting
- Peer discovery

✅ **REST API**
- Full blockchain access
- Transaction creation
- Mining interface
- Fraud reporting

## Default Configuration

| Component | Port | URL |
|-----------|------|-----|
| API Server | 3000 | http://localhost:3000 |
| Node 1 | 8765 | ws://localhost:8765 |
| Node 2 | 8766 | ws://localhost:8766 |
| Node 3 | 8767 | ws://localhost:8767 |
| Node 4 | 8768 | ws://localhost:8768 |
| Node 5 | 8769 | ws://localhost:8769 |

## Common Workflows

### Workflow: Create and Mine Transactions

**Terminal 1 - Network:**
```bash
npm run network
```

**Terminal 2 - Transactions:**
```bash
# Create a transaction
npm run cli transaction alice bob 50 8765

# Mine the block
npm run cli mine alice 8765

# Check balance
npm run cli balance bob 8765
```

### Workflow: Test Fraud Detection

**Terminal 1 - Network:**
```bash
npm run network
```

**Terminal 2 - Fraud Testing:**
```bash
# Add address to blacklist
npm run cli blacklist:add fraudster 8765

# Try to create transaction from blacklisted address (will be rejected)
npm run cli transaction fraudster honest 100 8765

# View fraud report
npm run cli fraud:report 8765
```

### Workflow: API Development

**Terminal 1 - Network:**
```bash
npm run network
```

**Terminal 2 - API Server:**
```bash
npm run api
```

**Terminal 3 - Test API:**
```bash
# Make API requests
curl http://localhost:3000/api/system
curl -X POST http://localhost:3000/api/transaction -H "Content-Type: application/json" -d '{"from":"alice","to":"bob","amount":50}'
```

## Troubleshooting

### Port Already in Use
Change ports in `src/network/launcher.ts`:
```typescript
const config: NetworkConfig = {
  nodeCount: 5,
  startPort: 9000,  // Change this
};
```

### WebSocket Connection Issues
Ensure firewall allows TCP connections on network ports (8765+).

### Build Fails
```bash
# Clean and rebuild
rm -rf dist
npm run build
```

### Slow Performance
Reduce node count or increase mining difficulty adjustments in `src/blockchain/blockchain.ts`.

## Next Steps

1. Explore the [Full README](./README.md) for comprehensive API documentation
2. Check [Fraud Detection Details](./README.md#fraud-detection-mechanisms)
3. Review [Network Architecture](./README.md#network-architecture)
4. Modify configuration for your specific use case

## Support

For issues or questions:
- Check README.md for detailed documentation
- Review source code comments in src/ directory
- Check TypeScript types for interface definitions
