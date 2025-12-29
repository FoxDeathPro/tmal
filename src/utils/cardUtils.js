// Utilités pour les cartes du jeu Tamalou

// Valeurs des cartes
export const CARD_VALUES = {
  'A': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  'J': 10,
  'Q': 10,
  'K_BLACK': 15,  // Roi noir (♠♣)
  'K_RED': 0      // Roi rouge (♥♦)
};

// Symboles des cartes
export const SUITS = {
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
  SPADES: '♠'
};

export const SUIT_NAMES = {
  HEARTS: 'hearts',
  DIAMONDS: 'diamonds',
  CLUBS: 'clubs',
  SPADES: 'spades'
};

// Couleurs des symboles
export const SUIT_COLORS = {
  [SUITS.HEARTS]: 'red',
  [SUITS.DIAMONDS]: 'red',
  [SUITS.CLUBS]: 'black',
  [SUITS.SPADES]: 'black'
};

// Obtenir la valeur en points d'une carte
export const getCardValue = (card) => {
  if (!card) return 0;
  
  const { rank, suit } = card;
  
  // Roi rouge (♥♦)
  if (rank === 'K' && (suit === SUITS.HEARTS || suit === SUITS.DIAMONDS)) {
    return 0;
  }
  
  // Roi noir (♠♣)
  if (rank === 'K' && (suit === SUITS.CLUBS || suit === SUITS.SPADES)) {
    return 15;
  }
  
  // Valet et Dame
  if (rank === 'J' || rank === 'Q') {
    return 10;
  }
  
  // As
  if (rank === 'A') {
    return 1;
  }
  
  // Cartes numériques
  return parseInt(rank);
};

// Vérifier si une carte a un pouvoir spécial
export const hasSpecialPower = (card) => {
  if (!card) return false;
  const { rank, suit } = card;
  
  // Valet rouge : échange de cartes
  if (rank === 'J' && (suit === SUITS.HEARTS || suit === SUITS.DIAMONDS)) {
    return 'EXCHANGE';
  }
  
  // Valet noir : ajouter une carte à un adversaire
  if (rank === 'J' && (suit === SUITS.CLUBS || suit === SUITS.SPADES)) {
    return 'ADD_CARD';
  }
  
  // Reine : regarder une carte
  if (rank === 'Q') {
    return 'PEEK';
  }
  
  return null;
};

// Obtenir la description du pouvoir d'une carte
export const getPowerDescription = (power) => {
  const descriptions = {
    'EXCHANGE': 'Échanger deux cartes',
    'ADD_CARD': 'Ajouter une carte à un adversaire',
    'PEEK': 'Regarder une carte'
  };
  return descriptions[power] || '';
};

// Créer un paquet de cartes complet
export const createDeck = () => {
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const suits = [SUITS.HEARTS, SUITS.DIAMONDS, SUITS.CLUBS, SUITS.SPADES];
  const deck = [];
  
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        rank,
        suit,
        id: `${rank}_${suit}`,
        value: getCardValue({ rank, suit })
      });
    }
  }
  
  return deck;
};

// Mélanger un paquet de cartes (algorithme Fisher-Yates)
export const shuffleDeck = (deck) => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Calculer le score total d'une main
export const calculateHandScore = (cards) => {
  if (!cards || cards.length === 0) return 0;
  return cards.reduce((total, card) => total + getCardValue(card), 0);
};

// Vérifier si deux cartes ont la même valeur (pour brûler)
export const canBurnCard = (card1, card2) => {
  if (!card1 || !card2) return false;
  return card1.rank === card2.rank;
};

// Obtenir la couleur CSS pour une carte
export const getCardColor = (suit) => {
  return SUIT_COLORS[suit] || 'black';
};

// Formater le nom d'une carte pour l'affichage
export const formatCardName = (card) => {
  if (!card) return '';
  const rankNames = {
    'A': 'As',
    'J': 'Valet',
    'Q': 'Reine',
    'K': 'Roi'
  };
  
  const rankName = rankNames[card.rank] || card.rank;
  return `${rankName}${card.suit}`;
};