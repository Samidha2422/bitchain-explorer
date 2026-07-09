import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet as WalletIcon, Send, Copy, CheckCircle, Lock, Unlock } from 'lucide-react';
import * as api from '../lib/api.js';

const CopyField = ({ label, value, sensitive = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-2">
      <h4 className="text-sm text-gray-400">
        {label}
        {sensitive && (
          <span className="ml-2 text-red-400 text-xs uppercase tracking-wide">
            Sensitive — local simulator only
          </span>
        )}
      </h4>
      <div className={`flex items-center gap-2 bg-black/40 p-3 rounded border break-all font-mono text-sm text-gray-300 ${sensitive ? 'border-red-500/30' : 'border-white/10'}`}>
        {value}
        <button
          type="button"
          onClick={handleCopy}
          className="ml-auto shrink-0 text-gray-400 hover:text-white transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
          title={`Copy ${label}`}
        >
          {copied ? <CheckCircle className="w-5 h-5 text-neonGreen" /> : <Copy className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

const Wallet = () => {
  const [wallet, setWallet] = useState(null);
  const [balance, setBalance] = useState(100);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientPublicKey, setRecipientPublicKey] = useState('');
  const [amount, setAmount] = useState('0.0001');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [txJson, setTxJson] = useState('');
  const [decryptPrivateKey, setDecryptPrivateKey] = useState('');
  const [decryptedText, setDecryptedText] = useState(null);
  const [decryptError, setDecryptError] = useState(null);

  const createWallet = async () => {
    if (isGenerating) return;

    setIsGenerating(true);
    setStatus(null);

    try {
      const data = await api.generateWallet();
      setWallet(data);
      setBalance(100);
      setDecryptPrivateKey(data.privateKey);
      setStatus({ type: 'success', msg: 'Wallet generated with real secp256k1 keypair.' });
    } catch (error) {
      setStatus({ type: 'error', msg: error.message || 'Failed to generate wallet.' });
    } finally {
      setIsGenerating(false);
    }

    setTimeout(() => setStatus(null), 5000);
  };

  const sendTransaction = async (e) => {
    e.preventDefault();
    if (!wallet) {
      setStatus({ type: 'error', msg: 'Generate a wallet first.' });
      return;
    }
    if (!recipientAddress || !amount) {
      setStatus({ type: 'error', msg: 'Recipient address and amount are required.' });
      return;
    }
    if (message.trim() && !recipientPublicKey.trim()) {
      setStatus({ type: 'error', msg: 'Recipient public key is required to encrypt a message.' });
      return;
    }
    if (Number(amount) <= 0) {
      setStatus({ type: 'error', msg: 'Amount must be greater than 0.' });
      return;
    }
    if (Number(amount) > balance) {
      setStatus({ type: 'error', msg: 'Insufficient balance.' });
      return;
    }

    try {
      const transaction = {
        sender: wallet.address,
        recipient: recipientAddress,
        amount: Number(amount)
      };

      if (message.trim()) {
        const encryptedPayload = await api.encryptMessage({
          senderPrivateKey: wallet.privateKey,
          recipientPublicKey: recipientPublicKey.trim(),
          message: message.trim()
        });

        transaction.encryptedMessage = {
          ...encryptedPayload,
          senderPublicKey: wallet.publicKey
        };
      }

      await api.postTransaction(transaction);

      setStatus({
        type: 'success',
        msg: message.trim()
          ? 'Encrypted transaction sent to mempool!'
          : 'Transaction sent to mempool!'
      });
      setBalance((prev) => prev - Number(amount));
      setRecipientAddress('');
      setRecipientPublicKey('');
      setMessage('');
      setAmount('0.0001');
    } catch (error) {
      setStatus({ type: 'error', msg: error.message || 'Transaction failed.' });
    }

    setTimeout(() => setStatus(null), 4000);
  };

  const handleDecrypt = async (e) => {
    e.preventDefault();
    setDecryptedText(null);
    setDecryptError(null);

    try {
      const parsed = JSON.parse(txJson);
      const encryptedMessage = parsed.encryptedMessage || parsed;

      if (!encryptedMessage?.ciphertext || !encryptedMessage?.iv || !encryptedMessage?.authTag) {
        throw new Error('JSON must include encryptedMessage with ciphertext, iv, and authTag.');
      }

      if (!encryptedMessage.senderPublicKey?.trim()) {
        throw new Error(
          'Pasted transaction is missing senderPublicKey — paste the full transaction object, not just the encryptedMessage.'
        );
      }

      const privateKey = decryptPrivateKey.trim() || wallet?.privateKey;
      if (!privateKey) {
        throw new Error('Enter your private key or generate a wallet first.');
      }

      const result = await api.decryptMessage({
        recipientPrivateKey: privateKey,
        senderPublicKey: encryptedMessage.senderPublicKey,
        encryptedPayload: {
          ciphertext: encryptedMessage.ciphertext,
          iv: encryptedMessage.iv,
          authTag: encryptedMessage.authTag
        }
      });

      setDecryptedText(result.message);
    } catch (error) {
      setDecryptError(error.message || 'Decryption failed.');
    }
  };

  return (
    <div className="wallet-page max-w-5xl mx-auto space-y-8 relative z-10">
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl font-bold text-neonBlue flex items-center justify-center gap-3 mb-4">
          <WalletIcon className="w-10 h-10" /> Web3 Wallet
        </h2>
        <p className="text-gray-400 px-2">
          Real secp256k1 keypairs with optional ECDH + AES-GCM encrypted messages.
        </p>
      </div>

      {!wallet ? (
        <div className="wallet-empty-card glass-card p-6 sm:p-12 flex flex-col items-center justify-center text-center space-y-6">
          <WalletIcon className="w-24 h-24 text-gray-600 mb-4 pointer-events-none" aria-hidden="true" />
          <h3 className="text-2xl text-white font-bold">No Wallet Found</h3>
          <p className="text-gray-400 max-w-lg px-2">
            Generate a local keypair to send transactions and encrypted messages.
            Private keys stay in your browser — this is an educational simulator, not real custody.
          </p>

          {status && (
            <div
              role="alert"
              className={`w-full max-w-lg p-3 rounded text-sm font-bold ${
                status.type === 'success' ? 'bg-neonGreen/20 text-neonGreen' : 'bg-red-500/20 text-red-400'
              }`}
            >
              {status.msg}
            </div>
          )}

          <button
            type="button"
            onClick={createWallet}
            disabled={isGenerating}
            className="wallet-generate-btn px-8 py-4 bg-neonBlue text-black font-bold rounded-full shadow-[0_0_15px_rgba(0,212,255,0.4)] active:scale-95 transition-transform"
            aria-label="Generate wallet"
          >
            {isGenerating ? 'Generating...' : 'Generate Wallet'}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-6 sm:p-8 bg-gradient-to-br from-white/5 to-neonBlue/10 space-y-6 relative z-10"
            >
              <div>
                <h3 className="text-gray-400 mb-2 uppercase tracking-wider text-sm font-bold">Your Balance</h3>
                <div className="text-4xl sm:text-5xl font-black text-white">
                  {balance.toFixed(4)} <span className="text-neonBlue text-2xl">BTC</span>
                </div>
              </div>

              <CopyField label="Address" value={wallet.address} />
              <CopyField label="Public Key" value={wallet.publicKey} />
              <CopyField label="Private Key" value={wallet.privateKey} sensitive />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-6 sm:p-8 relative z-10"
            >
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Send className="w-6 h-6" /> Send Transaction
              </h3>

              <form onSubmit={sendTransaction} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Recipient Address</label>
                  <input
                    type="text"
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonBlue font-mono text-base"
                    placeholder="1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    Recipient Public Key <span className="text-gray-500">(required for encrypted messages)</span>
                  </label>
                  <input
                    type="text"
                    value={recipientPublicKey}
                    onChange={(e) => setRecipientPublicKey(e.target.value)}
                    className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonBlue font-mono text-xs"
                    placeholder="04abc..."
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Amount (BTC)</label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonBlue font-mono text-base"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Even message-only sends need a small positive amount (e.g. 0.0001 BTC) because
                    chain validation requires amount &gt; 0.
                  </p>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1 flex items-center gap-1">
                    <Lock className="w-4 h-4" /> Optional Encrypted Message
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonBlue text-base"
                    placeholder="Leave empty for a plain transfer..."
                  />
                </div>

                {status && (
                  <div
                    role="alert"
                    className={`p-3 rounded text-sm font-bold ${
                      status.type === 'success' ? 'bg-neonGreen/20 text-neonGreen' : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {status.msg}
                  </div>
                )}

                <button
                  type="submit"
                  className="wallet-action-btn w-full py-4 bg-neonBlue text-black font-bold rounded hover:bg-cyan-400 active:scale-[0.98] transition-transform"
                >
                  Send Transaction
                </button>
              </form>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 sm:p-8 relative z-10"
          >
            <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Unlock className="w-6 h-6" /> Decrypt Message
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              Paste a transaction JSON from the explorer or mempool. Only the recipient&apos;s private key can decrypt.
            </p>

            <form onSubmit={handleDecrypt} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Transaction JSON</label>
                <textarea
                  value={txJson}
                  onChange={(e) => setTxJson(e.target.value)}
                  rows={5}
                  className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonOrange font-mono text-xs"
                  placeholder='{"sender":"...","recipient":"...","amount":0.0001,"encryptedMessage":{"ciphertext":"...","iv":"...","authTag":"...","senderPublicKey":"..."}}'
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Your Private Key <span className="text-gray-500">(defaults to generated wallet)</span>
                </label>
                <input
                  type="text"
                  value={decryptPrivateKey}
                  onChange={(e) => setDecryptPrivateKey(e.target.value)}
                  className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonOrange font-mono text-xs"
                  placeholder={wallet?.privateKey ? 'Using wallet private key' : 'Paste private key'}
                />
              </div>

              {decryptedText && (
                <div className="p-4 bg-neonGreen/10 border border-neonGreen/30 rounded text-neonGreen font-mono text-sm">
                  <strong>Decrypted:</strong> {decryptedText}
                </div>
              )}

              {decryptError && (
                <div role="alert" className="p-4 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-sm">
                  {decryptError}
                </div>
              )}

              <button
                type="submit"
                className="wallet-action-btn px-6 py-3 bg-neonOrange text-black font-bold rounded hover:bg-orange-400 active:scale-[0.98] transition-transform"
              >
                Decrypt Message
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Wallet;
