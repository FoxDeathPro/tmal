const Deck = require('./Deck');
const Player = require('./Player');

class Game {
  constructor(roomCode, hostSocketId, hostName, options = {}) {
    this.roomCode = roomCode;
    this.name = options.name || `Partie ${roomCode}`;
    this.hostSocketId = hostSocketId;
    this.status = 'waiting'; // waiting, initial_peek, playing, finished
    this.players = [];
    this.maxPlayers = options.maxPlayers || 6;
    this.minPlayers = 2;
    this.isPrivate = options.isPrivate || false;
    this.password = options.password || null;
    
    this.deck = new Deck();
    this.discardPile = [];
    this.currentPlayerIndex = 0;
    this.turnPhase = 'draw'; // draw, action
    this.drawnCard = null;
    
    this.tamalouCalledBy = null;
    this.lastRoundStarted = false;
    this.turnsSinceLastRound = 0;
    
    // Phase de choix initial
    this.initialPeekPhase = false;
    this.initialPeekTimer = null;
    this.playersReady = new Set(); // Joueurs ayant choisi leurs 2 cartes
    
    this.chatMessages = [];
    this.createdAt = Date.now();
    
    // Ajouter l'hôte
    this.addPlayer(hostSocketId, hostName);
  }

  addPlayer(socketId, name) {
    const player = new Player(socketId, name, this.players.length);
    this.players.push(player);
    return player;
  }

  removePlayer(socketId) {
    const index = this.players.findIndex(p => p.socketId === socketId);
    if (index !== -1) {
      this.players.splice(index, 1);
      // Réajuster les indices
      this.players.forEach((p, i) => p.index = i);
      
      // Ajuster currentPlayerIndex si nécessaire
      if (this.currentPlayerIndex >= this.players.length) {
        this.currentPlayerIndex = 0;
      }
    }
  }

  startGame() {
    if (this.players.length < this.minPlayers) {
      return { success: false, error: `Minimum ${this.minPlayers} joueurs requis` };
    }

    this.status = 'initial_peek';
    this.initialPeekPhase = true;
    this.deck.shuffle();
    
    // Distribuer 4 cartes à chaque joueur
    this.players.forEach(player => {
      for (let i = 0; i < 4; i++) {
        player.hand.push(this.deck.draw());
      }
      // Initialiser revealedCards avec auto-choix ALÉATOIRE
      // Générer 2 indices différents parmi [0, 1, 2, 3]
      const indices = [0, 1, 2, 3];
      const shuffled = indices.sort(() => Math.random() - 0.5);
      player.revealedCards = [shuffled[0], shuffled[1]];
      console.log(`[Game] Auto-choix initial pour ${player.name}: [${shuffled[0]}, ${shuffled[1]}]`);
    });
    
    // Première carte de la défausse
    this.discardPile.push(this.deck.draw());
    
    // Choisir aléatoirement le premier joueur
    this.currentPlayerIndex = Math.floor(Math.random() * this.players.length);
    console.log(`[Game] Premier joueur : ${this.players[this.currentPlayerIndex].name} (index ${this.currentPlayerIndex})`);
    this.turnPhase = 'draw';
    
    return { success: true };
  }

  // Choix des 2 cartes initiales
  chooseInitialCards(playerSocketId, cardIndices) {
    if (!this.initialPeekPhase) {
      return { success: false, error: 'Phase de choix terminée' };
    }
    
    const player = this.players.find(p => p.socketId === playerSocketId);
    if (!player) {
      return { success: false, error: 'Joueur introuvable' };
    }
    
    if (cardIndices.length !== 2) {
      return { success: false, error: 'Vous devez choisir exactement 2 cartes' };
    }
    
    // Vérifier que les indices sont valides et différents
    if (cardIndices[0] === cardIndices[1] || 
        cardIndices[0] < 0 || cardIndices[0] > 3 ||
        cardIndices[1] < 0 || cardIndices[1] > 3) {
      return { success: false, error: 'Indices de cartes invalides' };
    }
    
    // Marquer les cartes comme révélées pour ce joueur
    player.revealedCards = [...cardIndices];
    this.playersReady.add(playerSocketId);
    
    // NE PAS terminer la phase ici - laisser le socketHandler le gérer avec délai
    // pour éviter les race conditions avec les requêtes simultanées
    
    return { 
      success: true, 
      readyCount: this.playersReady.size,
      totalPlayers: this.players.length
    };
  }

