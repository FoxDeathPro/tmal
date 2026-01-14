import React from 'react';
import { motion } from 'framer-motion';
import Card from './Card';
import '../styles/DeckZone.css';

/**
 * DeckZone - Zone centrale avec pioche et défausse
 */
const DeckZone = ({ 
  deckCount = 0,
  topDiscard = null,
  onDrawDeck,
  onTakeDiscard,
  canDraw = false,
  canTakeDiscard = false
}) => {
  
  return (
    <div className="deck-zone">
      
      {/* PIOCHE */}
      <div className="deck-container">
        <div className="deck-label">PIOCHE</div>
        <motion.div
          className={`deck-pile ${canDraw ? 'clickable' : ''}`}
          onClick={canDraw ? onDrawDeck : undefined}
          whileHover={canDraw ? { scale: 1.05 } : {}}
          whileTap={canDraw ? { scale: 0.95 } : {}}
        >
          {deckCount > 0 ? (
            <>
              {/* Pile de cartes (effet visuel) */}
              <div className="deck-stack">
                <div className="deck-card deck-card-1"></div>
                <div className="deck-card deck-card-2"></div>
                <div className="deck-card deck-card-3"></div>
              </div>
              {/* Compteur */}
              <div className="deck-count">{deckCount}</div>
            </>
          ) : (
            <div className="deck-empty">Vide</div>
          )}
        </motion.div>
      </div>

      {/* DÉFAUSSE */}
      <div className="deck-container">
        <div className="deck-label">DÉFAUSSE</div>
        <motion.div
          className={`discard-pile ${canTakeDiscard ? 'clickable' : ''}`}
          onClick={canTakeDiscard ? onTakeDiscard : undefined}
          whileHover={canTakeDiscard ? { scale: 1.05 } : {}}
          whileTap={canTakeDiscard ? { scale: 0.95 } : {}}
        >
          {topDiscard ? (
            <>
              <Card
                card={topDiscard}
                isVisible={true}
                size="normal"
              />
              {/* Points de la carte */}
              <div className="discard-points">
                {topDiscard.points} {topDiscard.points === 1 ? 'pt' : 'pts'}
              </div>
            </>
          ) : (
            <div className="discard-empty">Vide</div>
          )}
        </motion.div>
      </div>

    </div>
  );
};

export default DeckZone;
