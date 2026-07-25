# Blockchain Fraud Detection Network - API Reference

## Base URL
```
http://localhost:3000
```

## Endpoints

### 1. System Information

#### Get System Status
```
GET /api/system
```

**Response:**
```json
{
  "nodeId": "abc123de",
  "chainLength": 10,
  "pendingTransactions": 2,
  "peerCount": 4,
  "balance": 50
}
```

### 2. Blockchain

#### Get Full Blockchain
```
GET /api/blockchain
```

**Response:**
```json
{
  "length": 10,
  "blocks": [
    {
      "index": 0,
      "timestamp": 1234567890,
      "transactions": [],
      "previousHash": "0",
      "hash": "abc123...",
      "nonce": 0,
      "miner": "SYSTEM"
    }
  ]
}
```

#### Get Specific Block
```
GET /api/block/:index
```

**Parameters:**
- `index` - Block index (0-based)

**Response:**
```json
{
  "index": 5,
  "timestamp": 1234567890,
  "transactions": [...],
  "previousHash": "...",
  "hash": "...",
  "nonce": 12345,
  "miner": "alice"
}
```

### 3. Transactions

#### Create Transaction
```
POST /api/transaction
```

**Request Body:**
```json
{
  "from": "alice",
  "to": "bob",
  "amount": 50,
  "data": "optional metadata"
}
```

**Response:**
```json
{
  "success": true,
  "transaction": {
    "id": "uuid",
    "from": "alice",
    "to": "bob",
    "amount": 50,
    "timestamp": 1234567890,
    "nonce": 0
  },
  "anomalyDetected": false,
  "anomalyScore": 0.25,
  "anomalyReasons": []
}
```

#### Get Pending Transactions
```
GET /api/pending-transactions
```

**Response:**
```json
{
  "count": 3,
  "transactions": [...]
}
```

#### Get Address Transactions
```
GET /api/address/:address/transactions
```

**Response:**
```json
{
  "address": "alice",
  "transactions": 15,
  "data": [...]
}
```

### 4. Mining

#### Mine Block
```
POST /api/mine
```

**Request Body:**
```json
{
  "minerAddress": "alice"
}
```

**Response:**
```json
{
  "success": true,
  "block": {
    "index": 8,
    "timestamp": 1234567890,
    "transactions": [...],
    "hash": "def456...",
    "miner": "alice"
  },
  "message": "Block #8 mined successfully"
}
```

### 5. Balances

#### Get Address Balance
```
GET /api/balance/:address
```

**Response:**
```json
{
  "address": "alice",
  "balance": 150
}
```

### 6. Fraud Detection

#### Generate Fraud Report
```
GET /api/fraud/report
```

**Response:**
```json
{
  "reportTime": "2024-04-16T10:30:00Z",
  "doubleSpendingCount": 0,
  "washTradingCount": 0,
  "blacklistedTransactionCount": 0,
  "details": {
    "doubleSpending": [],
    "washTrading": [],
    "blacklisted": []
  }
}
```

#### Get Blacklist
```
GET /api/fraud/blacklist
```

**Response:**
```json
{
  "count": 2,
  "addresses": ["fraudster1", "scammer"]
}
```

#### Add to Blacklist
```
POST /api/fraud/blacklist
```

**Request Body:**
```json
{
  "address": "fraudster"
}
```

**Response:**
```json
{
  "success": true,
  "message": "fraudster added to blacklist"
}
```

#### Remove from Blacklist
```
DELETE /api/fraud/blacklist/:address
```

**Response:**
```json
{
  "success": true,
  "message": "fraudster removed from blacklist"
}
```

### 7. Network Management

#### Get Connected Peers
```
GET /api/network/peers
```

**Response:**
```json
{
  "peerCount": 4,
  "peers": [
    {"connected": true},
    {"connected": true},
    {"connected": true},
    {"connected": true}
  ]
}
```

#### Connect to Peer
```
POST /api/network/peer
```

**Request Body:**
```json
{
  "peerUrl": "ws://localhost:8766"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Connected to ws://localhost:8766"
}
```

## cURL Examples

### Create a Transaction
```bash
curl -X POST http://localhost:3000/api/transaction \
  -H "Content-Type: application/json" \
  -d '{
    "from": "alice",
    "to": "bob",
    "amount": 50
  }'
```

### Mine a Block
```bash
curl -X POST http://localhost:3000/api/mine \
  -H "Content-Type: application/json" \
  -d '{"minerAddress": "alice"}'
```

### Get Balance
```bash
curl http://localhost:3000/api/balance/alice
```

### View Fraud Report
```bash
curl http://localhost:3000/api/fraud/report
```

### Add to Blacklist
```bash
curl -X POST http://localhost:3000/api/fraud/blacklist \
  -H "Content-Type: application/json" \
  -d '{"address": "fraudster"}'
```

### Get System Status
```bash
curl http://localhost:3000/api/system
```

### Get Full Blockchain
```bash
curl http://localhost:3000/api/blockchain
```

## Error Responses

### 400 Bad Request
```json
{
  "error": "Invalid transaction data"
}
```

### 403 Forbidden
```json
{
  "error": "Blacklisted address detected"
}
```

### 404 Not Found
```json
{
  "error": "Block not found"
}
```

### 500 Server Error
```json
{
  "error": "Internal server error"
}
```

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request |
| 403 | Forbidden (Blacklist violation) |
| 404 | Not Found |
| 500 | Server Error |

## Rate Limiting
Not currently implemented - all requests are processed immediately.

## Authentication
Not required for this local development version.

## WebSocket Events

When connected to a node via WebSocket, you'll receive events:

```json
{
  "type": "TRANSACTION",
  "nodeId": "abc123",
  "data": {...},
  "timestamp": 1234567890
}
```

Types: `TRANSACTION`, `BLOCK`, `SYNC`, `SYNC_REQUEST`, `PING`
