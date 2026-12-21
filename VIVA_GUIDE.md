# FairLock — College Project & Viva Demonstration Guide

This handbook answers all 15 questions your teacher may ask during your demonstration in clear, simple language.

---

## 1. What Does FairLock Do?
FairLock is an Ethereum Web3 escrow application for freelance and peer-to-peer agreements. Instead of paying a middleman (like Upwork) 10%–20% in fees or relying on a biased human judge, both the client and worker lock refundable **ETH honesty deposits** inside a smart contract.

- **Client locks 2x ETH**: 1x work payment + 1x refundable honesty deposit.
- **Worker locks 1x ETH**: 1x refundable honesty deposit.
- **Honest outcome**: Client approves the delivered work → Worker receives **2x ETH** (payment + own deposit back), Client receives **1x ETH** deposit back, Platform fee = **0%**.
- **Dishonest / Ghosting outcome**: If the deadline passes without approval, anyone can trigger **Charity Timeout** → all **3x ETH** is permanently donated to an immutable Public Charity address. Neither party can profit by cheating.

---

## 2. Why Is Ethereum Used?
Ethereum is the most widely adopted programmable smart-contract blockchain. We use **Ethereum Sepolia Testnet (Chain ID `11155111`)** because:
- It runs the exact same Ethereum Virtual Machine (EVM), Solidity language, gas mechanics, and MetaMask wallet flow as Ethereum Mainnet.
- Every transaction and smart contract is publicly inspectable on **Sepolia Etherscan**.
- Test ETH is free from faucets, making it safe for academic demonstrations without risking real money.

---

## 3. What Does Blockchain Solve in This Project?
Traditional escrow apps store funds in a company bank account—you must trust the company not to freeze funds, charge high fees, or favor one side. Blockchain solves this by:
1. **Trustless custody**: ETH is held by immutable Solidity code, not by our server or database.
2. **Unstoppable enforcement**: Once a deal is active, no admin can steal the funds or secretly change the rules.
3. **Public verifiability**: Anyone can confirm locked balances, payouts, and timestamps independently on Etherscan.

---

## 4. How Does the Smart Contract (`FairLock.sol`) Work?
`FairLock.sol` manages a clean state machine for each deal:
- `createDeal(durationSeconds, metadataHash)` *(payable)*: Client sends exact `2x` ETH. Contract records `Status.Open` and emits `DealCreated`.
- `cancelDeal(dealId)`: Before any worker joins, only the client can cancel and reclaim `2x` ETH.
- `joinDeal(dealId)` *(payable)*: Another wallet sends exact `1x` ETH. Contract sets `Status.Active`, starts `deadline = block.timestamp + durationSeconds`, and emits `DealJoined`.
- `submitWork(dealId, deliverableHash)`: Before the deadline, only the worker records the `keccak256` hash of their deliverable link (`Status.Submitted`).
- `approveWork(dealId)`: Only the client approves. Contract updates state to `Status.Completed`, increments `honestDealsCount` for both users, sends `2x` ETH to the worker and `1x` ETH to the client.
- `triggerCharityTimeout(dealId)`: After `block.timestamp >= deadline`, anyone can trigger permanent transfer of all `3x` ETH to the immutable `charityAddress`.

---

## 5. Smart Contract Address & Etherscan Verification
Open the **Blockchain Details** page (`/blockchain`) inside the live app during your demo. It displays:
- The deployed **Contract Address** (copyable + direct Etherscan link)
- **Network Name** (`Ethereum Sepolia Testnet`) and **Chain ID** (`11155111`)
- **Deployment Transaction Hash** (verifiable on Etherscan)
- **Verified Solidity Source Code** (`FairLock.sol`) and **Contract ABI**
- **Live Contract Event History** fetched directly from Sepolia

---

## 6. How Does MetaMask Connect to the Application?
1. The frontend uses **ethers.js v6** (`BrowserProvider(window.ethereum)`) to request the user's MetaMask account (`eth_requestAccounts`) and ensure MetaMask is on **Ethereum Sepolia (11155111)**.
2. To sign in to the backend API safely, our server generates a random single-use **nonce** (`GET /api/auth/nonce`).
3. MetaMask prompts the user to sign a plain-text login message (`personal_sign`, EIP-191). **This costs $0 gas and does not send any ETH.**
4. The backend verifies the cryptographic signature with `ethers.verifyMessage()` (`POST /api/auth/verify`). Only the true owner of that private key can sign in.

---

## 7. How Are Transactions Created and Confirmed?
1. The user reviews the deal summary in the UI (which clearly labels what is off-chain vs. what spends gas).
2. The frontend calls the smart contract method via ethers.js (e.g., `contract.createDeal(..., { value })`).
3. **MetaMask pops up** showing the exact ETH amount and estimated Sepolia gas fee.
4. The user signs with their wallet (or rejects it—rejected transactions are handled cleanly with zero ETH spent).
5. The app waits for Ethereum block confirmation (`tx.wait(1)`), displays the live Etherscan link, and sends the transaction hash to our backend.
6. Our backend **independently checks the receipt on Ethereum Sepolia via RPC** before updating the PostgreSQL database.

---

## 8. How Do Transaction Hashes Work?
Every Ethereum transaction produces a unique 66-character hexadecimal fingerprint (`0x...`) generated by hashing the signed transaction data. This hash acts as permanent cryptographic proof on Ethereum. Anyone (including your teacher) can paste that hash into `https://sepolia.etherscan.io/tx/<hash>` to verify the exact sender, contract address, ETH value transferred, block number, and timestamp.

---

