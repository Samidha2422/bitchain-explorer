/**
 * Wallet cryptography for BitChain Explorer (educational implementation).
 *
 * Overall flow:
 * 1) Each user generates a secp256k1 keypair (private + public).
 * 2) Public keys can be shared openly (address is derived from public key).
 * 3) Sender and recipient independently derive the SAME shared secret via ECDH:
 *    - Sender:   deriveSharedSecret(senderPrivate,   recipientPublic)
 *    - Recipient: deriveSharedSecret(recipientPrivate, senderPublic)
 *    No central key-exchange server is required — only public keys must be known.
 * 4) That shared secret keys AES-256-GCM encryption of the message payload.
 * 5) Only the party holding the matching private key can derive the shared secret
 *    and decrypt the ciphertext.
 */
import crypto from 'crypto';
import elliptic from 'elliptic';
import { doubleSha256 } from '../blockchain/Block.js';

const ec = new elliptic.ec('secp256k1');

/**
 * Derive a 256-bit AES key from an ECDH shared secret.
 * Educational KDF only (SHA-256); production systems should use HKDF or similar.
 */
function deriveAesKey(sharedSecretHex) {
  return crypto.createHash('sha256').update(sharedSecretHex, 'hex').digest();
}

/**
 * Generate a new secp256k1 wallet keypair.
 * @returns {{ privateKey: string, publicKey: string, address: string }}
 */
export function generateWallet() {
  const keyPair = ec.genKeyPair();
  const privateKey = keyPair.getPrivate('hex');
  const publicKey = keyPair.getPublic('hex');
  const address = '1' + doubleSha256(publicKey).substring(0, 33);

  return { privateKey, publicKey, address };
}

/**
 * Compute an ECDH shared secret between two keypairs.
 *
 * ECDH symmetry (why this works without a central server):
 * - Alice computes deriveSharedSecret(alicePrivate, bobPublic)
 * - Bob   computes deriveSharedSecret(bobPrivate,   alicePublic)
 * Both arrive at the same shared secret because elliptic-curve Diffie-Hellman
 * is commutative in this sense: each side multiplies their private scalar by
 * the other party's public point.
 *
 * @param {string} myPrivateKeyHex
 * @param {string} theirPublicKeyHex
 * @returns {string} Shared secret as a fixed-width hex string (32 bytes).
 */
export function deriveSharedSecret(myPrivateKeyHex, theirPublicKeyHex) {
  const myKey = ec.keyFromPrivate(myPrivateKeyHex, 'hex');
  const theirKey = ec.keyFromPublic(theirPublicKeyHex, 'hex');
  const sharedBn = myKey.derive(theirKey.getPublic());

  // Pad to 32 bytes so the KDF input is stable regardless of leading zeros.
  return Buffer.from(sharedBn.toArray('be', 32)).toString('hex');
}

/**
 * Encrypt a plaintext message using AES-256-GCM.
 * @param {string} sharedSecretHex - Output of deriveSharedSecret().
 * @param {string} plaintext
 * @returns {{ ciphertext: string, iv: string, authTag: string }}
 */
export function encryptMessage(sharedSecretHex, plaintext) {
  const key = deriveAesKey(sharedSecretHex);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final()
  ]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted.toString('hex'),
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex')
  };
}

/**
 * Decrypt an AES-256-GCM payload produced by encryptMessage().
 * @param {string} sharedSecretHex
 * @param {{ ciphertext: string, iv: string, authTag: string }} encryptedPayload
 * @returns {string} Decrypted plaintext.
 * @throws {Error} If authentication fails (wrong key or tampered ciphertext).
 */
export function decryptMessage(sharedSecretHex, encryptedPayload) {
  const { ciphertext, iv, authTag } = encryptedPayload;

  if (!ciphertext || !iv || !authTag) {
    throw new Error('Decryption failed: ciphertext, iv, and authTag are required');
  }

  const key = deriveAesKey(sharedSecretHex);
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));

  try {
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(ciphertext, 'hex')),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  } catch {
    throw new Error(
      'Decryption failed: authentication tag mismatch — message may be tampered with or the wrong private key was used'
    );
  }
}
