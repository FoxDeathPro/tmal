class Player {
  constructor(socketId, name, index) {
    this.socketId = socketId;
    this.name = name;
    this.index = index;
    this.hand = [];
    this.revealedCards = []; // Indices des cartes révélées
    this.isReady = false;
  }

  // Calculer le score du joueur
  calculateScore() {
    return this.hand.reduce((sum, card) => {
      if (card.value === 'K') return sum + 0;
      if (card.value === 'Q' || card.value === 'J') return sum + 10;
      if (card.value === 'A') return sum + 1;
      return sum + parseInt(card.value);
    }, 0);
  }

  // Révéler une carte
  revealCard(index) {
    if (!this.revealedCards.includes(index)) {
      this.revealedCards.push(index);
    }
  }

  // Réinitialiser pour une nouvelle partie
  reset() {
    this.hand = [];
    this.revealedCards = [];
    this.isReady = false;
  }
}

module.exports = Player;