import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import '../styles/BurnRevealAnimation.css';

const BurnRevealAnimation = ({ 
  playerName,
  card,
  cardPosition,
  isSuccess, // true = brûlée, false = échec
  onComplete 
}) => {
  const [phase, setPhase] = useState('flip'); // flip → show → move → done
  
  const onCompleteRef = useRef(onComplete);
  
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    console.log('[BurnRevealAnimation] ⏱️ Démarrage animation révélation');
    
    // Phase 1 : Flip (0.5s) - Retourner la carte
    const flipTimer = setTimeout(() => {
      setPhase('show');
    }, 500);

    // Phase 2 : Show (2s) - Montrer la carte + message
    const showTimer = setTimeout(() => {
      setPhase('move');
    }, 2500); // 500 + 2000

    // Phase 3 : Move (1s) - Déplacer ou retourner
    const moveTimer = setTimeout(() => {
      setPhase('done');
      if (onCompleteRef.current) onCompleteRef.current();
    }, 3500); // 500 + 2000 + 1000

    return () => {
      console.log('[BurnRevealAnimation] 🗑️ Nettoyage timers');
      clearTimeout(flipTimer);
      clearTimeout(showTimer);
      clearTimeout(moveTimer);
    };
  }, []);

  if (phase === 'done') return null;

  // Position par défaut
  const startX = cardPosition?.x || window.innerWidth / 2;
  const startY = cardPosition?.y || window.innerHeight / 2;
  
  // Position finale
  const endX = isSuccess ? window.innerWidth * 0.6 : startX; // Défausse si succès, sinon retour
  const endY = isSuccess ? window.innerHeight * 0.3 : startY;

  return (
    <div className="burn-reveal-overlay">
      {/* Carte qui se retourne et se déplace */}
      <motion.div
        className="burn-reveal-card"
        initial={{
          x: startX,
          y: startY,
          rotateY: 180,
          scale: 1,
          opacity: 1
        }}
        animate={
          phase === 'flip'
            ? {
                // Retournement sur place + agrandissement
                x: startX,
                y: startY,
                rotateY: 0,
                scale: 1.5,
                opacity: 1,
                transition: { duration: 0.5, ease: 'easeOut' }
              }
            : phase === 'show'
            ? {
                // Reste visible et agrandi
                x: startX,
                y: startY,
                rotateY: 0,
                scale: 1.5,
                opacity: 1,
                transition: { duration: 0.1 }
              }
            : {
                // Déplacement vers destination
                x: endX,
                y: endY,
                rotateY: isSuccess ? 0 : 180, // Retourne si échec
                scale: 1,
                opacity: isSuccess ? 1 : 0,
                transition: { duration: 1, ease: 'easeInOut' }
              }
        }
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          zIndex: 9000,
          pointerEvents: 'none'
        }}
      >
        <Card
          card={card}
          isVisible={true}
          size="normal"
        />
      </motion.div>

      {/* Message pendant la phase show */}
      <AnimatePresence>
        {phase === 'show' && (
          <motion.div
            className="burn-reveal-message"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.3 }}
          >
            <div className={`burn-result ${isSuccess ? 'success' : 'failure'}`}>
              {isSuccess ? (
                <>
                  <div className="burn-result-icon">🔥</div>
                  <div className="burn-result-text">
                    <strong>{playerName}</strong> a brûlé {card.value}{card.suit} !
                  </div>
                </>
              ) : (
                <>
                  <div className="burn-result-icon">❌</div>
                  <div className="burn-result-text">
                    <strong>{playerName}</strong> : Mauvaise carte !<br/>
                    <span className="penalty-text">Pénalité +1 carte</span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BurnRevealAnimation;
