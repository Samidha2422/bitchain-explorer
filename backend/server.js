import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Blockchain from './blockchain/Blockchain.js';
import MerkleTree from './blockchain/MerkleTree.js';
import { doubleSha256 } from './blockchain/Block.js';
import { db } from './firebase.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Initialize Blockchain
const bitChain = new Blockchain();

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
  const { sender, recipient, amount } = req.body;
  try {
    const index = bitChain.addTransaction({ sender, recipient, amount: Number(amount) });
    res.json({ message: `Transaction will be added to block ${index}` });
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
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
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

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  // Initial sync
  syncChainToDB();
});
