import fs from 'node:fs';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getMint,
  TOKEN_PROGRAM_ID
} from '@solana/spl-token';
import {
  RPC_URL, NETWORK, TOKEN_NAME, TOKEN_SYMBOL, DECIMALS,
  INITIAL_SUPPLY, KEYPAIR_PATH, DEPLOYMENT_PATH, loadKeypair, writeDeployment
} from './config.js';

const rl = readline.createInterface({ input, output });
const secret = loadKeypair();
const payer = Keypair.fromSecretKey(Uint8Array.from(secret));
const connection = new Connection(RPC_URL, 'confirmed');

try {
  if (fs.existsSync(DEPLOYMENT_PATH)) {
    throw new Error('Файл deployments/devnet.json уже существует. Чтобы не создать второй токен случайно, остановка. Сначала проверь существующий deployment.');
  }

  const balance = await connection.getBalance(payer.publicKey, 'confirmed');
  console.log('\n=== PAFHI · DEVNET DEPLOYMENT ===');
  console.log(`Network: ${NETWORK}`);
  console.log(`Wallet: ${payer.publicKey.toBase58()}`);
  console.log(`Balance: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);
  console.log(`Initial supply: ${INITIAL_SUPPLY.toString()} ${TOKEN_SYMBOL}`);
  console.log(`Decimals: ${DECIMALS}`);
  console.log('Token program: classic SPL Token Program (broad wallet/DEX compatibility)');
  console.log('Mint authority: project wallet (retained for controlled future issuance)');
  console.log('Freeze authority: none');

  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    throw new Error('Недостаточно Devnet SOL. Выполни npm run airdrop и повтори запуск.');
  }

  const answer = await rl.question('\nСоздать новый тестовый mint и выпустить 1 000 000 000 PAFHI на этот кошелёк? (yes/no): ');
  if (answer.trim().toLowerCase() !== 'yes') {
    console.log('Отменено. Никаких транзакций не отправлено.');
    process.exitCode = 0;
  } else {
    console.log('\n[1/3] Создаём mint...');
    const mint = await createMint(
      connection,
      payer,
      payer.publicKey,
      null,
      DECIMALS,
      undefined,
      { commitment: 'confirmed' },
      TOKEN_PROGRAM_ID
    );

    const deployment = {
      project: TOKEN_NAME,
      symbol: TOKEN_SYMBOL,
      network: NETWORK,
      rpcUrl: RPC_URL,
      tokenProgram: TOKEN_PROGRAM_ID.toBase58(),
      tokenProgramLabel: 'SPL Token Program',
      mintAddress: mint.toBase58(),
      ownerWallet: payer.publicKey.toBase58(),
      mintAuthority: payer.publicKey.toBase58(),
      freezeAuthority: null,
      decimals: DECIMALS,
      initialSupply: INITIAL_SUPPLY.toString(),
      tokenAccount: null,
      initialMintSignature: null,
      createdAt: new Date().toISOString(),
      metadataStatus: 'not_initialized',
      notes: 'Devnet test token only. Mint authority is retained by the project wallet.'
    };
    writeDeployment(deployment);
    console.log(`Mint создан: ${mint.toBase58()}`);

    console.log('\n[2/3] Создаём associated token account...');
    const tokenAccount = await getOrCreateAssociatedTokenAccount(
      connection, payer, mint, payer.publicKey, false, 'confirmed', undefined, TOKEN_PROGRAM_ID
    );
    deployment.tokenAccount = tokenAccount.address.toBase58();
    writeDeployment(deployment);
    console.log(`Token account: ${tokenAccount.address.toBase58()}`);

    console.log('\n[3/3] Выпускаем первоначальный объём...');
    const rawAmount = INITIAL_SUPPLY * (10n ** BigInt(DECIMALS));
    const signature = await mintTo(
      connection,
      payer,
      mint,
      tokenAccount.address,
      payer,
      rawAmount,
      [],
      { commitment: 'confirmed' },
      TOKEN_PROGRAM_ID
    );

    deployment.initialMintSignature = signature;
    deployment.status = 'created';
    writeDeployment(deployment);

    const mintState = await getMint(connection, mint, 'confirmed', TOKEN_PROGRAM_ID);
    console.log('\n<SUCCESS> PAFHI DEVNET TOKEN CREATED');
    console.log(`Mint address: ${mint.toBase58()}`);
    console.log(`Supply: ${(Number(mintState.supply) / (10 ** DECIMALS)).toLocaleString('en-US')} ${TOKEN_SYMBOL}`);
    console.log(`Mint authority: ${mintState.mintAuthority?.toBase58() ?? 'none'}`);
    console.log(`Explorer: https://explorer.solana.com/address/${mint.toBase58()}?cluster=devnet`);
    console.log(`Mint transaction: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
    console.log(`Deployment saved: ${DEPLOYMENT_PATH}`);
  }
} catch (error) {
  console.error('\nDeployment failed:', error.message);
  console.error('Если mint уже создался, его адрес мог сохраниться в deployments/devnet.json. Проверь файл перед повторным запуском.');
  process.exitCode = 1;
} finally {
  rl.close();
}
