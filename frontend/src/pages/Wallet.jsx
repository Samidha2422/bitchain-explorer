import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet as WalletIcon, Send, Copy, CheckCircle } from 'lucide-react';

const Wallet = () => {
  const [address, setAddress] = useState(null);
  const [balance, setBalance] = useState(100); // Demo balance
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(null);
  const [copied, setCopied] = useState(false);

  const createWallet = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/wallet/create', { method: 'POST' });
      const data = await res.json();
      setAddress(data.address);
      setBalance(100); // Reset demo balance
    } catch (error) {
      console.error("Error creating wallet", error);
    }
  };

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const sendTransaction = async (e) => {
    e.preventDefault();
    if (!address) {
      setStatus({ type: 'error', msg: "Create a wallet first." });
      return;
    }
    if (!recipient || !amount) {
      setStatus({ type: 'error', msg: "Please fill all fields." });
      return;
    }
    if (Number(amount) > balance) {
      setStatus({ type: 'error', msg: "Insufficient balance." });
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: address, recipient, amount })
      });
      
      if (res.ok) {
        setStatus({ type: 'success', msg: "Transaction sent to mempool!" });
        setBalance(prev => prev - Number(amount));
        setRecipient('');
        setAmount('');
      } else {
        setStatus({ type: 'error', msg: "Transaction failed." });
      }
    } catch (error) {
       setStatus({ type: 'error', msg: "Network error." });
    }
    
    setTimeout(() => setStatus(null), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-neonBlue flex items-center justify-center gap-3 mb-4">
          <WalletIcon className="w-10 h-10" /> Web3 Wallet
        </h2>
        <p className="text-gray-400">Generate a demo address and send transactions to the network.</p>
      </div>

      {!address ? (
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center space-y-6">
          <WalletIcon className="w-24 h-24 text-gray-600 mb-4" />
          <h3 className="text-2xl text-white font-bold">No Wallet Found</h3>
          <p className="text-gray-400">Create a new wallet to interact with BitChain.</p>
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={createWallet}
            className="px-8 py-4 bg-neonBlue text-black font-bold rounded-full shadow-[0_0_15px_rgba(0,212,255,0.4)]"
          >
            Create Demo Wallet
          </motion.button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Wallet Info */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-8 bg-gradient-to-br from-white/5 to-neonBlue/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <WalletIcon className="w-32 h-32" />
            </div>
            <h3 className="text-gray-400 mb-2 uppercase tracking-wider text-sm font-bold">Your Balance</h3>
            <div className="text-5xl font-black text-white mb-8">
              {balance.toFixed(2)} <span className="text-neonBlue text-2xl">BTC</span>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm text-gray-400">Wallet Address</h4>
              <div className="flex items-center gap-2 bg-black/40 p-3 rounded border border-white/10 break-all font-mono text-sm text-gray-300">
                {address}
                <button onClick={copyAddress} className="ml-auto text-gray-400 hover:text-white transition-colors" title="Copy Address">
                  {copied ? <CheckCircle className="w-5 h-5 text-neonGreen" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Send Form */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-8">
            <h3 className="text-2xl font-bold mb-6 flex items-center gap-2"><Send className="w-6 h-6" /> Send Bitcoin</h3>
            
            <form onSubmit={sendTransaction} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Recipient Address</label>
                <input 
                  type="text" 
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonBlue font-mono"
                  placeholder="1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Amount (BTC)</label>
                <input 
                  type="number" 
                  step="0.0001"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-black/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-neonBlue font-mono"
                  placeholder="0.00"
                />
              </div>

              {status && (
                <div className={`p-3 rounded text-sm font-bold ${status.type === 'success' ? 'bg-neonGreen/20 text-neonGreen' : 'bg-red-500/20 text-red-400'}`}>
                  {status.msg}
                </div>
              )}

              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-4 bg-neonBlue text-black font-bold rounded mt-4 hover:bg-cyan-400 transition-colors"
              >
                Send Transaction
              </motion.button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Wallet;
