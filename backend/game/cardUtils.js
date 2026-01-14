// Utilitaires pour les cartes - Backend

const SUITS = {
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
  SPADES: '♠'
};

// Vérifier si une carte a un pouvoir spécial
const hasSpecialPower = (card) => {
  if (!card) return null;
  const { value, suit } = card;
  
  // Valet rouge : échange de cartes
  if (value === 'J' && (suit === SUITS.HEARTS || suit === SUITS.DIAMONDS)) {
    return 'EXCHANGE';
  }
  
  // Valet noir : ajouter une carte à un adversaire
  if (value === 'J' && (suit === SUITS.CLUBS || suit === SUITS.SPADES)) {
    return 'ADD_CARD';
  }
  
  // Reine : regarder une carte
  if (value === 'Q') {
    return 'PEEK';
  }
  
  return null;
};

// Vérifier si c'est un Valet rouge
const isRedJack = (card) => {
  if (!card) return false;
  return card.value === 'J' && (card.suit === SUITS.HEARTS || card.suit === SUITS.DIAMONDS);
};

// Vérifier si c'est un Valet noir
const isBlackJack = (card) => {
  if (!card) return false;
  return card.value === 'J' && (card.suit === SUITS.CLUBS || card.suit === SUITS.SPADES);
};

// Vérifier si c'est une Reine
const isQueen = (card) => {
  if (!card) return false;
  return card.value === 'Q';
};

module.exports = {
  SUITS,
  hasSpecialPower,
  isRedJack,
  isBlackJack,
  isQueen
};
