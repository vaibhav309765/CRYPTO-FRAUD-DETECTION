# MetaMask + Hardhat Fraud Demo

This project can now record dummy ETH transactions from a local Hardhat chain and show fraud signals in the dashboard.

## 1. Start Hardhat

```powershell
npm run hardhat:node
```

Hardhat will expose a local RPC endpoint at:

```text
http://127.0.0.1:8545
```

Use chain ID:

```text
31337
```

## 2. Start the fraud API

Open a second terminal:

```powershell
npm run dev
```

Then open:

```text
http://localhost:3000
```

## 3. Connect MetaMask

Add this local network in MetaMask:

```text
Network name: Hardhat Localhost
RPC URL: http://127.0.0.1:8545
Chain ID: 31337
Currency symbol: ETH
```

Import Hardhat account #0 for dummy funds:

```text
0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

This private key is public Hardhat test data. Do not use it outside local development.

## 4. Run the double-spend demo

In the dashboard, click:

```text
Connect MetaMask
Send Double-Spend Demo
```

The dashboard sends two local ETH transactions:

```text
0.05 ETH
0.05 ETH
```

The fraud layer gives the wallet a demo balance of `0.075 ETH`, so the second spend is flagged as double spending or overspending even though Hardhat correctly mines both local transactions.

## Optional CLI Demo

With both Hardhat and the fraud API running:

```powershell
npm run demo:evm
```

This sends the same dummy transaction sequence through ethers and records it in the API.
