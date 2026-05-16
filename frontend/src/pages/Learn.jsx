import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ShieldCheck, Network, Cpu, Key } from 'lucide-react';

const topics = [
  {
    id: 'blockchain',
    title: 'Blockchain Basics',
    icon: <Network className="w-8 h-8 text-neonBlue" />,
    color: 'bg-neonBlue',
    content: "A blockchain is a distributed digital ledger. It consists of 'blocks' of data that are chained together securely using cryptography. Once data is recorded inside a block, it cannot be altered without changing all subsequent blocks and achieving consensus from the network."
  },
  {
    id: 'sha256',
    title: 'SHA-256 Hashing',
    icon: <Key className="w-8 h-8 text-neonOrange" />,
    color: 'bg-neonOrange',
    content: "Hashing is like a digital fingerprint. SHA-256 (Secure Hash Algorithm 256-bit) takes an input of any size and produces a fixed-size string of 64 characters. Even a tiny change in the input produces a completely different hash, making it perfect for verifying data integrity."
  },
  {
    id: 'pow',
    title: 'Proof of Work (PoW)',
    icon: <Cpu className="w-8 h-8 text-neonGreen" />,
    color: 'bg-neonGreen',
    content: "Proof of Work is the consensus mechanism used by Bitcoin. Miners compete to solve a complex mathematical puzzle (finding a hash with a specific number of leading zeros). This requires significant computational power, securing the network from attacks."
  },
  {
    id: 'merkle',
    title: 'Merkle Trees',
    icon: <ShieldCheck className="w-8 h-8 text-purple-500" />,
    color: 'bg-purple-500',
    content: "A Merkle Tree is a data structure used to efficiently summarize and verify large sets of data. Transactions are paired and hashed recursively until a single 'Root Hash' remains. This allows nodes to verify if a transaction is included in a block without downloading the entire block."
  }
];

const Learn = () => {
  const [activeTopic, setActiveTopic] = useState(topics[0]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="text-center mb-12">
        <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-neonBlue to-neonGreen flex items-center justify-center gap-4">
          <BookOpen className="text-white w-12 h-12" /> Blockchain Academy
        </h2>
        <p className="text-gray-400 mt-4 text-lg">Master the core concepts behind Bitcoin and decentralized networks.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Navigation Sidebar */}
        <div className="md:col-span-4 space-y-4">
          {topics.map((topic) => (
            <motion.div
              key={topic.id}
              whileHover={{ scale: 1.02, x: 5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTopic(topic)}
              className={`cursor-pointer glass-card p-4 flex items-center gap-4 transition-colors ${
                activeTopic.id === topic.id ? 'bg-white/10 border-l-4 border-white' : 'hover:bg-white/5'
              }`}
            >
              {topic.icon}
              <span className={`font-bold ${activeTopic.id === topic.id ? 'text-white' : 'text-gray-400'}`}>
                {topic.title}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Content Area */}
        <div className="md:col-span-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTopic.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="glass-card p-8 min-h-[400px] relative overflow-hidden"
            >
              {/* Background accent */}
              <div className={`absolute -top-20 -right-20 w-64 h-64 rounded-full blur-[100px] opacity-20 ${activeTopic.color}`}></div>
              
              <div className="flex items-center gap-4 mb-6 relative z-10">
                {activeTopic.icon}
                <h3 className="text-3xl font-bold text-white">{activeTopic.title}</h3>
              </div>
              
              <div className="text-lg text-gray-300 leading-relaxed relative z-10">
                {activeTopic.content}
              </div>

              {/* Interactive Visualizations placeholder based on topic */}
              <div className="mt-8 relative z-10 bg-black/40 p-6 rounded-lg border border-white/10">
                <h4 className="text-sm uppercase text-gray-500 font-bold mb-4 tracking-wider">Concept Visualization</h4>
                {activeTopic.id === 'sha256' && (
                  <div className="font-mono text-sm text-neonOrange break-all">
                    Input: "Hello World"<br/>
                    Output: a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e
                  </div>
                )}
                {activeTopic.id === 'blockchain' && (
                  <div className="flex justify-center items-center gap-2 text-neonBlue">
                     <span className="p-2 border border-neonBlue rounded">Block 0</span>
                     <span>→</span>
                     <span className="p-2 border border-neonBlue rounded">Block 1</span>
                     <span>→</span>
                     <span className="p-2 border border-neonBlue rounded text-white/50 border-white/50">Block 2 (Pending)</span>
                  </div>
                )}
                {activeTopic.id === 'merkle' && (
                  <div className="text-center text-purple-400">
                    Navigate to the <span className="font-bold underline cursor-pointer">Merkle Tree Visualizer</span> to see it in action.
                  </div>
                )}
                {activeTopic.id === 'pow' && (
                  <div className="text-center text-neonGreen">
                     Target: 000xxxxxxxx...<br/>
                     Nonce: 48291 <br/>
                     Hash: 000f2a9b...
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Learn;
