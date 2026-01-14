import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import '../styles/PeekCardModal.css';

const PeekCardModal = ({ card, duration = 4000, onComplete }) => {
  const [timeLeft, setTimeLeft] = useState(duration / 1000);

  useEffect(() => {
    console.log('[PeekCardModal] Affichage carte:', card);
    
    // Timer
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        const newTime = prev - 0.1;
        if (newTime <= 0) {
          clearInterval(interval);
          if (onComplete) onComplete();
          return 0;
        }
        return newTime;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [duration, onComplete, card]);

  return (
    <AnimatePresence>
      <motion.div
        className="peek-card-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="peek-card-container"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          <div className="peek-card-title">
            👁️ Carte révélée
          </div>
          
          <div className="peek-card-display">
            <Card
              card={card}
              isVisible={true}
              size="large"
            />
          </div>
          
          <div className="peek-card-timer">
            {timeLeft.toFixed(1)}s
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default PeekCardModal;
