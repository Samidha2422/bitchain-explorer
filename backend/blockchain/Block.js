import crypto from 'crypto';

/**
 * Helper function to perform double SHA-256 hash (Bitcoin style)
 * @param {string} data - The input string to hash
 * @returns {string} - The resulting hex hash
 */
export function doubleSha256(data) {
  const hash1 = crypto.createHash('sha256').update(data).digest('hex');
  return crypto.createHash('sha256').update(hash1).digest('hex');
}

class Block {
  /**
   * Represents a single block in the blockchain.
   * @param {number} index - Position of the block in the chain.
   * @param {number} timestamp - Time the block was created (UNIX timestamp).
   * @param {Array} transactions - List of transactions included in the block.
   * @param {string} previousHash - Hash of the preceding block.
   * @param {string} merkleRoot - Root hash of the Merkle Tree of transactions.
   */
  constructor(index, timestamp, transactions, previousHash = '', merkleRoot = '') {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.merkleRoot = merkleRoot; // Will be calculated by MerkleTree class
    this.nonce = 0; // Number used once, for Proof of Work
    this.difficulty = 3; // Number of leading zeros required for a valid hash
    this.hash = this.calculateHash();
  }

  /**
   * Calculates the double SHA-256 hash of the block's contents.
   * @returns {string} - The calculated hash.
   */
  calculateHash() {
    const data = this.index + this.previousHash + this.timestamp + JSON.stringify(this.transactions) + this.merkleRoot + this.nonce + this.difficulty;
    return doubleSha256(data);
  }

  /**
   * Performs Proof of Work by repeatedly calculating the hash until it matches the difficulty criteria.
   * @param {number} difficulty - The target difficulty (number of leading zeros).
   */
  mineBlock(difficulty) {
    this.difficulty = difficulty;
    // Create a string of '0's with length equal to difficulty
    const target = Array(this.difficulty + 1).join('0');
    
    while (this.hash.substring(0, this.difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
    console.log(`Block mined: ${this.hash} (Nonce: ${this.nonce})`);
  }
}

export default Block;
