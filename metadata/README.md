# PAFHI metadata assets (Devnet)

## Temporary public hosting for Devnet testing

The metadata JSON references this logo URL:

`https://raw.githubusercontent.com/pafhii/pafhi-token-assets/main/assets/pafhi-logo.png`

The on-chain metadata URI expected by the helper script is:

`https://raw.githubusercontent.com/pafhii/pafhi-token-assets/main/metadata/pafhi.json`

To make these URLs live:

1. Create a **public** GitHub repository named `pafhi-token-assets` under the `pafhii` account.
2. Upload `assets/pafhi-logo.png` preserving the `assets/` path.
3. Upload `metadata/pafhi.json` preserving the `metadata/` path.
4. Open both raw URLs in a private/incognito browser window and confirm they load without signing in.
5. Then run `npm run metadata:add` from the project root and paste the metadata JSON URL.

GitHub raw hosting is only a convenient temporary host for Devnet testing. Before a Mainnet launch, move the image and JSON to durable content-addressed storage such as Arweave or IPFS, verify the content, and update the metadata URI while the update authority is still controlled by the project.

The image and JSON are off-chain. The Metaplex metadata PDA on Solana stores the token name, symbol, and URI. The helper does not create a new mint and refuses to proceed if the expected PAFHI mint or authority does not match.
