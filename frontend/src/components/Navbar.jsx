import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, Network, Blocks, Pickaxe, Wallet, LayoutDashboard, GraduationCap } from 'lucide-react';

const Navbar = () => {
  return (
    <nav className="glass-card fixed top-0 w-full z-50 px-6 py-4 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2 text-neonBlue font-bold text-2xl tracking-wider">
        <Layers className="w-8 h-8" />
        <span>BitChain</span>
      </Link>
      
      <div className="flex items-center gap-6 text-sm font-medium">
        <Link to="/explorer" className="flex items-center gap-2 hover:text-neonBlue transition-colors">
          <Blocks className="w-4 h-4" /> Explorer
        </Link>
        <Link to="/merkle" className="flex items-center gap-2 hover:text-neonGreen transition-colors">
          <Network className="w-4 h-4" /> Merkle Tree
        </Link>
        <Link to="/mining" className="flex items-center gap-2 hover:text-neonOrange transition-colors">
          <Pickaxe className="w-4 h-4" /> Mine
        </Link>
        <Link to="/wallet" className="flex items-center gap-2 hover:text-neonBlue transition-colors">
          <Wallet className="w-4 h-4" /> Wallet
        </Link>
        <Link to="/dashboard" className="flex items-center gap-2 hover:text-neonGreen transition-colors">
          <LayoutDashboard className="w-4 h-4" /> Dashboard
        </Link>
        <Link to="/learn" className="flex items-center gap-2 hover:text-neonOrange transition-colors">
          <GraduationCap className="w-4 h-4" /> Learn
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
