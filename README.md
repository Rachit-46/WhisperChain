# Web3 Social Platform

A decentralized social media application with reputation systems, token-gated communities, and end-to-end encrypted messaging.

## 🚀 Quick Start Guide

You need **4 separate terminals** to run this project.

### 1. Prerequisites
- Node.js (v18 or higher)
- VS Code

---

### Phase 1: Installation (First Time Only)
Run these commands to install dependencies for both backend and frontend.

**Terminal 1:**
```bash
cd contracts
npm install
cd ../web
npm install
```

---

### Phase 2: Running the Project (Every Time)

#### Terminal 1: Start the Blockchain Node
This starts your local Ethereum network. Keep this running!
```bash
cd contracts
npx hardhat node
```

#### Terminal 2: Deploy Smart Contracts
This uploads your code to the local blockchain.
*Note: You must do this **AFTER** Terminal 1 is running.*
```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

#### Terminal 3: Start the Website
This starts the Next.js frontend at http://localhost:3000
```bash
cd web
npm run dev
```

#### Terminal 4: Start WebSocket Server (Real-time Updates)
This handles live voting and messaging updates.
```bash
npm run ws
```

---

## 🛠 Troubleshooting

### Error: `BAD_DATA` / `could not decode result data` / `call revert exception`
*   **Cause**: The frontend is trying to talk to an old contract address that doesn't exist anymore (usually because you restarted Terminal 1).
*   **Fix**:
    1.  Ensure Terminal 1 is running.
    2.  Run the **Deploy** command in Terminal 2 again.
    3.  **Restart Terminal 3** (`Ctrl+C` then `npm run dev`).
    4.  **Hard Refresh** your browser (`Ctrl+F5`).

### Error: `Failed to fetch` / `Network Error`
*   **Cause**: The Blockchain Node (Terminal 1) is not running.
*   **Fix**: Start `npx hardhat node` in Terminal 1.

### Error: `LoginModal` not showing / Wallet issues
*   **Cause**: Browser cache or old wallet session.
*   **Fix**: Click "Disconnect" if visible, or clear Local Storage.

---

## 🔑 Features
*   **Identity**: Login with crypto wallet (Hardhat #0 - #19).
*   **Reputation**: Actions on-chain affect your score.
*   **Communities**: Token-gated groups requiring SOC tokens.
*   **Messaging**: End-to-End Encrypted chat (keys generated locally).
