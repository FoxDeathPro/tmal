import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import '../styles/CardSwapAnimation.css';

const CardSwapAnimation = ({ 
  card,
  playerName,
  cardPosition,
  discardPosition,
  onPhaseChange,
  onComplete 
}) => {
  console.log('[CardSwapAnimation] 🎴 Carte reçue:', card);
  console.log('[CardSwapAnimation] 🎴 Carte JSON:', JSON.stringify(card, null, 2));
  
  const [phase, setPhase] = useState('flip');
  
  // Utiliser des refs pour les callbacks pour éviter les re-renders
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onCompleteRef = useRef(onComplete);
  
  // Mettre à jour les refs
  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
    onCompleteRef.current = onComplete;
  }, [onPhaseChange, onComplete]);

  useEffect(() => {
    console.log('[CardSwapAnimation] ⏱️ Démarrage des timers (une seule fois)');
    
    // Phase 1 : Flip (0.5s) - La carte se retourne
    const flipTimer = setTimeout(() => {
      setPhase('message');
      if (onPhaseChangeRef.current) onPhaseChangeRef.current('message');
    }, 500);

    // Phase 2 : Message (1.5s) - Afficher le message
    const messageTimer = setTimeout(() => {
      setPhase('move');
      if (onPhaseChangeRef.current) onPhaseChangeRef.current('move');
    }, 2000); // 500 + 1500

    // Phase 3 : Move (1s) - La carte va vers la défausse
    const moveTimer = setTimeout(() => {
      setPhase('done');
      if (onPhaseChangeRef.current) onPhaseChangeRef.current('done');
      if (onCompleteRef.current) onCompleteRef.current();
    }, 3000); // 500 + 1500 + 1000

    return () => {
      console.log('[CardSwapAnimation] 🗑️ Nettoyage des timers');
      clearTimeout(flipTimer);
      clearTimeout(messageTimer);
      clearTimeout(moveTimer);
    };
  }, []); // AUCUNE dépendance !

  if (phase === 'done') return null;

  // Position par défaut si non fournie
  const startX = cardPosition?.x || window.innerWidth / 2;
  const startY = cardPosition?.y || window.innerHeight * 0.7;
  const endX = discardPosition?.x || window.innerWidth * 0.6;
  const endY = discardPosition?.y || window.innerHeight * 0.3;

  return (
    <div className="card-swap-overlay">
      {/* Carte qui se déplace */}
      <motion.div
        className="animated-swap-card"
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
                // Retournement sur place
                x: startX,
                y: startY,
                rotateY: 0,
                scale: 1.5,
                opacity: 1,
                transition: { duration: 0.5, ease: 'easeOut' }
              }
            : phase === 'message'
            ? {
                // Reste visible pendant le message
                x: startX,
                y: startY,
                rotateY: 0,
                scale: 1.5,
                opacity: 1
              }
            : {
                // Va vers la défausse
                x: endX,
                y: endY,
                rotateY: 0,
                scale: 1,
                opacity: 1,
                transition: { duration: 1, ease: 'easeInOut' }
              }
        }
        style={{
          position: 'fixed',
          transformStyle: 'preserve-3d',
          zIndex: 10000
        }}
      >
        <Card
          card={card}
          isVisible={true}
          size="small"
          showPower={false}
        />
      </motion.div>

      {/* Message pendant la phase message */}
      <AnimatePresence>
        {phase === 'message' && (
          <motion.div
            className="swap-message-banner"
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
          >
            <strong>{playerName}</strong> défausse{' '}
            <span className="card-name">
              {card.value}
              {card.suit}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CardSwapAnimation;
