import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import '../styles/CardSwapAnimation.css';

const CardSwapAnimation = ({ 
  card, 
  playerName, 
  cardIndex, 
  startPosition, 
  endPosition, 
  onComplete 
}) => {
  const [phase, setPhase] = useState('flip'); // flip → move → done

  useEffect(() => {
    // Phase 1 : Flip (0.6s)
    const flipTimer = setTimeout(() => {
      setPhase('move');
    }, 600);

    // Phase 2 : Move (1.5s)
    const moveTimer = setTimeout(() => {
      setPhase('done');
      if (onComplete) onComplete();
    }, 2100); // 600ms flip + 1500ms move

    return () => {
      clearTimeout(flipTimer);
      clearTimeout(moveTimer);
    };
  }, [onComplete]);

  if (phase === 'done') return null;

  return (
    <AnimatePresence>
      <motion.div
        className="card-swap-animation-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Carte qui s'anime */}
        <motion.div
          className="animated-card-wrapper"
          initial={{
            x: startPosition?.x || window.innerWidth / 2,
            y: startPosition?.y || window.innerHeight / 2,
            rotateY: 180,
            scale: 1
          }}
          animate={
            phase === 'flip'
              ? {
                  rotateY: 0,
                  scale: 1.5,
                  transition: { duration: 0.6, ease: 'easeOut' }
                }
              : {
                  x: endPosition?.x || window.innerWidth / 2,
                  y: endPosition?.y || 100,
                  scale: 1,
                  transition: { duration: 1.5, ease: 'easeInOut' }
                }
          }
        >
          <Card
            card={card}
            isVisible={true}
            size="medium"
            showPower={true}
          />
        </motion.div>

        {/* Texte informatif */}
        {phase === 'flip' && (
          <motion.div
            className="swap-info-text"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <strong>{playerName}</strong> échange cette carte
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default CardSwapAnimation;
