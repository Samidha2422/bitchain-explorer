/**
 * API base URL for all REST calls (and socket.js imports this too).
 *
 * This project uses Vite, NOT Create React App.
 * - Env var name:  VITE_API_URL  (must start with VITE_ to be exposed to the browser)
 * - Access in code: import.meta.env.VITE_API_URL
 * - NOT process.env.REACT_APP_API_URL (that is CRA-only and will be undefined here)
 *
 * Local:     copy frontend/.env.example → frontend/.env.local
 * Production: set VITE_API_URL in Vercel → Project Settings → Environment Variables
 */
const DEFAULT_API_URL = 'http://localhost:5000';

const configuredUrl = import.meta.env.VITE_API_URL?.trim();

export const API_URL = (configuredUrl || DEFAULT_API_URL).replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed: ${response.status}`);
  }

  return data;
}

// --- Blockchain ---

export function getChain() {
  return request('/api/chain');
}

export function getMempool() {
  return request('/api/mempool');
}

export function postTransaction(transaction) {
  return request('/api/transaction', {
    method: 'POST',
    body: JSON.stringify(transaction)
  });
}

export function mineBlock(rewardAddress) {
  return request('/api/mine', {
    method: 'POST',
    body: JSON.stringify({ rewardAddress })
  });
}

// --- Merkle ---

export function buildMerkleTree(transactions) {
  return request('/api/merkle/build', {
    method: 'POST',
    body: JSON.stringify({ transactions })
  });
}

// --- Peers ---

export function getPeers() {
  return request('/api/peers');
}

export function connectPeer(peerUrl) {
  return request('/api/peers/connect', {
    method: 'POST',
    body: JSON.stringify({ peerUrl })
  });
}

// --- Wallet cryptography ---

export function generateWallet() {
  return request('/api/wallet/generate', { method: 'POST' });
}

export function encryptMessage(payload) {
  return request('/api/wallet/encrypt', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function decryptMessage(payload) {
  return request('/api/wallet/decrypt', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}
