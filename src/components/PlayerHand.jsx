import React from 'react';
import { motion } from 'framer-motion';
import Card from './Card';
import '../styles/PlayerHand.css';

const PlayerHand = ({ 
  player,
  isCurrentPlayer = false,
  isActive = false,
  cards = [],
  visibleCards = [],
  onCardClick,
  position = 'bottom', // 'bottom', 'top', 'left', 'right'
  showScore = true
}) => {
  
  const getHandClass = () => {
    const classes = ['player-hand', `position-${position}`];
    if (isCurrentPlayer) classes.push('is-current-player');
    if (isActive) classes.push('is-active');
    return classes.join(' ');
  };

  const isCardVisible = (index) => {
    return visibleCards.includes(index);
  };

  return (
    <div className={getHandClass()}>
      <div className="player-info">
        <div className="player-avatar-game">
          {isCurrentPlayer ? '⭐' : '👤'}
        </div>
        <div className="player-details-game">
          <div className="player-name-game">
            {player.name}
            {isCurrentPlayer && <span className="you-indicator">(Vous)</span>}
          </div>
          {showScore && (
            <div className="player-score">
              <span className="score-label">Score:</span>
              <span className="score-value">{player.totalScore || 0} pts</span>
            </div>
          )}
          <div className="card-count">
            <span className="card-icon">🃏</span>
            {cards.length} {cards.length === 1 ? 'carte' : 'cartes'}
          </div>
        </div>
        {isActive && (
          <motion.div 
            className="active-indicator"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            ⏳
          </motion.div>
        )}
      </div>

      <div className="cards-container">
        {cards.map((card, index) => (
          <motion.div
            key={`${player.id}-card-${index}`}
            className="card-wrapper"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card
              card={card}
              isVisible={isCardVisible(index)}
              isHidden={!isCardVisible(index)}
              onClick={() => onCardClick && onCardClick(card, index)}
              isClickable={isCurrentPlayer && isActive}
              size={position === 'bottom' ? 'normal' : 'small'}
              showPower={isCardVisible(index)}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default PlayerHand;