## 9. What Information Is Stored On-Chain (Public)?
Because Ethereum data is permanently public, FairLock stores **only the minimum required escrow state** on-chain:
- Client and Worker wallet addresses
- Deal payment amount (`amountWei`) and deadline timestamp
- Deal status (`Open`, `Active`, `Submitted`, `Completed`, `Cancelled`, `DonatedToCharity`)
- Non-reversible `bytes32` cryptographic hashes (`metadataHash` and `deliverableHash`)
- Public honest deal count (`honestDealsCount`)

---

## 10. What Information Is Stored Off-Chain (Private)?
Stored in PostgreSQL on our Render server—never published to the Ethereum blockchain:
- Detailed project scope and acceptance notes
- Private deliverable URLs (e.g., private GitHub repo, Figma file, Google Drive link)
- Deal Room chat messages between Client and Worker
- Optional short display nickname

---

## 11. How Is User Privacy Protected?
- **No personal identity required**: No email address, phone number, password, or KYC document is collected.
- **No private keys ever touched**: FairLock never sees, asks for, or stores MetaMask private keys or 12-word recovery phrases.
- **No sensitive URLs on-chain**: Only `keccak256(deliverableUrl)` is stored in Solidity; the actual URL stays off-chain.
- **Participant-only API enforcement**: The backend verifies the signed-in wallet address and blocks outsiders from reading deal chat messages or deliverable links (`403 Forbidden`).

---

## 12. Application Architecture
```text
[React + Vite + Tailwind + Ethers.js v6]  <-- Browser + MetaMask (Sepolia)
        │                          │
        │ (1) Real Signed Tx       │ (2) HTTPS REST API + Bearer Token
        ▼                          ▼
[FairLock.sol on Sepolia]    [Express Backend on Render]
  - Holds 2x + 1x ETH          - EIP-191 MetaMask Signature Auth
  - Enforces rules & timeout   - Verifies Tx Receipts via Sepolia RPC
  - Emits on-chain events      - Enforces participant-only privacy
                               - Stores private metadata in PostgreSQL
```

---

## 13. Security Measures & Honest Limitations

### Implemented Security Controls
- **Smart Contract**: OpenZeppelin `ReentrancyGuard`, strict Checks-Effects-Interactions pattern, exact ETH deposit validation, deadline enforcement, custom errors, disabled accidental direct transfers (`receive`/`fallback`), and pull-payment fallback (`pendingWithdrawals`) against reverting receiver contracts.
- **Backend**: Cryptographic EIP-191 nonce-challenge login (prevents wallet impersonation & replay attacks), server-side RPC receipt verification (prevents fake transaction hashes), participant-only authorization on chat/deliverables, per-IP rate limiting, security headers, strict input validation, and parameterized SQL queries.
- **Frontend**: Safe URL protocol checks (`https://` / `http://` only), React automatic XSS escaping, strict network enforcement (Sepolia `11155111`), automatic sign-out on MetaMask account switch, and zero secrets in client bundles.

### Honest Remaining Limitations (Always Good to Mention in a Viva!)
1. **No formal third-party smart contract audit**: Written and tested for academic testnet use; real mainnet deployment with real funds would require an independent professional audit.
2. **In-memory rate limiting**: Resets if the single Render server restarts (multi-instance production apps would use Redis).
3. **End-user wallet security**: If a user compromises their own MetaMask seed phrase or browser extension, no Web3 app can protect their wallet.

---

## 14. Deployment Process (Independent of Your Laptop)
1. Deploy & verify `FairLock.sol` once to Ethereum Sepolia via Hardhat (`npm run deploy:sepolia`).
2. Connect the GitHub repo to **Render** using `render.yaml` (creates both the Node.js Web Service and Managed PostgreSQL database).
3. Add the deployed contract address, deployment tx hash, and Sepolia RPC URL in Render's Environment Variables.
4. Once deployed, anyone can visit your Render URL 24/7 even when your laptop is completely turned off.

---

## 15. 5-Minute Live Teacher Demonstration Script

1. **Open `/blockchain` (Blockchain Details)**:
   - Show the deployed **Contract Address**, **Network (Ethereum Sepolia)**, **Chain ID (`11155111`)**, and **Deployment Transaction Hash**.
   - Click **Open Contract on Etherscan** and **Verified Source on Etherscan** to prove the contract genuinely lives on Ethereum.
2. **Connect MetaMask (Account 1 — Client)**:
   - Click **Connect Wallet** → show the gas-free EIP-191 login signature popup ("Notice it says $0 gas").
3. **Create a Real Deal (`/create`)**:
   - Enter a short title, choose `0.005 ETH` and `1 Minute (Demo)` or `5 Minutes`.
   - Show the **Review Screen** distinguishing off-chain notes from the on-chain ETH deposit.
   - Click **Confirm in MetaMask** → show the real MetaMask gas/ETH popup → confirm → click the live **Etherscan link** once confirmed!
4. **Join & Complete with Account 2 (Worker)**:
   - Switch to MetaMask Account 2 (app automatically detects the switch and protects the session) → sign in → open the Deal Room → click **Accept Terms & Lock 0.005 ETH**.
   - Submit a deliverable link (explain that only its hash goes on-chain while the link stays private to participants).
   - Switch back to Account 1 (Client) → click **Approve Work & Release ETH** → show the confirmed Etherscan payout transferring `0.01 ETH` to the worker and returning `0.005 ETH` to the client with `0%` fee!
5. **Show Privacy Proof**:
   - Open the Deal Room URL in an incognito window without signing in → show that private chat and the deliverable link are hidden, while on-chain transaction hashes remain publicly verifiable.
