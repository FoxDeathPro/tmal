import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import CardGrid from './CardGrid';
import '../styles/DrawnCardDisplay.css';

/**
 * DrawnCardDisplay - Affiche la carte piochée avec choix d'action
 */
const DrawnCardDisplay = ({ 
  drawnCard,
  myCards = [],
  onSwap,
  onDiscard,
  onUsePower
}) => {
  
  if (!drawnCard) return null;

  const hasPower = drawnCard.value === 'J' || drawnCard.value === 'Q';

  return (
    <AnimatePresence>
      <motion.div 
        className="drawn-card-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div 
          className="drawn-card-container"
          initial={{ scale: 0.8, y: 50 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.8, y: 50 }}
        >
          
          {/* Titre */}
          <div className="drawn-card-title">
            <span className="card-icon">🎴</span>
            Carte piochée
          </div>

          {/* La carte */}
          <div className="drawn-card-display">
            <Card
              card={drawnCard}
              isVisible={true}
              size="large"
              showPower={hasPower}
            />
          </div>

          {/* Info points */}
          <div className="drawn-card-info">
            {drawnCard.points} point{drawnCard.points !== 1 ? 's' : ''}
            {hasPower && (
              <span className="power-hint"> • Pouvoir spécial !</span>
            )}
          </div>

          {/* Actions */}
          <div className="drawn-card-actions">
            
            {/* Action 1 : Échanger */}
            <div className="action-section">
              <h4>Échanger avec une de vos cartes</h4>
              <div className="my-cards-mini">
                <CardGrid
                  cards={myCards}
                  onCardClick={(card, index) => onSwap(index)}
                  visibleIndices={[]} // Toutes cachées
                  size="small"
                  isClickable={true}
                  showCardNumbers={true}
                />
              </div>
            </div>

            {/* Séparateur */}
            <div className="action-separator">OU</div>

            {/* Action 2 : Défausser */}
            <div className="action-section">
              <h4>Défausser directement</h4>
              <button 
                className="btn-action btn-discard"
                onClick={hasPower ? onUsePower : onDiscard}
              >
                {hasPower ? (
                  <>
                    <span className="power-icon">✨</span>
                    Utiliser le pouvoir
                  </>
                ) : (
                  <>
                    <span className="discard-icon">🗑️</span>
                    Défausser
                  </>
                )}
              </button>
            </div>

          </div>

        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DrawnCardDisplay;
