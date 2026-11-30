import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { getMint, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import {
  createV1,
  mplTokenMetadata,
  TokenStandard,
} from '@metaplex-foundation/mpl-token-metadata';
import {
  keypairIdentity,
  percentAmount,
  publicKey,
} from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { base58 } from '@metaplex-foundation/umi/serializers';
import {
  RPC_URL,
  TOKEN_NAME,
  TOKEN_SYMBOL,
  loadKeypair,
  readDeployment,
  writeDeployment,
} from './config.js';

const EXPECTED_MINT = 'EteyB9SNALu537jNnBKNV8wpZbVwUrVsoR8MLxE1UNu7';
const METADATA_PROGRAM_ID = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');
const rl = readline.createInterface({ input, output });

function deriveMetadataPda(mintAddress) {
  const mint = new PublicKey(mintAddress);
  const [pda] = PublicKey.findProgramAddressSync(
    [Buffer.from('metadata'), METADATA_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    METADATA_PROGRAM_ID,
  );
  return pda;
}

async function validateMetadataUri(uri) {
  if (!/^https:\/\//i.test(uri)) {
    throw new Error('Для этого Devnet helper нужен публичный HTTPS URL metadata JSON.');
  }
  const response = await fetch(uri, { redirect: 'follow' });
  if (!response.ok) throw new Error(`Metadata URL недоступен: HTTP ${response.status}`);
  const json = await response.json();
  if (json.name !== TOKEN_NAME || json.symbol !== TOKEN_SYMBOL) {
    throw new Error(`В JSON должны быть name=${TOKEN_NAME} и symbol=${TOKEN_SYMBOL}.`);
  }
  if (typeof json.image !== 'string' || !/^https:\/\//i.test(json.image)) {
    throw new Error('В metadata JSON отсутствует публичный HTTPS image URL.');
  }
  const imageResponse = await fetch(json.image, { method: 'HEAD', redirect: 'follow' });
  if (!imageResponse.ok) throw new Error(`Логотип недоступен: HTTP ${imageResponse.status} (${json.image})`);
  const contentType = imageResponse.headers.get('content-type') || '';
  if (!contentType.toLowerCase().startsWith('image/')) {
    throw new Error(`URL логотипа вернул неподходящий Content-Type: ${contentType || 'не указан'}`);
  }
  return json;
}

try {
  const deployment = readDeployment();
  if (deployment.network !== 'devnet') throw new Error('Отказ: deployment не помечен как Devnet.');
  if (deployment.mintAddress !== EXPECTED_MINT) {
    throw new Error(`Отказ: mint в deployment не совпадает с известным PAFHI Devnet mint ${EXPECTED_MINT}. Новый mint создавать нельзя.`);
  }

  const secret = loadKeypair();
  const payer = Keypair.fromSecretKey(Uint8Array.from(secret));
  if (payer.publicKey.toBase58() !== deployment.ownerWallet) {
    throw new Error('Текущий keypair не совпадает с ownerWallet из deployments/devnet.json.');
  }

  const connection = new Connection(RPC_URL, 'confirmed');
  const mintAddress = new PublicKey(deployment.mintAddress);
  const mintState = await getMint(connection, mintAddress, 'confirmed', TOKEN_PROGRAM_ID);
  if (mintState.mintAuthority?.toBase58() !== payer.publicKey.toBase58()) {
    throw new Error('Текущий кошелёк не является mint authority. Metadata creation остановлена.');
  }
  if (mintState.decimals !== 9) throw new Error(`Неожиданное число decimals: ${mintState.decimals}. Ожидалось 9.`);

  const metadataPda = deriveMetadataPda(deployment.mintAddress);
  const existingMetadata = await connection.getAccountInfo(metadataPda, 'confirmed');
  if (existingMetadata) {
    throw new Error(`Metaplex metadata уже существует: ${metadataPda.toBase58()}. Повторное создание запрещено; для изменения понадобится updateV1.`);
  }

  const defaultUri = 'https://raw.githubusercontent.com/pafhii/pafhi-token-assets/main/metadata/pafhi.json';
  const uriInput = await rl.question(`Публичный URL metadata JSON [${defaultUri}]: `);
  const metadataUri = (uriInput.trim() || defaultUri).trim();
  const metadataJson = await validateMetadataUri(metadataUri);

  console.log('\n=== PAFHI · METAPLEX METADATA ===');
  console.log(`Network: ${deployment.network}`);
  console.log(`Existing mint: ${deployment.mintAddress}`);
  console.log(`Wallet / mint authority: ${payer.publicKey.toBase58()}`);
  console.log(`Metadata PDA: ${metadataPda.toBase58()}`);
  console.log(`Name: ${metadataJson.name}`);
  console.log(`Symbol: ${metadataJson.symbol}`);
  console.log(`Image: ${metadataJson.image}`);
  console.log(`Metadata URI: ${metadataUri}`);
  console.log('Token standard: Fungible');
  console.log('Seller fee: 0%');
  console.log('Update authority: project wallet (retained)');

  const balance = await connection.getBalance(payer.publicKey, 'confirmed');
  console.log(`Balance: ${(balance / 1_000_000_000).toFixed(4)} SOL`);
  if (balance < 0.01 * 1_000_000_000) throw new Error('Недостаточно Devnet SOL для создания metadata account.');

  const answer = await rl.question('\nСоздать Metaplex metadata для ЭТОГО существующего mint? Новый токен создаваться не будет. (yes/no): ');
  if (answer.trim().toLowerCase() !== 'yes') {
    console.log('Отменено. Транзакция не отправлена.');
  } else {
    const umi = createUmi(RPC_URL).use(mplTokenMetadata());
    const umiKeypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(secret));
    umi.use(keypairIdentity(umiKeypair));

    const result = await createV1(umi, {
      mint: publicKey(deployment.mintAddress),
      authority: umi.identity,
      payer: umi.identity,
      updateAuthority: umi.identity,
      name: TOKEN_NAME,
      symbol: TOKEN_SYMBOL,
      uri: metadataUri,
      sellerFeeBasisPoints: percentAmount(0),
      tokenStandard: TokenStandard.Fungible,
      isMutable: true,
    }).sendAndConfirm(umi);

    const signature = base58.deserialize(result.signature)[0];
    deployment.metadataStatus = 'created';
    deployment.metadataAddress = metadataPda.toBase58();
    deployment.metadataUri = metadataUri;
    deployment.metadataImage = metadataJson.image;
    deployment.metadataTransaction = signature;
    deployment.metadataUpdateAuthority = payer.publicKey.toBase58();
    deployment.metadataCreatedAt = new Date().toISOString();
    writeDeployment(deployment);

    console.log('\n<SUCCESS> PAFHI METAPLEX METADATA CREATED');
    console.log(`Mint (unchanged): ${deployment.mintAddress}`);
    console.log(`Metadata PDA: ${metadataPda.toBase58()}`);
    console.log(`Transaction: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
    console.log(`Token: https://explorer.solana.com/address/${deployment.mintAddress}?cluster=devnet`);
    console.log(`Deployment updated: deployments/devnet.json`);
  }
} catch (error) {
  console.error('\nMetadata creation failed:', error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
