import { ethers } from 'ethers';

const RPC_URL = process.env.HARDHAT_RPC_URL || 'http://127.0.0.1:8545';
const API_URL = process.env.FRAUD_API_URL || 'http://127.0.0.1:3000';
const DEMO_BALANCE_ETH = 0.075;

const HARDHAT_PRIVATE_KEY =
  process.env.HARDHAT_DEMO_PRIVATE_KEY ||
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

const RECIPIENTS = [
  '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
];

async function recordTransaction(
  tx: ethers.TransactionResponse,
  valueEth: string,
  label: string,
): Promise<{
  fraudReport: {
    doubleSpendingCount: number;
    washTradingCount: number;
    blacklistedTransactionCount: number;
    details: unknown;
  };
}> {
  const receipt = await tx.wait();

  const response = await fetch(`${API_URL}/api/evm/record`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      valueEth,
      nonce: tx.nonce,
      blockNumber: receipt?.blockNumber,
      status: receipt?.status === 1 ? 'mined' : 'failed',
      demoBalanceEth: DEMO_BALANCE_ETH,
      label,
    }),
  });

  if (!response.ok) {
    throw new Error(`Fraud API rejected ${tx.hash}: ${await response.text()}`);
  }

  return response.json() as Promise<{
    fraudReport: {
      doubleSpendingCount: number;
      washTradingCount: number;
      blacklistedTransactionCount: number;
      details: unknown;
    };
  }>;
}

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(HARDHAT_PRIVATE_KEY, provider);

  const network = await provider.getNetwork();
  console.log(`Connected to Hardhat chain ${network.chainId}`);
  console.log(`Demo wallet: ${wallet.address}`);
  console.log(`Fraud demo balance: ${DEMO_BALANCE_ETH} ETH`);

  const first = await wallet.sendTransaction({
    to: RECIPIENTS[0],
    value: ethers.parseEther('0.05'),
  });
  console.log(`Sent first dummy tx: ${first.hash}`);
  await recordTransaction(first, '0.05', 'first dummy spend');

  const second = await wallet.sendTransaction({
    to: RECIPIENTS[1],
    value: ethers.parseEther('0.05'),
  });
  console.log(`Sent second dummy tx: ${second.hash}`);
  const report = await recordTransaction(second, '0.05', 'double-spend demo');

  console.log('\nFraud report after demo:');
  console.log(JSON.stringify(report.fraudReport, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
