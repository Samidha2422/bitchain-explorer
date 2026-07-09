import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Pickaxe, Server, Cpu } from 'lucide-react';
import * as api from '../lib/api.js';
import { socket } from '../lib/socket.js';

const txId = (tx) => JSON.stringify(tx);

const MiningSimulator = () => {
  const [mempool, setMempool] = useState([]);
  const [isMining, setIsMining] = useState(false);
  const [miningResult, setMiningResult] = useState(null);
  const [nonceAnimation, setNonceAnimation] = useState(0);

  const fetchMempool = async () => {
    try {
      const data = await api.getMempool();
      setMempool(data);
    } catch (error) {
      console.error("Error fetching mempool:", error);
    }
  };

  useEffect(() => {
    fetchMempool();

    const handleTransactionReceived = (transaction) => {
      setMempool((prev) => {
        if (prev.some((existing) => txId(existing) === txId(transaction))) return prev;
        return [...prev, transaction];
      });
    };

    const handleBlockReceived = (block) => {
      const includedIds = new Set(block.transactions.map((tx) => txId(tx)));
      setMempool((prev) => prev.filter((tx) => !includedIds.has(txId(tx))));
      setMiningResult(block);
    };

    socket.on('transaction:received', handleTransactionReceived);
    socket.on('block:received', handleBlockReceived);

    return () => {
      socket.off('transaction:received', handleTransactionReceived);
      socket.off('block:received', handleBlockReceived);
    };
  }, []);

  useEffect(() => {
    let interval;
    if (isMining) {
      interval = setInterval(() => {
        setNonceAnimation(prev => prev + Math.floor(Math.random() * 1000));
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isMining]);

  const handleMine = async () => {
    setIsMining(true);
    setMiningResult(null);
    try {
      const data = await api.mineBlock('Miner1_Simulated_Address');
      
      // Simulate mining time for UI effect even if backend is fast
      setTimeout(() => {
        setIsMining(false);
        setMiningResult(data.block);
        fetchMempool(); // Update mempool immediately
      }, 2000);

    } catch (error) {
      console.error("Error mining:", error);
      setIsMining(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-neonOrange flex items-center justify-center gap-3 mb-4">
          <Pickaxe className="w-10 h-10" /> Mining Simulator
        </h2>
        <p className="text-gray-400">Execute Proof of Work to validate transactions and earn BTC rewards.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <h3 className="text-2xl font-bold text-neonBlue mb-4 flex items-center gap-2">
            <Server /> Mempool (Pending Txs)
          </h3>
          <div className="bg-black/50 rounded-lg p-4 h-64 overflow-y-auto font-mono text-sm border border-white/10">
            {mempool.length === 0 ? (
              <p className="text-gray-500 italic flex items-center justify-center h-full">No pending transactions</p>
            ) : (
              <ul className="space-y-2">
                {mempool.map((tx, idx) => (
                  <li key={idx} className="border-b border-white/10 pb-2 mb-2 last:border-0 text-gray-300">
                    <span className="text-neonBlue">Sender:</span> {tx.sender.substring(0,10)}... <br/>
                    <span className="text-neonOrange">Recipient:</span> {tx.recipient.substring(0,10)}... <br/>
                    <span className="text-neonGreen">Amount:</span> {tx.amount} BTC
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="glass-card p-6 flex flex-col items-center justify-center space-y-6">
           <div className="relative">
             <Cpu className={`w-32 h-32 ${isMining ? 'text-neonOrange animate-pulse' : 'text-gray-600'}`} />
             {isMining && (
                 <motion.div 
                   animate={{ rotate: 360 }}
                   transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                   className="absolute inset-0 border-4 border-dashed border-neonOrange rounded-full"
                 />
             )}
           </div>

           <div className="h-16 flex items-center justify-center">
             {isMining ? (
                 <div className="text-center font-mono">
                     <p className="text-neonBlue mb-1">Calculating Hash...</p>
                     <p className="text-2xl text-white">Nonce: {nonceAnimation}</p>
                 </div>
             ) : (
                 <div className="text-center text-gray-400">
                     Ready to mine next block.
                 </div>
             )}
           </div>

           <button 
             onClick={handleMine}
             disabled={isMining || mempool.length === 0}
             className={`px-8 py-4 rounded-full font-bold text-xl transition-all shadow-lg flex items-center gap-2
               ${isMining 
                 ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                 : mempool.length === 0 
                   ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                   : 'bg-neonOrange text-black hover:scale-105 hover:shadow-[0_0_20px_rgba(249,115,22,0.6)]'
               }
             `}
           >
             <Pickaxe /> {isMining ? 'Mining...' : 'Mine Block'}
           </button>

           {miningResult && !isMining && (
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="w-full bg-neonGreen/10 border border-neonGreen/30 rounded-lg p-4 text-center mt-4"
             >
               <h4 className="text-neonGreen font-bold mb-2">Block Successfully Mined!</h4>
               <p className="text-sm font-mono text-gray-300 break-all mb-2">Hash: {miningResult.hash}</p>
               <p className="text-sm text-neonOrange font-mono">Final Nonce: {miningResult.nonce}</p>
               <p className="text-sm text-yellow-400 mt-2 font-bold">+6.25 BTC Reward added to your address</p>
             </motion.div>
           )}
        </div>
      </div>
    </div>
  );
};

export default MiningSimulator;
