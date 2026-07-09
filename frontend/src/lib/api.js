export const API_URL = import.meta.env.VITE_API_URL
  || `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:5000`;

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
