// Utilités pour les cartes du jeu Tamalou - ADAPTÉ pour card.value

// Valeurs des cartes (pour référence, mais les points viennent du backend maintenant)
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
  'K_RED': 0,     // Roi rouge (♥♦)
  'JOKER': -1
};

// Symboles des cartes
export const SUITS = {
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
  SPADES: '♠',
  JOKER: '🃏'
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

// Obtenir la couleur d'une carte (red ou black)
export const getCardColor = (suit) => {
  return SUIT_COLORS[suit] || 'black';
};

// Obtenir la valeur en points d'une carte
// NOTE: Maintenant les points viennent directement de card.points du backend !
export const getCardValue = (card) => {
  if (!card) return 0;
  
  // Si la carte a déjà un champ points (depuis le backend), l'utiliser
  if (card.points !== undefined) {
    return card.points;
  }
  
  // Sinon, calculer (pour compatibilité)
  const { value, suit } = card;
  
  // Joker
  if (value === 'JOKER') return -1;
  
  // Roi rouge (♥♦)
  if (value === 'K' && (suit === SUITS.HEARTS || suit === SUITS.DIAMONDS)) {
    return 0;
  }
  
  // Roi noir (♠♣)
  if (value === 'K' && (suit === SUITS.CLUBS || suit === SUITS.SPADES)) {
    return 15;
  }
  
  // Valet et Dame
  if (value === 'J' || value === 'Q') {
    return 10;
  }
  
  // As
  if (value === 'A') {
    return 1;
  }
  
  // Cartes numériques
  return parseInt(value);
};

// Vérifier si une carte a un pouvoir spécial
export const hasSpecialPower = (card) => {
  if (!card) return false;
  const { value, suit } = card; // Utilise value au lieu de rank
  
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

// Obtenir la description du pouvoir d'une carte
export const getPowerDescription = (power) => {
  const descriptions = {
    'EXCHANGE': 'Échanger deux cartes',
    'ADD_CARD': 'Ajouter une carte',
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
    for (const value of ranks) { // Utilise value au lieu de rank
      deck.push({
        value, // Au lieu de rank
        suit,
        id: `${value}_${suit}`,
        points: getCardValue({ value, suit })
      });
    }
  }
  
  // Ajouter 2 Jokers
  deck.push({
    value: 'JOKER',
    suit: SUITS.JOKER,
    id: 'JOKER_1',
    points: -1
  });
  deck.push({
    value: 'JOKER',
    suit: SUITS.JOKER,
    id: 'JOKER_2',
    points: -1
  });
  
  return deck;
};

// Mélanger un paquet
export const shuffleDeck = (deck) => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Calculer le score total d'une main
export const calculateHandScore = (hand) => {
  if (!hand || !Array.isArray(hand)) return 0;
  return hand.reduce((total, card) => total + getCardValue(card), 0);
};

// Vérifier si une main permet d'annoncer Tamalou
export const canAnnounceTamalou = (hand) => {
  return calculateHandScore(hand) <= 7;
};
