import { publicKey } from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { fetchDigitalAsset, mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata';
import { RPC_URL, readDeployment } from './config.js';

try {
  const deployment = readDeployment();
  if (deployment.network !== 'devnet') throw new Error('Отказ: deployment не помечен как Devnet.');

  const umi = createUmi(RPC_URL).use(mplTokenMetadata());
  const asset = await fetchDigitalAsset(umi, publicKey(deployment.mintAddress));
  const metadata = asset.metadata;

  console.log('\n=== PAFHI · METADATA VERIFICATION ===');
  console.log(`Network: ${deployment.network}`);
  console.log(`Mint: ${deployment.mintAddress}`);
  console.log(`Name: ${metadata.name}`);
  console.log(`Symbol: ${metadata.symbol}`);
  console.log(`URI: ${metadata.uri}`);
  console.log(`Update authority: ${metadata.updateAuthority}`);
  console.log(`Metadata PDA: ${deployment.metadataAddress ?? 'read from chain'}`);
  console.log(`Explorer: https://explorer.solana.com/address/${deployment.mintAddress}?cluster=devnet`);

  if (metadata.name.trim() !== 'PAFHI' || metadata.symbol.trim() !== 'PAFHI') {
    throw new Error('Имя или тикер в Metaplex metadata не совпадает с PAFHI.');
  }
  console.log('\n<SUCCESS> On-chain Metaplex metadata is readable.');
} catch (error) {
  console.error('Metadata verification failed:', error.message);
  process.exitCode = 1;
}
