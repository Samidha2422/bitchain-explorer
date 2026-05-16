import Block from './Block.js';
import MerkleTree from './MerkleTree.js';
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

  addTransaction(transaction) {
    // Basic validation
    if (!transaction.sender || !transaction.recipient || !transaction.amount) {
      throw new Error('Transaction must include sender, recipient, and amount');
    }
    this.mempool.push(transaction);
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
}

export default Blockchain;
