import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import * as d3 from 'd3';

const MerkleTreeVisualizer = () => {
  const [transactions, setTransactions] = useState(['Tx1', 'Tx2', 'Tx3', 'Tx4']);
  const [newTx, setNewTx] = useState('');
  const [treeData, setTreeData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Function to build tree on backend and get the structure
  const buildTree = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/merkle/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: transactions.map(t => ({ data: t })) })
      });
      const data = await res.json();
      
      // Transform backend tree array into hierarchical format for D3
      if (data.tree && data.tree.length > 0) {
          const hierarchicalTree = transformToHierarchy(data.tree);
          setTreeData(hierarchicalTree);
      }
    } catch (error) {
      console.error("Error building tree:", error);
    }
    setLoading(false);
  };

  // Helper to transform 2D array tree into an object hierarchy
  const transformToHierarchy = (treeLevels) => {
      // treeLevels is array of levels, index 0 is leaves, last index is root
      // We will build it top down
      const buildNode = (levelIndex, nodeIndex) => {
          const level = treeLevels[levelIndex];
          const hash = level[nodeIndex];
          
          if (levelIndex === 0) {
              return { name: hash.substring(0, 8) + '...', fullHash: hash };
          }
          
          const leftChildIndex = nodeIndex * 2;
          const rightChildIndex = nodeIndex * 2 + 1;
          
          const children = [];
          if (treeLevels[levelIndex - 1][leftChildIndex]) {
              children.push(buildNode(levelIndex - 1, leftChildIndex));
          }
          if (treeLevels[levelIndex - 1][rightChildIndex]) {
              children.push(buildNode(levelIndex - 1, rightChildIndex));
          } else if (treeLevels[levelIndex - 1][leftChildIndex]) {
               // Duplicate left child logic if right is missing
              children.push(buildNode(levelIndex - 1, leftChildIndex));
          }

          if (children.length > 0) {
              return { name: hash.substring(0, 8) + '...', fullHash: hash, children };
          }
          return { name: hash.substring(0, 8) + '...', fullHash: hash };
      };

      return buildNode(treeLevels.length - 1, 0);
  };

  useEffect(() => {
    buildTree();
  }, [transactions]);

  const addTransaction = (e) => {
    e.preventDefault();
    if (newTx) {
      setTransactions([...transactions, newTx]);
      setNewTx('');
    }
  };

  const deleteTransaction = (idxToRemove) => {
    setTransactions(transactions.filter((_, idx) => idx !== idxToRemove));
  };

  const getNodeColor = (node) => {
    if (node.depth === 0) return '#f97316'; // Neon Orange for Root
    if (!node.children) return '#00ff88'; // Neon Green for Leaves
    return '#00d4ff'; // Neon Blue for Internal Nodes
  };

  // D3 Layout preparation
  const { nodes, links } = useMemo(() => {
    if (!treeData) return { nodes: [], links: [] };
    const root = d3.hierarchy(treeData);
    const treeLayout = d3.tree().size([800, 400]); // width, height
    treeLayout(root);
    return { nodes: root.descendants(), links: root.links() };
  }, [treeData]);

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-neonGreen mb-4">Merkle Tree Visualizer</h2>
        <p className="text-gray-400">See how transactions are hashed and paired up to the Merkle Root.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="glass-card p-6 lg:col-span-1">
          <h3 className="text-xl font-semibold mb-4 text-neonBlue">Transactions</h3>
          <form onSubmit={addTransaction} className="flex gap-2 mb-4">
            <input 
              type="text" 
              value={newTx} 
              onChange={(e) => setNewTx(e.target.value)}
              className="flex-1 bg-black/50 border border-gray-600 rounded p-2 text-white focus:outline-none focus:border-neonBlue"
              placeholder="Enter tx data..."
            />
            <button type="submit" className="bg-neonBlue text-black px-4 py-2 rounded font-bold hover:bg-cyan-400">Add</button>
          </form>
          <ul className="space-y-2 max-h-96 overflow-y-auto">
            {transactions.map((tx, idx) => (
              <li key={idx} className="bg-white/5 p-2 rounded flex items-center justify-between">
                <span className="truncate mr-2">{tx}</span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-gray-500">Idx: {idx}</span>
                  <button 
                    onClick={() => deleteTransaction(idx)}
                    className="text-red-400 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card p-6 lg:col-span-2 overflow-x-auto">
          {loading ? (
             <div className="flex justify-center items-center h-full">
                 <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neonGreen"></div>
             </div>
          ) : (
             <svg width="100%" height="500" viewBox="-50 -50 900 500">
               <g>
                 {links.map((link, i) => (
                   <motion.path
                     key={i}
                     d={`M${link.source.x},${link.source.y} C${link.source.x},${(link.source.y + link.target.y) / 2} ${link.target.x},${(link.source.y + link.target.y) / 2} ${link.target.x},${link.target.y}`}
                     fill="none"
                     stroke="rgba(255, 255, 255, 0.2)"
                     strokeWidth="2"
                     initial={{ pathLength: 0 }}
                     animate={{ pathLength: 1 }}
                     transition={{ duration: 1, delay: i * 0.1 }}
                   />
                 ))}
                 {nodes.map((node, i) => (
                   <motion.g 
                     key={`${node.data.fullHash}-${i}`} 
                     initial={{ scale: 0, opacity: 0, x: node.x, y: node.y }}
                     animate={{ scale: 1, opacity: 1, x: node.x, y: node.y }}
                     transition={{ duration: 0.5, delay: i * 0.1 }}
                   >
                     <circle r="20" fill="#0a0a0f" stroke={getNodeColor(node)} strokeWidth="2" />
                     <text 
                       dy="5" 
                       textAnchor="middle" 
                       fill="white" 
                       fontSize="10"
                       className="font-mono"
                     >
                       {node.data.name}
                     </text>
                     <title>{node.data.fullHash}</title>
                   </motion.g>
                 ))}
               </g>
             </svg>
          )}
        </div>
      </div>
    </div>
  );
};

export default MerkleTreeVisualizer;
