import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const NETWORK = 'devnet';
export const RPC_URL = 'https://api.devnet.solana.com';
export const TOKEN_NAME = 'PAFHI';
export const TOKEN_SYMBOL = 'PAFHI';
export const DECIMALS = 9;
export const INITIAL_SUPPLY = 1_000_000_000n;
export const TOKEN_PROGRAM_LABEL = 'SPL Token Program';

export const KEYPAIR_PATH = process.env.SOLANA_KEYPAIR
  ? path.resolve(process.env.SOLANA_KEYPAIR)
  : path.join(os.homedir(), '.config', 'solana', 'id.json');

export const DEPLOYMENT_PATH = path.resolve('deployments', 'devnet.json');

export function loadKeypair() {
  if (!fs.existsSync(KEYPAIR_PATH)) {
    throw new Error(
      `Не найден keypair: ${KEYPAIR_PATH}\n` +
      'Создай отдельный тестовый кошелёк командой:\n' +
      'solana-keygen new --outfile "$HOME/.config/solana/id.json"'
    );
  }

  const secret = JSON.parse(fs.readFileSync(KEYPAIR_PATH, 'utf8'));
  if (!Array.isArray(secret) || secret.length !== 64) {
    throw new Error('Файл keypair имеет неожиданный формат. Ожидается массив из 64 чисел.');
  }

  return secret;
}

export function readDeployment() {
  if (!fs.existsSync(DEPLOYMENT_PATH)) {
    throw new Error('Нет deployments/devnet.json. Сначала выполни npm run create.');
  }
  return JSON.parse(fs.readFileSync(DEPLOYMENT_PATH, 'utf8'));
}

export function writeDeployment(data) {
  fs.mkdirSync(path.dirname(DEPLOYMENT_PATH), { recursive: true });
  fs.writeFileSync(DEPLOYMENT_PATH, JSON.stringify(data, null, 2) + '\n', { flag: 'w' });
}

export function toBaseUnits(amountText, decimals) {
  if (!/^\d+(\.\d+)?$/.test(amountText)) {
    throw new Error('Введи положительное число, например 2500 или 12.5.');
  }
  const [whole, fraction = ''] = amountText.split('.');
  if (fraction.length > decimals) {
    throw new Error(`У токена максимум ${decimals} знаков после запятой.`);
  }
  return BigInt(whole) * (10n ** BigInt(decimals)) + BigInt((fraction + '0'.repeat(decimals)).slice(0, decimals) || '0');
}

export function formatUnits(value, decimals) {
  const n = BigInt(value);
  const base = 10n ** BigInt(decimals);
  const whole = n / base;
  const fraction = (n % base).toString().padStart(decimals, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
