import React from 'react';
import Card from './Card';
import '../styles/CardGrid.css';

/**
 * CardGrid - Composant universel pour afficher des cartes en grille
 * Garantit un ordre cohérent partout dans l'application
 * 
 * Layouts selon le nombre de cartes :
 * - 1 carte : Centrée
 * - 2 cartes : Côte à côte
 * - 3 cartes : 2 en haut, 1 en bas centrée (triangle)
 * - 4 cartes : Carré 2x2
 * - 5 cartes : 2 en haut, 3 en bas
 * - 6 cartes : 3x2
 */
const CardGrid = ({ 
  cards = [], 
  onCardClick = null,
  selectedIndices = [],
  size = 'normal', // 'small', 'normal', 'large'
  showPower = false,
  visibleIndices = [], // Indices des cartes visibles
  isClickable = true,
  className = '',
  showCardNumbers = false // Afficher numéros sur dos de carte
}) => {
  const cardCount = cards.length;

  const handleCardClick = (card, index) => {
    if (onCardClick && isClickable) {
      onCardClick(card, index);
    }
  };

  return (
    <div className={`card-grid card-grid-${cardCount} ${className}`}>
      {cards.map((card, index) => {
        const isSelected = selectedIndices.includes(index);
        const isVisible = visibleIndices.includes(index);

        return (
          <div
            key={`card-${index}-${card?.id || index}`}
            className={`card-grid-slot ${isSelected ? 'selected' : ''}`}
          >
            <Card
              card={card}
              isVisible={isVisible}
              isHidden={!isVisible}
              size={size}
              showPower={showPower && isVisible}
              isClickable={isClickable}
              isSelected={isSelected}
              onClick={() => handleCardClick(card, index)}
              cardIndex={showCardNumbers ? index : null}
            />
          </div>
        );
      })}
    </div>
  );
};

export default CardGrid;
