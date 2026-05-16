import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import MerkleTreeVisualizer from './pages/MerkleTreeVisualizer';
import BlockchainExplorer from './pages/BlockchainExplorer';
import MiningSimulator from './pages/MiningSimulator';
import Wallet from './pages/Wallet';
import Dashboard from './pages/Dashboard';
import Learn from './pages/Learn';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background text-white font-sans selection:bg-neonBlue selection:text-white">
        <Navbar />
        <main className="pt-20 pb-10 px-6 max-w-7xl mx-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/merkle" element={<MerkleTreeVisualizer />} />
            <Route path="/explorer" element={<BlockchainExplorer />} />
            <Route path="/mining" element={<MiningSimulator />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/learn" element={<Learn />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
