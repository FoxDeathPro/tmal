class Deck {
  constructor() {
    this.cards = [];
    this.createDeck();
    this.shuffle();
  }

  // Calculer les points d'une carte
  static getCardPoints(value, suit) {
    if (value === 'JOKER') return -1;
    if (value === 'K') {
      // Roi rouge = 0, Roi noir = 15
      if (suit === '♥' || suit === '♦') return 0;
      if (suit === '♠' || suit === '♣') return 15;
    }
    if (value === 'Q' || value === 'J') return 10;
    if (value === 'A') return 1;
    return parseInt(value);
  }

  createDeck() {
    const suits = ['♥', '♦', '♠', '♣'];
    const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

    // Créer toutes les cartes
    for (const suit of suits) {
      for (const value of values) {
        this.cards.push({
          value: value,
          suit: suit,
          id: `${value}_${suit}`,
          points: Deck.getCardPoints(value, suit)
        });
      }
    }

    // Ajouter 2 Jokers
    this.cards.push({
      value: 'JOKER',
      suit: '🃏',
      id: 'JOKER_1',
      points: -1
    });
    this.cards.push({
      value: 'JOKER',
      suit: '🃏',
      id: 'JOKER_2',
      points: -1
    });
  }

  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw() {
    return this.cards.pop();
  }

  isEmpty() {
    return this.cards.length === 0;
  }

  cardsLeft() {
    return this.cards.length;
  }
}

module.exports = Deck;
