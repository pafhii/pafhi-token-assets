import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { mintTo, getMint, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { RPC_URL, loadKeypair, readDeployment, toBaseUnits, formatUnits } from './config.js';

const rl = readline.createInterface({ input, output });
try {
  const d = readDeployment();
  if (d.network !== 'devnet') throw new Error('Скрипт разрешает выпуск только в Devnet.');
  const payer = Keypair.fromSecretKey(Uint8Array.from(loadKeypair()));
  if (payer.publicKey.toBase58() !== d.mintAuthority) throw new Error('Текущий кошелёк не является mint authority этого токена.');
  const connection = new Connection(RPC_URL, 'confirmed');
  const balance = await connection.getBalance(payer.publicKey, 'confirmed');
  if (balance < 0.01 * LAMPORTS_PER_SOL) throw new Error('Недостаточно Devnet SOL для комиссии.');

  const mint = new PublicKey(d.mintAddress);
  const destination = new PublicKey(d.tokenAccount);
  const mintState = await getMint(connection, mint, 'confirmed', TOKEN_PROGRAM_ID);
  console.log(`Текущая эмиссия: ${formatUnits(mintState.supply, d.decimals)} ${d.symbol}`);
  const amountText = await rl.question('Сколько дополнительных PAFHI выпустить на казначейский кошелёк? ');
  const rawAmount = toBaseUnits(amountText.trim(), d.decimals);
  if (rawAmount <= 0n) throw new Error('Количество должно быть больше нуля.');
  const answer = await rl.question(`Подтверди выпуск ${amountText.trim()} PAFHI в Devnet (yes/no): `);
  if (answer.trim().toLowerCase() !== 'yes') {
    console.log('Отменено.');
  } else {
    const signature = await mintTo(connection, payer, mint, destination, payer, rawAmount, [], { commitment: 'confirmed' }, TOKEN_PROGRAM_ID);
    console.log(`Выпущено ${amountText.trim()} PAFHI.`);
    console.log(`Транзакция: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
  }
} catch (error) {
  console.error('Mint-more failed:', error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