  // Terminer la phase de choix initial
  endInitialPeekPhase() {
    this.initialPeekPhase = false;
    this.status = 'playing';
    this.playersReady.clear();
    
    if (this.initialPeekTimer) {
      clearTimeout(this.initialPeekTimer);
      this.initialPeekTimer = null;
    }
  }

  // Log pour les joueurs n'ayant pas choisi (auto-choix déjà fait au démarrage)
  forceInitialPeekEnd() {
    console.log('[Game] Fin du timer de sélection');
    this.players.forEach(player => {
      if (!this.playersReady.has(player.socketId)) {
        console.log(`[Game] ${player.name} n'a pas choisi → utilise auto-choix [${player.revealedCards.join(', ')}]`);
      } else {
        console.log(`[Game] ${player.name} a choisi → [${player.revealedCards.join(', ')}]`);
      }
    });
  }

  // Vérifier le mot de passe
  checkPassword(password) {
    if (!this.isPrivate) return true;
    return this.password === password;
  }

  // Piocher une carte
  drawCard(playerSocketId) {
    if (!this.isPlayerTurn(playerSocketId)) {
      return { success: false, error: 'Pas votre tour' };
    }
    
    if (this.turnPhase !== 'draw') {
      return { success: false, error: 'Vous avez déjà pioché' };
    }
    
    if (this.deck.cards.length === 0) {
      if (this.discardPile.length > 1) {
        const lastCard = this.discardPile.pop();
        this.deck.cards = [...this.discardPile];
        this.discardPile = [lastCard];
        this.deck.shuffle();
      }
    }
    
    this.drawnCard = this.deck.draw();
    this.turnPhase = 'action';
    
    return { success: true, card: this.drawnCard };
  }

  takeFromDiscard(playerSocketId) {
    if (!this.isPlayerTurn(playerSocketId)) {
      return { success: false, error: 'Pas votre tour' };
    }
    
    if (this.turnPhase !== 'draw') {
      return { success: false, error: 'Vous avez déjà pioché' };
    }
    
    if (this.discardPile.length === 0) {
      return { success: false, error: 'Défausse vide' };
    }
    
    this.drawnCard = this.discardPile.pop();
    this.turnPhase = 'action';
    
    return { success: true, card: this.drawnCard };
  }

  swapCard(playerSocketId, cardIndex) {
    if (!this.isPlayerTurn(playerSocketId)) {
      return { success: false, error: 'Pas votre tour' };
    }
    
    if (this.turnPhase !== 'action') {
      return { success: false, error: 'Piochez d\'abord une carte' };
    }
    
    const player = this.getCurrentPlayer();
    const oldCard = player.hand[cardIndex];
    player.hand[cardIndex] = this.drawnCard;
    
    this.discardPile.push(oldCard);
    this.drawnCard = null;
    
    this.nextTurn();
    
    return { success: true, discardedCard: oldCard };
  }

  discardDrawnCard(playerSocketId) {
    if (!this.isPlayerTurn(playerSocketId)) {
      return { success: false, error: 'Pas votre tour' };
    }
    
    if (this.turnPhase !== 'action') {
      return { success: false, error: 'Piochez d\'abord une carte' };
    }
    
    this.discardPile.push(this.drawnCard);
    const discarded = this.drawnCard;
    this.drawnCard = null;
    
    this.nextTurn();
    
    return { success: true, card: discarded };
  }

  peekOwnCard(playerSocketId, cardIndex) {
    const player = this.players.find(p => p.socketId === playerSocketId);
    if (!player) {
      return { success: false, error: 'Joueur introuvable' };
    }
    
    const card = player.hand[cardIndex];
    if (!player.revealedCards.includes(cardIndex)) {
      player.revealedCards.push(cardIndex);
    }
    
    return { success: true, card };
  }

