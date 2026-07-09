import http from 'http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import Blockchain from './blockchain/Blockchain.js';
import MerkleTree from './blockchain/MerkleTree.js';
import { doubleSha256 } from './blockchain/Block.js';
import { db } from './firebase.js';
import P2PNetwork from './network/p2p.js';
import {
  generateWallet,
  deriveSharedSecret,
  encryptMessage,
  decryptMessage
} from './crypto/walletCrypto.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const NODE_URL = process.env.NODE_URL || `http://localhost:${PORT}`;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Initialize Blockchain
const bitChain = new Blockchain();

// Explicit HTTP server so Socket.io can share the same port as Express.
const httpServer = http.createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST']
  }
});

// Default namespace: frontend UI clients subscribe here for live chain/mempool updates.
const frontendNamespace = io;

// /p2p namespace: blockchain nodes talk to each other here (separate from UI traffic).
// This prevents peer sync messages from colliding with frontend event names/payloads.
const p2pNamespace = io.of('/p2p');

/**
 * Centralized bridge from node state changes -> frontend sockets.
 * P2P-originated changes arrive through onStateChange.
 * Local REST actions call these helpers directly after mutating bitChain.
 */
const publishToFrontend = (eventName, payload) => {
  frontendNamespace.emit(eventName, payload);
};

const p2pNetwork = new P2PNetwork({
  blockchain: bitChain,
  nodeUrl: NODE_URL,
  onStateChange: ({ type, payload }) => {
    // Peer-originated updates: validate/apply already happened inside P2PNetwork.
    // Relay to every connected frontend client with the same event shape as local actions.
    publishToFrontend(type, payload);
  }
});

p2pNamespace.on('connection', (socket) => {
  console.log(`P2P peer connected (inbound): ${socket.id}`);
  p2pNetwork.registerInboundSocket(socket);
});

// Optional startup peer list. Empty/unset PEERS keeps standalone single-node behavior.
const configuredPeers = process.env.PEERS
  ? process.env.PEERS.split(',').map((peer) => peer.trim()).filter(Boolean)
  : [];

if (configuredPeers.length > 0) {
  p2pNetwork.connectToConfiguredPeers(configuredPeers);
  console.log(`Connecting to configured peers: ${configuredPeers.join(', ')}`);
}

// Helper to sync with DB
const syncChainToDB = async () => {
  if (!db) return;
  try {
    const batch = db.batch();
    bitChain.chain.forEach(block => {
      const blockRef = db.collection('blocks').doc(block.hash);
      batch.set(blockRef, { ...block });
    });
    await batch.commit();
  } catch (error) {
    console.error("Error syncing to DB:", error);
  }
};

// --- Blockchain Routes ---

app.get('/api/chain', (req, res) => {
  res.json({
    length: bitChain.chain.length,
    chain: bitChain.chain,
    isValid: bitChain.isChainValid()
  });
});

