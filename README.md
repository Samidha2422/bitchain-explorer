# BitChain Explorer

A full-stack, educational platform for visualizing and learning about the Bitcoin Blockchain, Merkle Trees, and Proof of Work.

## Project Structure

This is a monorepo containing:
- `backend/`: Node.js + Express server handling the blockchain logic from scratch.
- `frontend/`: React + Vite + Tailwind CSS application for the user interface.

## Local Development Setup

### 1. Backend Setup

1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. (Optional) Configure Firebase:
   - Create a Firebase project.
   - Generate a new private key from Project Settings > Service Accounts.
   - Update the `.env` file in the `backend` directory with your `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.
   - *Note: If you leave the placeholders, the backend will run in mock database mode (in-memory).*
4. Start the server:
   ```bash
   node server.js
   ```
   The backend will run on `http://localhost:5000`.

### 2. Frontend Setup

1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

## Features

- **Blockchain Logic**: Custom implementation of blocks, chain validation, and PoW mining using Node's native `crypto` module (Double SHA-256).
- **Merkle Tree Visualizer**: D3.js and Framer Motion powered visualization of how transactions are hashed and paired up to the Merkle Root.
- **Mining Simulator**: Interactive UI to demonstrate Proof of Work and view the mempool.
- **Blockchain Explorer**: Live view of mined blocks.
- **Web3 Wallet**: Simulate address generation and sending demo transactions.
- **Dashboard**: Network statistics visualized with Recharts.
- **Learn Academy**: Educational content with animations explaining core concepts.

## Deployment Instructions

### Backend (Render)

1. Push your code to a GitHub repository.
2. Go to [Render](https://render.com/) and create a new **Web Service**.
3. Connect your repository and select the `backend` directory as the Root Directory.
4. Set the Build Command to `npm install`.
5. Set the Start Command to `node server.js`.
6. Add your environment variables (Firebase config) in the Render dashboard.

### Frontend (Vercel)

1. Go to [Vercel](https://vercel.com/) and create a new project.
2. Import your GitHub repository.
3. Vercel will automatically detect Vite. Change the Root Directory to `frontend`.
4. Deploy.

*Note: Remember to update the backend API URLs in the frontend code (e.g., in `fetch` calls) to point to your live Render URL before deploying the frontend.*
