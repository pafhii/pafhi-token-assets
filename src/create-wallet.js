import fs from 'node:fs';
import path from 'node:path';
import { Keypair } from '@solana/web3.js';
import { KEYPAIR_PATH } from './config.js';

const destination = KEYPAIR_PATH;

try {
  fs.mkdirSync(path.dirname(destination), { recursive: true });

  if (fs.existsSync(destination)) {
    throw new Error(
      `Файл уже существует: ${destination}\n` +
      'Ничего не перезаписано. Если это нужный тестовый кошелёк, используй его.'
    );
  }

  const wallet = Keypair.generate();
  // Solana keypair JSON format: an array of 64 secret-key bytes.
  fs.writeFileSync(destination, JSON.stringify(Array.from(wallet.secretKey)) + '\n', {
    encoding: 'utf8',
    flag: 'wx',
    mode: 0o600
  });

  console.log('Создан отдельный кошелёк для Solana Devnet.');
  console.log(`Публичный адрес: ${wallet.publicKey.toBase58()}`);
  console.log(`Файл ключа: ${destination}`);
  console.log('ВАЖНО: не отправляй файл ключа и его содержимое никому.');
} catch (error) {
  console.error(`Не удалось создать кошелёк: ${error.message}`);
  process.exitCode = 1;
}
