import React from 'react';
import { motion } from 'framer-motion';
import { Car } from 'lucide-react';

const SplashScreen = () => {
  return (
    <div className="fixed inset-0 bg-primary flex flex-col items-center justify-center z-50">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center"
      >
        <div className="w-20 h-20 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/20 mb-6">
          <Car className="text-white w-10 h-10" />
        </div>
        <h1 className="text-white text-2xl font-bold tracking-tight">Car Care Centered</h1>
        <p className="text-white/60 text-sm mt-2">Premium Care for Amman</p>
      </motion.div>
      
      <motion.div 
        className="absolute bottom-12 w-12 h-1 w-12 bg-white/10 rounded-full overflow-hidden"
      >
        <motion.div 
          className="h-full bg-accent"
          animate={{ x: [-48, 48] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
        />
      </motion.div>
    </div>
  );
};

export default SplashScreen;
