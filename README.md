# PAFHI — Solana Devnet starter

Первый безопасный этап проекта PAFHI: создание тестового SPL-токена в Solana Devnet, выпуск первоначального объёма 1 000 000 000 PAFHI, проверка mint/account и контролируемый дополнительный выпуск.

> Devnet — тестовая сеть. Её SOL и PAFHI не имеют денежной стоимости. Этот проект не отправляет транзакции в Mainnet.

## Принятые параметры

- Name: `PAFHI`
- Symbol: `PAFHI`
- Network: `Solana Devnet`
- Token standard: классический SPL Token Program
- Decimals: `9`
- Initial supply: `1,000,000,000 PAFHI`
- Mint authority: остаётся у отдельного проектного кошелька
- Freeze authority: отсутствует
- Treasury: associated token account проектного кошелька

Классический SPL выбран для широкой совместимости. На этом этапе name/symbol хранятся в конфигурации проекта; on-chain metadata через Metaplex добавляется отдельным этапом после выбора постоянного публичного URI для JSON и изображения токена.

## Архитектура

```text
PAFHI Project Wallet (local keypair)
          |
          +-- pays Devnet transaction fees
          +-- owns Mint Authority
          |
          v
Solana Devnet
  +-- SPL Token Mint (unique PAFHI address)
  +-- Treasury Associated Token Account
  +-- Initial mint: 1,000,000,000 PAFHI
          |
          +-- verify-token.js: read-only verification
          +-- mint-more.js: confirmed additional issuance
```

## Требования

- Windows 10/11, PowerShell
- Node.js 20 или новее

Проверь версии:

```powershell
node --version
npm --version
```

## 1. Создай отдельный тестовый кошелёк

Solana CLI для этого starter-проекта не обязателен: keypair создаётся через `@solana/web3.js`. Не используй основной кошелёк с реальными активами.

```powershell
npm run wallet:new
```

Скрипт создаёт отдельный keypair в стандартном пользовательском каталоге и выводит только публичный адрес. Если файл уже существует, скрипт не перезаписывает его.

Файл `id.json` содержит секретный ключ. Не отправляй его никому, не загружай в GitHub и не вставляй в чат.

Если keypair хранится в другом месте, задай переменную только для текущего окна PowerShell:

```powershell
$env:SOLANA_KEYPAIR = 'C:\путь\к\тестовому-id.json'
```

## 2. Установи зависимости

Открой PowerShell в папке проекта:

```powershell
npm install
```

## 3. Получи тестовые SOL

```powershell
npm run airdrop
```

Подтверди `yes`. Если faucet ограничил запросы, подожди и попробуй позже. Тестовые SOL нужны только для комиссий и rent.

## 4. Создай PAFHI в Devnet

```powershell
npm run create
```

Проверь параметры в консоли и подтверди `yes`. Скрипт:

1. Подключается строго к `https://api.devnet.solana.com`.
2. Создаёт SPL mint с 9 decimals.
3. Назначает текущий тестовый кошелёк mint authority.
4. Не назначает freeze authority.
5. Создаёт associated token account казначейства.
6. Выпускает 1 000 000 000 PAFHI на казначейский адрес.
7. Сохраняет адреса в `deployments/devnet.json`.

## 5. Проверь токен

```powershell
npm run verify
```

В выводе должны совпадать total supply и treasury balance: `1000000000 PAFHI`, а mint authority должен быть адресом проектного кошелька.

## 6. Дополнительная эмиссия

```powershell
npm run mint-more
```

Введи количество и отдельно подтверди операцию. Скрипт проверяет, что локальный кошелёк действительно является mint authority. Выпуск увеличивает total supply — это публично видно в блокчейне.

## Что пока НЕ сделано

- Mainnet deployment — намеренно отсутствует.
- Metaplex on-chain metadata — нужен постоянный публичный JSON URI и логотип.
- Веб-сайт, explorer UI и собственный кошелёк.
- Мультисиг для mint authority и политика лимитов выпуска.
- Ликвидность и листинг на DEX.

## Безопасность и управление эмиссией

Сейчас один локальный ключ контролирует выпуск. Это удобно для Devnet, но не подходит как окончательная схема публичного проекта. Перед Mainnet рекомендуется вынести mint authority под multisig (например, Squads), зафиксировать политику эмиссии, провести аудит и документировать каждую дополнительную эмиссию. Не обещай держателям доходность или гарантированную цену.

## Ссылки

- Solana token quickstart: https://solana.com/docs/tokens/quickstart
- SPL Token CLI reference: https://solana.com/docs/references/spl-token-cli
- Solana token concepts: https://solana.com/docs/tokens

## 7. Add Metaplex metadata to the EXISTING PAFHI mint

This step does **not** create another mint and does not mint more tokens. It creates the Metaplex Token Metadata PDA for the existing mint in `deployments/devnet.json`.

The included assets are:

- `assets/pafhi-logo.png` — 1024×1024 premium black/silver/violet PAFHI logo.
- `metadata/pafhi.json` — metadata document referencing the logo.

### Publish the assets for Devnet

For the Devnet test, the sample JSON uses these public GitHub raw URLs:

- Image: `https://raw.githubusercontent.com/pafhii/pafhi-token-assets/main/assets/pafhi-logo.png`
- Metadata JSON: `https://raw.githubusercontent.com/pafhii/pafhi-token-assets/main/metadata/pafhi.json`

Create a **public** GitHub repository named `pafhi-token-assets` under `pafhii`, then upload the two files preserving their folders. Open both raw URLs in a private browser window to make sure they load without signing in.

GitHub raw is a convenient temporary host for Devnet only. Before Mainnet, use durable content-addressed hosting such as Arweave or IPFS and verify the final files.

### Install the Metaplex SDK

```powershell
npm install
```

The project now includes Metaplex Token Metadata + Umi. Umi 1.6 requires `@solana/web3.js` 1.99 or newer.

### Create metadata for the existing mint

```powershell
npm run metadata:add
```

Paste the metadata JSON URL when prompted (or press Enter to use the sample GitHub URL). The script checks:

1. the deployment is Devnet;
2. the mint is the already-issued PAFHI mint `EteyB9SNALu537jNnBKNV8wpZbVwUrVsoR8MLxE1UNu7`;
3. the local wallet matches the deployment wallet and is still the mint authority;
4. the metadata PDA does not already exist;
5. the JSON and logo are publicly reachable and have the expected name/symbol.

Only after those checks will it ask for a final `yes` before sending the transaction. The metadata is created as a fungible token with 0% seller fee, mutable metadata, and the project wallet retained as update authority.

### Verify metadata

```powershell
npm run metadata:verify
```

The script reads metadata back from Solana Devnet. It does not rely only on the local JSON file.

### Important

Metaplex stores the name, symbol, and URI in an on-chain metadata PDA. The image and descriptive JSON remain off-chain and are loaded through that URI. Keep the update authority secure; do not share `id.json` or its contents.
