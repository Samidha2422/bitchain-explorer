import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { LayoutDashboard, Activity, Box, Users } from 'lucide-react';

const Dashboard = () => {
  const [chainData, setChainData] = useState([]);
  const [stats, setStats] = useState({ blocks: 0, txs: 0, tps: 0 });

  useEffect(() => {
    const fetchChain = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/chain');
        const data = await res.json();
        
        // Process data for charts
        const chartData = data.chain.map(block => ({
          name: `Block ${block.index}`,
          transactions: block.transactions.length,
          time: new Date(block.timestamp).toLocaleTimeString(),
          difficulty: block.difficulty
        }));

        const totalTxs = data.chain.reduce((acc, block) => acc + block.transactions.length, 0);

        setChainData(chartData);
        setStats({
          blocks: data.chain.length,
          txs: totalTxs,
          tps: (totalTxs / (data.chain.length * 10)).toFixed(2) // Fake TPS calc for demo
        });

      } catch (error) {
        console.error("Error fetching chain data:", error);
      }
    };

    fetchChain();
    const interval = setInterval(fetchChain, 5000);
    return () => clearInterval(interval);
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
