import Block from './Block.js';
import MerkleTree from './MerkleTree.js';
import { doubleSha256 } from './Block.js';
// Optional firebase import, if we use it directly here. For now, we'll let the routes handle DB interaction
// or pass a db reference if needed.

class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
    this.mempool = [];
    this.difficulty = 3;
    this.miningReward = 6.25; // Bitcoin style reward
  }

  createGenesisBlock() {
    return new Block(0, Date.now(), [{ sender: '0000', recipient: 'Satoshi', amount: 50 }], '0');
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  isValidTransaction(transaction) {
    if (!transaction || typeof transaction !== 'object') return false;

    const hasRequiredFields = Boolean(transaction.sender) &&
      Boolean(transaction.recipient) &&
      transaction.amount !== undefined &&
      transaction.amount !== null;

    if (!hasRequiredFields) return false;

    const amount = Number(transaction.amount);
    if (!Number.isFinite(amount) || amount <= 0) return false;

    // Optional encrypted wallet message — plain transfers omit this field entirely.
    // Shape: { ciphertext, iv, authTag, senderPublicKey }
    // - ciphertext/iv/authTag: AES-GCM payload, opaque to miners and P2P nodes.
    // - senderPublicKey: included so the recipient can derive the ECDH shared secret
    //   at decrypt time without a separate public-key lookup service.
    // Nodes never decrypt during validation; only /api/wallet/decrypt does that.
    if (transaction.encryptedMessage === undefined || transaction.encryptedMessage === null) {
      return true;
    }

    const encryptedMessage = transaction.encryptedMessage;
    if (typeof encryptedMessage !== 'object') return false;

    const { ciphertext, iv, authTag, senderPublicKey } = encryptedMessage;
    const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

    return (
      isNonEmptyString(ciphertext) &&
      isNonEmptyString(iv) &&
      isNonEmptyString(authTag) &&
      isNonEmptyString(senderPublicKey)
    );
  }

  getTransactionId(transaction) {
    return doubleSha256(JSON.stringify(transaction));
  }

  hasTransactionInMempool(transaction) {
    const incomingId = this.getTransactionId(transaction);
    return this.mempool.some((tx) => this.getTransactionId(tx) === incomingId);
  }

  addTransaction(transaction) {
    // Keep this method as the single entry point for tx validation.
    if (!this.isValidTransaction(transaction)) {
      throw new Error('Transaction must include sender, recipient, and amount');
    }

    const normalizedTransaction = {
      ...transaction,
      amount: Number(transaction.amount)
    };

    if (this.hasTransactionInMempool(normalizedTransaction)) {
      throw new Error('Duplicate transaction already exists in mempool');
    }

    this.mempool.push(normalizedTransaction);
    return this.mempool.length;
  }

  minePendingTransactions(miningRewardAddress) {
    if (this.mempool.length === 0) {
      throw new Error("No transactions to mine");
    }

    // Add mining reward transaction
    const rewardTx = {
      sender: "0000", // System
      recipient: miningRewardAddress,
      amount: this.miningReward
    };
    
    // In Bitcoin, miners choose which txs to include. We'll include all pending for simplicity.
    const transactionsToMine = [...this.mempool, rewardTx];
    
    // Create Merkle Tree
    const merkleTree = new MerkleTree(transactionsToMine);
    const merkleRoot = merkleTree.getRoot();

    const previousBlock = this.getLatestBlock();
    const newBlock = new Block(
      previousBlock.index + 1,
      Date.now(),
      transactionsToMine,
      previousBlock.hash,
      merkleRoot
    );

    newBlock.mineBlock(this.difficulty);
    this.chain.push(newBlock);

    // Clear mempool
    this.mempool = [];
    
    return newBlock;
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Recreate a Block instance to use the calculateHash method
      const verifyBlock = new Block(
        currentBlock.index,
        currentBlock.timestamp,
        currentBlock.transactions,
        currentBlock.previousHash,
        currentBlock.merkleRoot
      );
      verifyBlock.nonce = currentBlock.nonce;
      verifyBlock.difficulty = currentBlock.difficulty;

      if (currentBlock.hash !== verifyBlock.calculateHash()) {
        return false;
      }

      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
      
      // Verify Merkle Root
      const tree = new MerkleTree(currentBlock.transactions);
      if (currentBlock.merkleRoot !== tree.getRoot()) {
          return false;
      }
    }
    return true;
  }

  isBlockLinkedToLatest(blockLike) {
    const latestBlock = this.getLatestBlock();
    return (
      blockLike.index === latestBlock.index + 1 &&
      blockLike.previousHash === latestBlock.hash
    );
  }

  isBlockStructurallyValid(blockLike) {
    if (!blockLike || typeof blockLike !== 'object') return false;
    if (!Array.isArray(blockLike.transactions)) return false;

    const verifyBlock = new Block(
      blockLike.index,
      blockLike.timestamp,
      blockLike.transactions,
      blockLike.previousHash,
      blockLike.merkleRoot
    );

    verifyBlock.nonce = blockLike.nonce;
    verifyBlock.difficulty = blockLike.difficulty;

    // Reuse existing hash/PoW verification rules.
    if (blockLike.hash !== verifyBlock.calculateHash()) return false;

    const target = Array((blockLike.difficulty || 0) + 1).join('0');
    if (blockLike.hash.substring(0, blockLike.difficulty) !== target) return false;

    const merkleTree = new MerkleTree(blockLike.transactions);
    if (blockLike.merkleRoot !== merkleTree.getRoot()) return false;

    return true;
  }

  acceptIncomingBlock(blockLike) {
    // This path is used for P2P block propagation and reuses local validation.
    if (!this.isBlockLinkedToLatest(blockLike)) {
      throw new Error('Incoming block does not extend current chain tip');
    }

    if (!this.isBlockStructurallyValid(blockLike)) {
      throw new Error('Incoming block failed block validation');
    }

    this.chain.push(blockLike);

    // Remove any included tx from mempool by deterministic tx id.
    const includedTransactionIds = new Set(
      blockLike.transactions.map((tx) => this.getTransactionId(tx))
    );
    this.mempool = this.mempool.filter(
      (tx) => !includedTransactionIds.has(this.getTransactionId(tx))
    );

    return blockLike;
  }

  isGivenChainValid(chainLike) {
    if (!Array.isArray(chainLike) || chainLike.length === 0) return false;

    for (let i = 1; i < chainLike.length; i++) {
      const currentBlock = chainLike[i];
      const previousBlock = chainLike[i - 1];

      if (!this.isBlockStructurallyValid(currentBlock)) return false;
      if (currentBlock.previousHash !== previousBlock.hash) return false;
      if (currentBlock.index !== previousBlock.index + 1) return false;
    }

    return true;
  }

  replaceChainIfValid(candidateChain) {
    // Longest valid chain wins.
    if (!Array.isArray(candidateChain)) return false;
    if (candidateChain.length <= this.chain.length) return false;
    if (!this.isGivenChainValid(candidateChain)) return false;

    this.chain = candidateChain;
    return true;
  }
}

export default Blockchain;
