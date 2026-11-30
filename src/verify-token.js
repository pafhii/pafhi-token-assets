import { Connection, PublicKey } from '@solana/web3.js';
import { getMint, getAccount, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { RPC_URL, readDeployment, formatUnits } from './config.js';

try {
  const d = readDeployment();
  if (d.network !== 'devnet') throw new Error('В deployment указан не Devnet. Отказ от проверки в неожиданной сети.');
  const connection = new Connection(RPC_URL, 'confirmed');
  const mintAddress = new PublicKey(d.mintAddress);
  const mint = await getMint(connection, mintAddress, 'confirmed', TOKEN_PROGRAM_ID);
  const account = await getAccount(connection, new PublicKey(d.tokenAccount), 'confirmed', TOKEN_PROGRAM_ID);

  console.log('\n=== PAFHI TOKEN VERIFICATION ===');
  console.log(`Network: ${d.network}`);
  console.log(`Mint: ${d.mintAddress}`);
  console.log(`Token account: ${d.tokenAccount}`);
  console.log(`Total supply: ${formatUnits(mint.supply, mint.decimals)} ${d.symbol}`);
  console.log(`Treasury balance: ${formatUnits(account.amount, mint.decimals)} ${d.symbol}`);
  console.log(`Decimals: ${mint.decimals}`);
  console.log(`Mint authority: ${mint.mintAuthority?.toBase58() ?? 'none'}`);
  console.log(`Freeze authority: ${mint.freezeAuthority?.toBase58() ?? 'none'}`);
  console.log(`Explorer: https://explorer.solana.com/address/${d.mintAddress}?cluster=devnet`);

  if (mint.mintAuthority?.toBase58() !== d.ownerWallet) {
    throw new Error('Внимание: mint authority не совпадает с ownerWallet в deployment.');
  }
  console.log('\nПроверка завершена. Mint authority сохранён за проектным кошельком.');
} catch (error) {
  console.error('Verification failed:', error.message);
  process.exitCode = 1;
}
