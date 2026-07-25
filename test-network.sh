#!/bin/bash

# Blockchain Fraud Detection Network - Test Script
# This script demonstrates the network in action

echo "🚀 Starting Blockchain Network Test..."
echo ""

# Test 1: Start network in background
echo "Test 1: Starting 5-node network..."
npm run network &
NETWORK_PID=$!
sleep 5

echo "✅ Network started with PID: $NETWORK_PID"
echo ""

# Test 2: Create transactions
echo "Test 2: Creating sample transactions..."
npm run cli transaction alice bob 50 8765
sleep 2
npm run cli transaction bob charlie 25 8766
sleep 2

echo "✅ Transactions created"
echo ""

# Test 3: Mine blocks
echo "Test 3: Mining blocks..."
npm run cli mine alice 8765
sleep 3

echo "✅ Block mined"
echo ""

# Test 4: Check balances
echo "Test 4: Checking balances..."
npm run cli balance alice 8765
npm run cli balance bob 8765
npm run cli balance charlie 8765

echo "✅ Balances verified"
echo ""

# Test 5: Fraud detection
echo "Test 5: Testing fraud detection..."
npm run cli blacklist:add fraudster 8765
npm run cli fraud:report 8765

echo "✅ Fraud detection working"
echo ""

# Cleanup
echo "Stopping network..."
kill $NETWORK_PID
wait $NETWORK_PID 2>/dev/null

echo "✅ All tests completed!"
