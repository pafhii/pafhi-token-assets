import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { RPC_URL, KEYPAIR_PATH, loadKeypair } from './config.js';

const secret = loadKeypair();
const wallet = Keypair.fromSecretKey(Uint8Array.from(secret));
const connection = new Connection(RPC_URL, 'confirmed');
const rl = readline.createInterface({ input, output });

try {
  console.log(`Сеть: Solana Devnet\nКошелёк: ${wallet.publicKey.toBase58()}\nKeypair: ${KEYPAIR_PATH}`);
  const answer = await rl.question('Запросить 2 тестовых SOL из Devnet faucet? (yes/no): ');
  if (answer.trim().toLowerCase() !== 'yes') {
    console.log('Отменено.');
    process.exitCode = 0;
  } else {
    const signature = await connection.requestAirdrop(wallet.publicKey, 2 * LAMPORTS_PER_SOL);
    await connection.confirmTransaction(signature, 'confirmed');
    const balance = await connection.getBalance(wallet.publicKey, 'confirmed');
    console.log(`Готово. Баланс: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);
    console.log(`Транзакция: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
  }
} catch (error) {
  console.error('Не удалось получить тестовые SOL. Faucet может ограничивать частоту запросов.');
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
