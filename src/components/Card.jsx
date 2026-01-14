import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { getCardColor, hasSpecialPower, getPowerDescription } from '../utils/cardUtils';
import '../styles/Card.css';

const Card = ({ 
  card, 
  isVisible = false, 
  isHidden = false,
  onClick,
  isClickable = false,
  isSelected = false,
  showPower = false,
  size = 'normal', // 'small', 'normal', 'large'
  animateEntry = false,
  theme = 'default' // Thème des cartes (default, cyberpunk, etc.)
}) => {
  
  const [svgLoadError, setSvgLoadError] = useState(false);
  const [backLoadError, setBackLoadError] = useState(false);

  const getCardClass = () => {
    const classes = ['card', `card-${size}`];
    
    if (isClickable) classes.push('card-clickable');
    if (isSelected) classes.push('card-selected');
    if (isHidden) classes.push('card-hidden');
    
    return classes.join(' ');
  };

  const handleClick = () => {
    if (isClickable && onClick) {
      onClick(card);
    }
  };

  // Animation d'entrée
  const entryAnimation = animateEntry ? {
    initial: { scale: 0, rotateY: 180 },
    animate: { scale: 1, rotateY: 0 },
    transition: { type: 'spring', stiffness: 260, damping: 20 }
  } : {};

  // Convertir la couleur de carte en nom de dossier
  const getSuitFolder = (suit) => {
    const suitMap = {
      '♠': 'spades',
      '♥': 'hearts',
      '♦': 'diamonds',
      '♣': 'clubs'
    };
    return suitMap[suit] || 'spades';
  };

  // Convertir le rang en nom de fichier
  const getRankFileName = (value) => {
    // Si c'est déjà un nombre
    if (typeof value === 'number') {
      return value.toString();
    }
    
    // Si c'est une chaîne, mapper vers le bon format
    const rankMap = {
      'A': 'A',
      'As': 'A',
      '1': 'A',
      '2': '2',
      '3': '3',
      '4': '4',
      '5': '5',
      '6': '6',
      '7': '7',
      '8': '8',
      '9': '9',
      '10': '10',
      'J': 'J',
      'Valet': 'J',
      'Q': 'Q',
      'Dame': 'Q',
      'K': 'K',
      'Roi': 'K'
    };
    
    return rankMap[value] || rankMap[value?.toString()] || 'A';
  };

  // Générer le chemin du SVG
  const getCardSvgPath = () => {
    if (!card) return null;
    
    // Cas spécial : Jokers
    if (card.value === 'JOKER' || card.suit === '🃏') {
      // Joker 1 ou 2 selon l'id
      const jokerNumber = card.id === 'JOKER_1' ? '1' : '2';
      return `/cards/${theme}/jokers/${jokerNumber}.svg`;
    }
    
    const suitFolder = getSuitFolder(card.suit);
    const rankFile = getRankFileName(card.value); // CHANGÉ: utilise card.value au lieu de card.rank
    return `/cards/${theme}/${suitFolder}/${rankFile}.svg`;
  };

  const getBackSvgPath = () => {
    return `/cards/${theme}/backs/card_bg.svg`;
  };

  // Afficher le dos de la carte si cachée
  if (isHidden || !isVisible) {
    const backPath = getBackSvgPath();
    
    return (
      <motion.div
        className={getCardClass()}
        onClick={handleClick}
        whileHover={isClickable ? { scale: 1.05, y: -5 } : {}}
        whileTap={isClickable ? { scale: 0.95 } : {}}
        {...entryAnimation}
      >
        {!backLoadError ? (
          <img 
            src={backPath}
            alt="Dos de carte"
            className="card-svg"
            onError={() => setBackLoadError(true)}
          />
        ) : (
          // Fallback CSS si le SVG ne charge pas
          <div className="card-back">
            <div className="card-back-pattern">
              <div className="pattern-circle"></div>
              <div className="pattern-circle"></div>
              <div className="pattern-circle"></div>
            </div>
            <div className="card-back-logo">🎴</div>
          </div>
        )}
      </motion.div>
    );
  }

  // Afficher la face de la carte
  const cardPath = getCardSvgPath();
  const color = getCardColor(card.suit);
  const power = hasSpecialPower(card);

  return (
    <motion.div
      className={getCardClass()}
      onClick={handleClick}
      whileHover={isClickable ? { scale: 1.05, y: -8 } : {}}
      whileTap={isClickable ? { scale: 0.95 } : {}}
      {...entryAnimation}
    >
      {!svgLoadError && cardPath ? (
        <div className="card-svg-container">
          <img 
            src={cardPath}
            alt={`${card.value} de ${card.suit}`}
            className="card-svg"
            onError={() => setSvgLoadError(true)}
          />
          
          {/* Indicateur de pouvoir spécial par-dessus le SVG */}
          {power && showPower && (
            <div className="card-power-badge">
              <span className="power-icon">✨</span>
              <span className="power-text">{getPowerDescription(power)}</span>
            </div>
          )}

          {/* Points de la carte par-dessus le SVG */}
          <div className="card-value-badge">
            {card.points} {card.points === 1 ? 'pt' : 'pts'}
          </div>
        </div>
      ) : (
        // Fallback CSS si le SVG ne charge pas
        <div className={`card-front card-${color}`}>
          {/* Coin supérieur gauche */}
          <div className="card-corner top-left">
            <div className="card-rank">{card.value}</div>
            <div className="card-suit">{card.suit}</div>
          </div>

          {/* Centre de la carte */}
          <div className="card-center">
            <div className={`card-suit-large ${power ? 'has-power' : ''}`}>
              {card.suit}
            </div>
            <div className="card-rank-large">{card.value}</div>
          </div>

          {/* Coin inférieur droit */}
          <div className="card-corner bottom-right">
            <div className="card-rank">{card.value}</div>
            <div className="card-suit">{card.suit}</div>
          </div>

          {/* Indicateur de pouvoir spécial */}
          {power && showPower && (
            <div className="card-power-badge">
              <span className="power-icon">✨</span>
              <span className="power-text">{getPowerDescription(power)}</span>
            </div>
          )}

          {/* Points de la carte */}
          <div className="card-value-badge">
            {card.points} {card.points === 1 ? 'pt' : 'pts'}
          </div>

          {/* Effet brillant au survol */}
          <div className="card-shine"></div>
        </div>
      )}
    </motion.div>
  );
};

export default Card;
