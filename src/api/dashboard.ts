export const dashboardHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MetaMask Hardhat Fraud Demo</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Arial, Helvetica, sans-serif;
      color: #182026;
      background: #f4f7f2;
    }
    header {
      background: #17473f;
      color: #ffffff;
      padding: 28px 20px;
    }
    main {
      width: min(1120px, calc(100% - 32px));
      margin: 24px auto 48px;
    }
    h1, h2, h3, p { margin-top: 0; }
    h1 { font-size: 32px; margin-bottom: 8px; }
    h2 { font-size: 20px; margin-bottom: 14px; }
    h3 { font-size: 16px; margin-bottom: 8px; }
    p { line-height: 1.5; }
    .header-inner {
      width: min(1120px, calc(100% - 32px));
      margin: 0 auto;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
    }
    .wide { grid-column: 1 / -1; }
    .panel {
      background: #ffffff;
      border: 1px solid #d7dfd2;
      border-radius: 8px;
      padding: 18px;
      box-shadow: 0 8px 20px rgba(24, 32, 38, 0.08);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 14px 0;
    }
    button {
      border: 0;
      border-radius: 6px;
      background: #1f7a68;
      color: #ffffff;
      cursor: pointer;
      font-size: 14px;
      font-weight: 700;
      padding: 10px 14px;
    }
    button.secondary { background: #56646b; }
    button.warning { background: #b4432d; }
    button:disabled {
      background: #94a09a;
      cursor: not-allowed;
    }
    input {
      width: 100%;
      border: 1px solid #c8d2c2;
      border-radius: 6px;
      font-size: 14px;
      padding: 10px;
      margin: 6px 0 12px;
    }
    label {
      color: #4b585e;
      display: block;
      font-size: 13px;
      font-weight: 700;
    }
    code, pre {
      background: #eef2ea;
      border-radius: 6px;
      color: #253034;
      font-family: Consolas, monospace;
      font-size: 13px;
    }
    code { padding: 2px 5px; }
    pre {
      overflow: auto;
      padding: 12px;
      white-space: pre-wrap;
    }
    .stat {
      align-items: center;
      border-bottom: 1px solid #edf0ea;
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
    }
    .stat:last-child { border-bottom: 0; }
    .stat span:last-child {
      color: #1f7a68;
      font-weight: 700;
      overflow-wrap: anywhere;
      text-align: right;
    }
    .notice {
      background: #fff8df;
      border: 1px solid #e4cf74;
      border-radius: 8px;
      padding: 12px;
    }
    .danger {
      background: #fff0ec;
      border-color: #e0a091;
    }
    .tx-list {
      display: grid;
      gap: 10px;
      max-height: 360px;
      overflow: auto;
    }
    .tx-item {
      border: 1px solid #d7dfd2;
      border-left: 4px solid #1f7a68;
      border-radius: 6px;
      padding: 10px;
    }
    .tx-item.flagged { border-left-color: #b4432d; }
    @media (max-width: 760px) {
      .grid { grid-template-columns: 1fr; }
      h1 { font-size: 26px; }
    }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <h1>MetaMask + Hardhat Fraud Demo</h1>
      <p>Send local dummy ETH transactions, record them in the fraud layer, and watch overspending get flagged.</p>
    </div>
  </header>

  <main class="grid">
    <section class="panel">
      <h2>Wallet</h2>
      <p id="wallet-status">MetaMask is not connected.</p>
      <p id="wallet-error" style="color:#b4432d; font-weight:700;"></p>
      <div class="actions">
        <button onclick="connectWallet()">Connect MetaMask</button>
        <button class="secondary" onclick="addHardhatNetwork()">Add Hardhat Network</button>
      </div>
      <div class="notice">
        <h3>Local chain setup</h3>
        <p>Run <code>npm run hardhat:node</code>, then import Hardhat account #0 into MetaMask for dummy funds.</p>
        <pre>Private key:
0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Network:
RPC http://127.0.0.1:8545
Chain ID 31337
Currency ETH</pre>
      </div>
    </section>

    <section class="panel">
      <h2>Dummy Transactions</h2>
      <label for="recipient">Recipient</label>
      <input id="recipient" value="0x70997970C51812dc3A010C7d01b50e0d17dc79C8">
      <label for="amount">Amount in ETH</label>
      <input id="amount" value="0.01">
      <div class="actions">
        <button onclick="sendSingleTransaction()">Send Normal Dummy TX</button>
        <button class="warning" onclick="sendDoubleSpendDemo()">Send Double-Spend Demo</button>
        <button class="warning" onclick="runBlacklistDemo()">Show Blacklisted Fraud</button>
        <button class="warning" onclick="runWashTradingDemo()">Show Wash-Trading Fraud</button>
      </div>
      <div class="notice danger">
        <p>The buttons create different fraud signals: overspending, a blacklisted sender, and circular wash-trading transfers.</p>
      </div>
    </section>

    <section class="panel">
      <h2>System</h2>
      <div id="system-info">Loading...</div>
      <div class="actions">
        <button class="secondary" onclick="refreshData()">Refresh</button>
      </div>
    </section>

    <section class="panel">
      <h2>Fraud</h2>
      <div id="fraud-info">Loading...</div>
    </section>

    <section class="panel wide">
      <h2>Recorded Transactions</h2>
      <div id="tx-list" class="tx-list">Loading...</div>
    </section>
  </main>

  <script>
    const HARDHAT_CHAIN_ID = '0x7a69';
    const DEMO_BALANCE_ETH = 0.075;
    let selectedAccount = null;

    function showWalletError(error) {
      const message = error?.message || String(error || '');
      document.getElementById('wallet-error').textContent = message;
      console.error(error);
    }

    function clearWalletError() {
      document.getElementById('wallet-error').textContent = '';
    }

    function hasMetaMask() {
      return typeof window.ethereum !== 'undefined';
    }

    function ethToWeiHex(value) {
      const [whole, fraction = ''] = String(value).split('.');
      const paddedFraction = (fraction + '0'.repeat(18)).slice(0, 18);
      const wei = BigInt(whole || '0') * 10n ** 18n + BigInt(paddedFraction || '0');
      return '0x' + wei.toString(16);
    }

    async function connectWallet() {
      try {
        clearWalletError();
        if (!hasMetaMask()) {
          document.getElementById('wallet-status').textContent = 'MetaMask was not found in this browser.';
          showWalletError('Install MetaMask, enable the extension for this site, then refresh the page.');
          return;
        }

        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        selectedAccount = accounts[0];
        document.getElementById('wallet-status').textContent = 'Connected: ' + selectedAccount;
      } catch (error) {
        showWalletError(error);
      }
    }

    async function addHardhatNetwork() {
      try {
        clearWalletError();
        if (!hasMetaMask()) {
          showWalletError('MetaMask was not found in this browser.');
          return;
        }

        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: HARDHAT_CHAIN_ID,
            chainName: 'Hardhat Localhost',
            rpcUrls: ['http://127.0.0.1:8545'],
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          }],
        });
      } catch (error) {
        showWalletError(error);
      }
    }

    async function ensureHardhatChain() {
      if (!selectedAccount) await connectWallet();
      if (!selectedAccount) throw new Error('Connect MetaMask before sending a transaction.');

      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (chainId !== HARDHAT_CHAIN_ID) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: HARDHAT_CHAIN_ID }],
          });
        } catch (error) {
          if (error?.code === 4902) {
            await addHardhatNetwork();
            await window.ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: HARDHAT_CHAIN_ID }],
            });
            return;
          }

          throw error;
        }
      }
    }

    async function recordEvmTx(hash, from, to, valueEth, label) {
      const receipt = await waitForReceipt(hash);
      const chainTx = await window.ethereum.request({
        method: 'eth_getTransactionByHash',
        params: [hash],
      });
      const response = await fetch('/api/evm/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hash,
          from,
          to,
          valueEth,
          nonce: Number.parseInt(chainTx?.nonce || '0', 16),
          blockNumber: Number.parseInt(receipt.blockNumber || '0', 16),
          status: receipt.status === '0x1' ? 'mined' : 'failed',
          demoBalanceEth: DEMO_BALANCE_ETH,
          label,
        }),
      });

      if (!response.ok) throw new Error(await response.text());
      await refreshData();
      return response.json();
    }

    async function waitForReceipt(hash) {
      for (let i = 0; i < 30; i++) {
        const receipt = await window.ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [hash],
        });
        if (receipt) return receipt;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      return { status: '0x0', blockNumber: '0x0', transactionIndex: '0x0' };
    }

    async function sendTx(to, valueEth, label) {
      await ensureHardhatChain();
      const hash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: selectedAccount,
          to,
          value: ethToWeiHex(valueEth),
        }],
      });

      return recordEvmTx(hash, selectedAccount, to, Number(valueEth), label);
    }

    async function sendSingleTransaction() {
      try {
        clearWalletError();
        const to = document.getElementById('recipient').value.trim();
        const amount = document.getElementById('amount').value.trim();
        await sendTx(to, amount, 'normal dummy spend');
      } catch (error) {
        showWalletError(error);
      }
    }

    async function sendDoubleSpendDemo() {
      try {
        clearWalletError();
        const firstTo = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
        const secondTo = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC';
        await sendTx(firstTo, '0.05', 'first dummy spend');
        await sendTx(secondTo, '0.05', 'double-spend demo');
      } catch (error) {
        showWalletError(error);
      }
    }

    async function runFraudDemo(endpoint) {
      clearWalletError();
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (!response.ok) throw new Error(await response.text());
      await refreshData();
      return response.json();
    }

    async function runBlacklistDemo() {
      try {
        await runFraudDemo('/api/fraud/demo-blacklist');
      } catch (error) {
        showWalletError(error);
      }
    }

    async function runWashTradingDemo() {
      try {
        await runFraudDemo('/api/fraud/demo-wash-trading');
      } catch (error) {
        showWalletError(error);
      }
    }

    function renderStats(target, rows) {
      document.getElementById(target).innerHTML = rows.map(([label, value]) => (
        '<div class="stat"><span>' + label + '</span><span>' + value + '</span></div>'
      )).join('');
    }

    async function refreshData() {
      const systemRes = await fetch('/api/system');
      const systemData = await systemRes.json();
      renderStats('system-info', [
        ['Node ID', systemData.nodeId],
        ['Blocks', systemData.chainLength],
        ['Recorded pending TX', systemData.pendingTransactions],
        ['Peers', systemData.peerCount],
      ]);

      const fraudRes = await fetch('/api/fraud/report');
      const fraudData = await fraudRes.json();
      renderStats('fraud-info', [
        ['Double spending', fraudData.doubleSpendingCount],
        ['Wash trading', fraudData.washTradingCount],
        ['Blacklisted TX', fraudData.blacklistedTransactionCount],
      ]);

      const pendingRes = await fetch('/api/pending-transactions');
      const pendingData = await pendingRes.json();
      const doubleSpendIds = new Set(fraudData.details.doubleSpending.map((tx) => tx.id));
      const washTradingIds = new Set(fraudData.details.washTrading.map((tx) => tx.id));
      const blacklistedIds = new Set(fraudData.details.blacklisted.map((tx) => tx.id));
      document.getElementById('tx-list').innerHTML = pendingData.transactions.length
        ? pendingData.transactions.slice().reverse().map((tx) => {
            const labels = [];
            if (doubleSpendIds.has(tx.id)) labels.push('Double spending');
            if (washTradingIds.has(tx.id)) labels.push('Wash trading');
            if (blacklistedIds.has(tx.id)) labels.push('Blacklisted wallet');
            const flagged = labels.length > 0;
            return '<div class="tx-item ' + (flagged ? 'flagged' : '') + '">' +
              '<strong>' + (flagged ? labels.join(' + ') : 'Recorded spend') + '</strong><br>' +
              'Scenario: ' + (tx.data?.label || tx.data?.source || 'manual transaction') + '<br>' +
              'From: ' + tx.from + '<br>' +
              'To: ' + tx.to + '<br>' +
              'Amount: ' + tx.amount + ' ETH<br>' +
              'ID: ' + tx.id +
            '</div>';
          }).join('')
        : 'No transactions recorded yet.';
    }

    if (hasMetaMask()) {
      window.ethereum.on('accountsChanged', (accounts) => {
        selectedAccount = accounts[0] || null;
        document.getElementById('wallet-status').textContent = selectedAccount
          ? 'Connected: ' + selectedAccount
          : 'MetaMask is not connected.';
      });
    }

    refreshData();
    setInterval(refreshData, 5000);
  </script>
</body>
</html>
`;
