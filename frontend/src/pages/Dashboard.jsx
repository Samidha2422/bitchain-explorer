import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { LayoutDashboard, Activity, Box, Users } from 'lucide-react';
import * as api from '../lib/api.js';
import { socket } from '../lib/socket.js';

const buildDashboardData = (chain) => {
  const chartData = chain.map((block) => ({
    name: `Block ${block.index}`,
    transactions: block.transactions.length,
    time: new Date(block.timestamp).toLocaleTimeString(),
    difficulty: block.difficulty
  }));

  const totalTxs = chain.reduce((acc, block) => acc + block.transactions.length, 0);

  return {
    chartData,
    stats: {
      blocks: chain.length,
      txs: totalTxs,
      tps: chain.length > 0 ? (totalTxs / (chain.length * 10)).toFixed(2) : '0.00'
    }
  };
};

const Dashboard = () => {
  const [chain, setChain] = useState([]);
  const [chainData, setChainData] = useState([]);
  const [stats, setStats] = useState({ blocks: 0, txs: 0, tps: 0 });

  const applyChain = (nextChain) => {
    const { chartData, stats: nextStats } = buildDashboardData(nextChain);
    setChainData(chartData);
    setStats(nextStats);
  };

  useEffect(() => {
    const fetchChain = async () => {
      try {
        const data = await api.getChain();
        setChain(data.chain);
        applyChain(data.chain);
      } catch (error) {
        console.error("Error fetching chain data:", error);
      }
    };

    fetchChain();

    const handleBlockReceived = (block) => {
      setChain((prev) => {
        if (prev.some((existing) => existing.hash === block.hash)) return prev;
        const next = [...prev, block];
        applyChain(next);
        return next;
      });
    };

    const handleChainReplaced = (newChain) => {
      setChain(newChain);
      applyChain(newChain);
    };

    const handleTransactionReceived = () => {
      // Mempool-only change; re-fetch chain to stay in sync if a block was mined elsewhere.
      fetchChain();
    };

    socket.on('block:received', handleBlockReceived);
    socket.on('chain:replaced', handleChainReplaced);
    socket.on('transaction:received', handleTransactionReceived);

    return () => {
      socket.off('block:received', handleBlockReceived);
      socket.off('chain:replaced', handleChainReplaced);
      socket.off('transaction:received', handleTransactionReceived);
    };
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 mb-8">
        <LayoutDashboard className="w-10 h-10 text-neonGreen" />
        <h2 className="text-4xl font-bold text-white">Network Dashboard</h2>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 border-l-4 border-neonBlue">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-gray-400 font-bold">Total Blocks</h3>
            <Box className="text-neonBlue w-6 h-6" />
          </div>
          <p className="text-4xl font-black text-white">{stats.blocks}</p>
        </div>
        
        <div className="glass-card p-6 border-l-4 border-neonOrange">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-gray-400 font-bold">Total Transactions</h3>
            <Activity className="text-neonOrange w-6 h-6" />
          </div>
          <p className="text-4xl font-black text-white">{stats.txs}</p>
        </div>

        <div className="glass-card p-6 border-l-4 border-neonGreen">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-gray-400 font-bold">Network TPS</h3>
            <Users className="text-neonGreen w-6 h-6" />
          </div>
          <p className="text-4xl font-black text-white">{stats.tps}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <h3 className="text-xl font-bold text-white mb-6">Transactions per Block</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chainData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#8884d8" />
                <YAxis stroke="#8884d8" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a0f', borderColor: '#00d4ff', borderRadius: '8px' }}
                  itemStyle={{ color: '#00d4ff' }}
                />
                <Bar dataKey="transactions" fill="#00d4ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-xl font-bold text-white mb-6">Network Difficulty Trend</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chainData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#8884d8" />
                <YAxis stroke="#8884d8" domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a0f', borderColor: '#f97316', borderRadius: '8px' }}
                  itemStyle={{ color: '#f97316' }}
                />
                <Line type="monotone" dataKey="difficulty" stroke="#f97316" strokeWidth={3} dot={{ r: 4, fill: '#f97316' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
