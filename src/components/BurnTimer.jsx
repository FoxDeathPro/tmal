import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import '../styles/BurnTimer.css';

const BurnTimer = ({ card, duration, onComplete }) => {
  const [timeLeft, setTimeLeft] = useState(duration / 1000); // En secondes
  const onCompleteRef = useRef(onComplete);

  // Mettre à jour la ref quand onComplete change
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    console.log('[BurnTimer] ⏱️ Démarrage timer UNE SEULE FOIS:', duration / 1000, 'secondes');
    
    // Compte à rebours
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const newTime = prev - 0.1;
        if (newTime <= 0) {
          console.log('[BurnTimer] ⏰ Timer terminé ! Appel onComplete');
          clearInterval(interval);
          if (onCompleteRef.current) {
            console.log('[BurnTimer] ✅ onComplete existe, appel...');
            onCompleteRef.current();
          } else {
            console.log('[BurnTimer] ❌ onComplete n\'existe pas !');
          }
          return 0;
        }
        return newTime;
      });
    }, 100); // Update toutes les 100ms pour fluidité

    return () => {
      console.log('[BurnTimer] 🗑️ Nettoyage du timer');
      clearInterval(interval);
    };
  }, []); // AUCUNE dépendance - ne se lance qu'une fois !

  const percentage = (timeLeft / (duration / 1000)) * 100;

  return (
    <AnimatePresence>
      <motion.div
        className="burn-timer-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="burn-timer-banner"
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
        >
          <div className="burn-icon">🔥</div>
          <div className="burn-content">
            <div className="burn-title">BURN !</div>
            <div className="burn-instructions">
              Cliquez sur une carte de même valeur pour la brûler
            </div>
            <div className="burn-card-info">
              Carte à brûler : <strong>{card.value}{card.suit}</strong>
            </div>
          </div>
          <div className="burn-timer">
            <div className="timer-circle">
              <svg className="timer-svg" viewBox="0 0 100 100">
                <circle
                  className="timer-bg"
                  cx="50"
                  cy="50"
                  r="45"
                />
                <motion.circle
                  className="timer-progress"
                  cx="50"
                  cy="50"
                  r="45"
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ 
                    strokeDashoffset: 283 * (1 - percentage / 100)
                  }}
                  transition={{ duration: 0.1 }}
                />
              </svg>
              <div className="timer-text">
                {timeLeft.toFixed(1)}s
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default BurnTimer;
