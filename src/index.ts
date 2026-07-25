import { BlockchainAPI } from './api/server';

const apiPort = Number(process.env.API_PORT || 3000);
const nodePort = Number(process.env.NODE_PORT || 9999);

console.log('\n==========================================');
console.log('   BLOCKCHAIN - FRAUD DETECTION');
console.log('   Simple Single-Node Setup');
console.log('==========================================\n');

const api = new BlockchainAPI({
  port: apiPort,
  nodePort,
});

api.start();

console.log('\nREADY TO USE!\n');
console.log(`Dashboard:    http://localhost:${apiPort}`);
console.log(`API Endpoint: http://localhost:${apiPort}/api\n`);
console.log(`Next step: Open http://localhost:${apiPort} in your browser\n`);
