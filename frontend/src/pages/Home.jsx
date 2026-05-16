import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Layers, ArrowRight } from 'lucide-react';

const Home = () => {
  return (
    <div className="relative min-h-[80vh] flex flex-col items-center justify-center overflow-hidden">
      {/* Background Particles (Simulated with div mapping) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute bg-neonBlue rounded-full opacity-20"
            style={{
              width: Math.random() * 10 + 5 + 'px',
              height: Math.random() * 10 + 5 + 'px',
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
            }}
            animate={{
              y: [0, -100, 0],
              opacity: [0.2, 0.5, 0.2],
            }}
            transition={{
              duration: Math.random() * 5 + 5,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 text-center space-y-8"
      >
        <div className="flex justify-center mb-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          >
            <Layers className="w-24 h-24 text-neonBlue drop-shadow-[0_0_15px_rgba(0,212,255,0.8)]" />
          </motion.div>
        </div>
        
        <h1 className="text-6xl md:text-8xl font-black bg-clip-text text-transparent bg-gradient-to-r from-neonBlue via-purple-500 to-neonOrange drop-shadow-lg">
          BitChain Explorer
        </h1>
        
        <p className="text-xl md:text-2xl text-gray-300 max-w-2xl mx-auto font-light">
          An interactive, educational journey into the core of blockchain technology. Discover Proof of Work, Merkle Trees, and Cryptography.
        </p>
        
        <div className="flex justify-center gap-6 pt-8">
          <Link to="/learn">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-4 bg-neonBlue text-black font-bold rounded-full flex items-center gap-2 shadow-[0_0_20px_rgba(0,212,255,0.4)]"
            >
              Start Learning <ArrowRight className="w-5 h-5" />
            </motion.button>
          </Link>
          <Link to="/explorer">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-4 bg-transparent border-2 border-neonBlue text-neonBlue font-bold rounded-full hover:bg-neonBlue/10"
            >
              Explore Chain
            </motion.button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Home;