app.post('/api/transaction', (req, res) => {
  const { sender, recipient, amount, encryptedMessage } = req.body;
  try {
    const transaction = { sender, recipient, amount: Number(amount) };

    // Optional encrypted payload rides through mempool/blocks/P2P unchanged.
    if (encryptedMessage !== undefined) {
      transaction.encryptedMessage = encryptedMessage;
    }

    const index = bitChain.addTransaction(transaction);
    res.json({ message: `Transaction will be added to block ${index}` });

    // Flow: REST route -> local state change -> frontend emit -> peer broadcast
    publishToFrontend('transaction:received', transaction);
    p2pNetwork.broadcastTransaction(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/mempool', (req, res) => {
  res.json(bitChain.mempool);
});

app.post('/api/mine', async (req, res) => {
  const { rewardAddress } = req.body;
  if (!rewardAddress) {
    return res.status(400).json({ error: "Reward address required" });
  }
  
  try {
    const newBlock = bitChain.minePendingTransactions(rewardAddress);
    await syncChainToDB();
    res.json({ message: "Block successfully mined!", block: newBlock });

    // Same publish path as peer-originated blocks so the frontend stays uniform.
    publishToFrontend('block:received', newBlock);
    p2pNetwork.broadcastBlock(newBlock);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// --- Peer Management Routes ---

app.get('/api/peers', (req, res) => {
  res.json({ peers: p2pNetwork.getPeers() });
});

app.post('/api/peers/connect', (req, res) => {
  const { peerUrl } = req.body;
  if (!peerUrl) {
    return res.status(400).json({ error: 'peerUrl is required' });
  }

  p2pNetwork.connectToPeer(peerUrl);
  res.json({ message: `Connection initiated to ${peerUrl}`, peers: p2pNetwork.getPeers() });
});

// --- Merkle Tree Routes ---

app.post('/api/merkle/build', (req, res) => {
  const { transactions } = req.body;
  if (!transactions || !Array.isArray(transactions)) {
    return res.status(400).json({ error: "Transactions array required" });
  }
  
  const tree = new MerkleTree(transactions);
  res.json({
    root: tree.getRoot(),
    tree: tree.getTree(),
    leaves: tree.leaves
  });
});

app.post('/api/merkle/proof', (req, res) => {
  const { transactions, txIndex } = req.body;
  if (!transactions || txIndex === undefined) {
    return res.status(400).json({ error: "Transactions and txIndex required" });
  }

  const tree = new MerkleTree(transactions);
  const proof = tree.getProof(txIndex);
  
  if (!proof) {
    return res.status(400).json({ error: "Invalid transaction index" });
  }

  const txHash = doubleSha256(JSON.stringify(transactions[txIndex]));

  res.json({ proof, txHash, root: tree.getRoot() });
});

app.post('/api/merkle/verify', (req, res) => {
  const { txHash, proof, root } = req.body;
  if (!txHash || !proof || !root) {
    return res.status(400).json({ error: "txHash, proof, and root required" });
  }

  const isValid = MerkleTree.verifyProof(txHash, proof, root);
  res.json({ isValid });
});

// --- Utility Routes ---

app.post('/api/hash', (req, res) => {
  const { data } = req.body;
  if (data === undefined) {
    return res.status(400).json({ error: "Data is required" });
  }
  const hash = doubleSha256(typeof data === 'string' ? data : JSON.stringify(data));
  res.json({ hash });
});

app.post('/api/wallet/create', (req, res) => {
    // A simplified wallet creation
    // In reality, this involves private/public key pair generation using ECDSA.
    // For this educational project, we just generate a random address.
    const randomSeed = Math.random().toString() + Date.now().toString();
    const address = '1' + doubleSha256(randomSeed).substring(0, 33); // Simulate Bitcoin address look
    res.json({ address });
});

// --- Wallet Cryptography Routes ---

app.post('/api/wallet/generate', (req, res) => {
  // Returning privateKey over REST is acceptable only in this local educational
  // simulator — never do this in a real custody system.
  const wallet = generateWallet();
  res.json(wallet);
});

app.post('/api/wallet/encrypt', (req, res) => {
  const { senderPrivateKey, recipientPublicKey, message } = req.body;

  if (!senderPrivateKey || !recipientPublicKey || !message) {
    return res.status(400).json({
      error: 'senderPrivateKey, recipientPublicKey, and message are required'
    });
  }

  try {
    const sharedSecret = deriveSharedSecret(senderPrivateKey, recipientPublicKey);
    const encryptedPayload = encryptMessage(sharedSecret, message);
    res.json(encryptedPayload);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/wallet/decrypt', (req, res) => {
  const { recipientPrivateKey, senderPublicKey, encryptedPayload } = req.body;

  if (!recipientPrivateKey || !senderPublicKey || !encryptedPayload) {
    return res.status(400).json({
      error: 'recipientPrivateKey, senderPublicKey, and encryptedPayload are required'
    });
  }

  try {
    const sharedSecret = deriveSharedSecret(recipientPrivateKey, senderPublicKey);
    const plaintext = decryptMessage(sharedSecret, encryptedPayload);
    res.json({ message: plaintext });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Node URL: ${NODE_URL}`);
  console.log(`P2P namespace: ${NODE_URL}/p2p`);
  console.log(`Frontend socket CORS origin: ${FRONTEND_URL}`);
  // Initial sync
  syncChainToDB();
});
