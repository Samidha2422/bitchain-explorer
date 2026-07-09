import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Blocks, Search, ChevronDown, ChevronUp } from 'lucide-react';
import * as api from '../lib/api.js';
import { socket } from '../lib/socket.js';

const BlockchainExplorer = () => {
  const [chain, setChain] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedBlock, setExpandedBlock] = useState(null);
  const [searchHash, setSearchHash] = useState('');

  const fetchChain = async () => {
    try {
      const data = await api.getChain();
      setChain(data.chain);
    } catch (error) {
      console.error("Error fetching chain:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchChain();

    const handleBlockReceived = (block) => {
      setChain((prev) => {
        if (prev.some((existing) => existing.hash === block.hash)) return prev;
        return [...prev, block];
      });
    };

    const handleChainReplaced = (newChain) => {
      setChain(newChain);
    };

    socket.on('block:received', handleBlockReceived);
    socket.on('chain:replaced', handleChainReplaced);

    return () => {
      socket.off('block:received', handleBlockReceived);
      socket.off('chain:replaced', handleChainReplaced);
    };
  }, []);

  const filteredChain = searchHash 
    ? chain.filter(b => b.hash.includes(searchHash) || b.index.toString() === searchHash)
    : chain;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-4xl font-bold text-neonBlue flex items-center gap-2">
            <Blocks /> Blockchain Explorer
          </h2>
          <p className="text-gray-400 mt-2">Live view of the BitChain ledger.</p>
        </div>
        <div className="relative w-full md:w-96">
          <input 
            type="text" 
            placeholder="Search by block hash or index..." 
            value={searchHash}
            onChange={(e) => setSearchHash(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-white focus:outline-none focus:border-neonBlue"
          />
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neonBlue"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Reverse chain to show latest first */}
          {[...filteredChain].reverse().map((block, i) => (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              key={block.hash} 
              className="glass-card overflow-hidden"
            >
              <div 
                className="p-6 cursor-pointer flex flex-col md:flex-row items-center justify-between hover:bg-white/5 transition-colors"
                onClick={() => setExpandedBlock(expandedBlock === block.index ? null : block.index)}
              >
                <div className="flex items-center gap-4">
                  <div className="bg-neonBlue/20 text-neonBlue font-bold w-12 h-12 rounded-full flex items-center justify-center text-xl">
                    {block.index}
                  </div>
                  <div>
                    <h3 className="text-xl font-mono text-white truncate max-w-[200px] md:max-w-md" title={block.hash}>
                      {block.hash.substring(0, 20)}...
                    </h3>
                    <p className="text-sm text-gray-400">
                      Mined: {new Date(block.timestamp).toLocaleString()} | Txs: {block.transactions.length}
                    </p>
                  </div>
                </div>
                <div className="text-neonOrange font-mono text-sm">
                  Nonce: {block.nonce}
                </div>
                {expandedBlock === block.index ? <ChevronUp /> : <ChevronDown />}
              </div>
              
              {/* Expanded Details */}
              {expandedBlock === block.index && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="p-6 bg-black/40 border-t border-white/10 space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono break-all">
                    <div>
                      <span className="text-gray-400">Previous Hash:</span><br/>
                      <span className="text-neonBlue">{block.previousHash || 'Genesis'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Merkle Root:</span><br/>
                      <span className="text-neonGreen">{block.merkleRoot || 'N/A'}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <h4 className="text-lg text-white mb-2 border-b border-white/10 pb-2">Transactions</h4>
                    {block.transactions.length > 0 ? (
                      <ul className="space-y-2 max-h-48 overflow-y-auto pr-2">
                        {block.transactions.map((tx, idx) => (
                          <li key={idx} className="bg-white/5 p-3 rounded flex justify-between">
                            <span className="text-gray-300 w-1/3 truncate" title={tx.sender}>{tx.sender}</span>
                            <span className="text-neonGreen w-1/3 text-center">→ {tx.amount} BTC →</span>
                            <span className="text-gray-300 w-1/3 text-right truncate" title={tx.recipient}>{tx.recipient}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-gray-500 italic">No transactions</p>
                    )}
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}
          {filteredChain.length === 0 && (
             <div className="text-center text-gray-500 py-12">No blocks found matching search.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default BlockchainExplorer;