  callTamalou(playerSocketId) {
    const player = this.players.find(p => p.socketId === playerSocketId);
    if (!player) {
      return { success: false, error: 'Joueur introuvable' };
    }
    
    if (this.tamalouCalledBy) {
      return { success: false, error: 'Tamalou déjà annoncé' };
    }
    
    this.tamalouCalledBy = playerSocketId;
    this.lastRoundStarted = true;
    this.turnsSinceLastRound = 0;
    
    return { success: true, playerName: player.name };
  }

  nextTurn() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    this.turnPhase = 'draw';
    
    if (this.lastRoundStarted) {
      this.turnsSinceLastRound++;
      
      if (this.turnsSinceLastRound >= this.players.length) {
        this.endGame();
      }
    }
  }

  endGame() {
    this.status = 'finished';
    
    const scores = this.players.map(player => {
      const score = player.hand.reduce((sum, card) => {
        if (card.value === 'JOKER') return sum - 1; // Joker = -1 point
        if (card.value === 'K') return sum + 0; // Roi = 0 point (tous les rois)
        if (card.value === 'Q' || card.value === 'J') return sum + 10;
        if (card.value === 'A') return sum + 1;
        return sum + parseInt(card.value);
      }, 0);
      
      return {
        socketId: player.socketId,
        name: player.name,
        score,
        hand: player.hand
      };
    });
    
    scores.sort((a, b) => a.score - b.score);
    const winner = scores[0];
    
    return {
      scores,
      winner,
      tamalouCalledBy: this.tamalouCalledBy
    };
  }

  isPlayerTurn(socketId) {
    return this.players[this.currentPlayerIndex]?.socketId === socketId;
  }

  getCurrentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  addChatMessage(playerSocketId, message) {
    const player = this.players.find(p => p.socketId === playerSocketId);
    if (!player) return null;
    
    const chatMessage = {
      playerName: player.name,
      message,
      timestamp: Date.now()
    };
    
    this.chatMessages.push(chatMessage);
    return chatMessage;
  }

  getGameState(forSocketId) {
    return {
      roomCode: this.roomCode,
      status: this.status,
      initialPeekPhase: this.initialPeekPhase,
      playersReadyCount: this.playersReady.size,
      players: this.players.map(p => ({
        socketId: p.socketId,
        name: p.name,
        index: p.index,
        handCount: p.hand.length,
        hand: p.socketId === forSocketId ? p.hand : p.hand.map(() => null),
        revealedCards: p.socketId === forSocketId ? p.revealedCards : [],
        isReady: this.playersReady.has(p.socketId)
      })),
      currentPlayerIndex: this.currentPlayerIndex,
      turnPhase: this.turnPhase,
      topDiscardCard: this.discardPile[this.discardPile.length - 1] || null,
      deckCount: this.deck.cards.length,
      drawnCard: this.isPlayerTurn(forSocketId) ? this.drawnCard : null,
      tamalouCalledBy: this.tamalouCalledBy,
      lastRoundStarted: this.lastRoundStarted
    };
  }

  getPlayersInfo() {
    return this.players.map(p => ({
      socketId: p.socketId,
      name: p.name,
      index: p.index
    }));
  }

  // Pour le lobby - infos publiques de la salle
  getRoomInfo() {
    const roomInfo = {
      id: this.roomCode,
      name: this.name,
      roomCode: this.roomCode,
      isPrivate: this.isPrivate,
      maxPlayers: this.maxPlayers,
      hostId: this.hostSocketId,
      hostName: this.players[0]?.name || 'Unknown',
      players: this.players.map(p => ({
        id: p.socketId,
        socketId: p.socketId,
        name: p.name,
        isReady: p.isReady || false,
        totalScore: 0
      })),
      status: this.status === 'playing' ? 'in_game' : 'waiting',
      createdAt: this.createdAt
    };
    
    console.log('[Game] getRoomInfo():', roomInfo);
    return roomInfo;
  }
}

module.exports = Game;