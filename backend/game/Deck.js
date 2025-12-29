class Deck {
  constructor() {
    this.cards = [];
    this.initializeDeck();
  }

  initializeDeck() {
    const suits = ['♥', '♦', '♣', '♠']; // Symboles au lieu de noms anglais
    const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    
    this.cards = [];
    
    // Créer les 52 cartes normales
    for (const suit of suits) {
      for (const value of values) {
        this.cards.push({
          suit,
          value,
          id: `${value}_${suit}`
        });
      }
    }
    
    // Ajouter les 2 Jokers (-1 point chacun)
    this.cards.push({
      suit: 'JOKER',
      value: 'JOKER',
      id: 'JOKER_1'
    });
    this.cards.push({
      suit: 'JOKER',
      value: 'JOKER',
      id: 'JOKER_2'
    });
    
    // Total : 54 cartes (52 + 2 Jokers)
  }

  shuffle() {
    // Algorithme Fisher-Yates
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw() {
    if (this.cards.length === 0) {
      return null;
    }
    return this.cards.pop();
  }

  size() {
    return this.cards.length;
  }

  reset() {
    this.initializeDeck();
  }
}

module.exports = Deck;