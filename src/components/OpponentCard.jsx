import React from 'react';
import CardGrid from './CardGrid';
import '../styles/OpponentCard.css';

/**
 * OpponentCard - Affiche les cartes d'un adversaire
 */
const OpponentCard = ({ 
  player, 
  isActive = false,
  onCardClick = null,
  canInteract = false // Pour les pouvoirs (PEEK, EXCHANGE, etc.)
}) => {
  if (!player) return null;

  const handleCardClick = (card, index) => {
    if (canInteract && onCardClick) {
      onCardClick(player, index);
    }
  };

  return (
    <div className={`opponent-card ${isActive ? 'active' : ''}`}>
      {/* Header : Nom + Score */}
      <div className="opponent-header">
        <div className="opponent-name">
          {isActive && <span className="active-indicator">▶</span>}
          {player.name}
          {player.hasTamalou && <span className="tamalou-badge">🎯</span>}
        </div>
        <div className="opponent-score">
          {player.totalScore || 0} pts
        </div>
      </div>

      {/* Cartes en grille */}
      <div className="opponent-cards">
        <CardGrid
          cards={player.cards || []}
          onCardClick={handleCardClick}
          visibleIndices={[]} // Toutes cachées (dos)
          size="small"
          isClickable={canInteract}
          showCardNumbers={true} // Numéros sur dos
        />
      </div>

      {/* Nombre de cartes */}
      <div className="opponent-card-count">
        {player.cards?.length || 0} carte{player.cards?.length > 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default OpponentCard;
