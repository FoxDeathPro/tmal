// Adaptateur simplifié - Plus de transformation de carte !

// Les cartes arrivent déjà au bon format du backend
export const adaptCard = (card) => {
  // Ne fait RIEN ! Renvoie la carte telle quelle
  return card;
};

// Calculer la valeur en points d'une carte (pour compatibilité)
const calculateCardValue = (card) => {
  return card.points; // Déjà calculé côté backend !
};

// Adapter un joueur du backend
export const adaptPlayer = (player, isCurrentUser = false) => {
  if (!player) return null;
  
  return {
    id: player.socketId,
    name: player.name,
    index: player.index,
    cards: player.hand || [], // PAS de transformation ! Cartes déjà au bon format
    handCount: player.handCount || (player.hand ? player.hand.length : 0),
    revealedCards: player.revealedCards || [],
    isReady: player.isReady || false,
    totalScore: player.score || 0,
    socketId: player.socketId
  };
};

// Adapter une salle/game du backend pour la liste des salles
export const adaptRoom = (game) => {
  if (!game) return null;
  
  const host = game.players && game.players.length > 0 ? game.players[0] : null;
  
  return {
    id: game.roomCode,
    name: `Partie ${game.roomCode}`,
    roomCode: game.roomCode,
    isPrivate: false,
    maxPlayers: game.maxPlayers || 6,
    hostId: host ? host.socketId : null,
    hostName: host ? host.name : 'Unknown',
    players: game.players ? game.players.map(p => ({
      id: p.socketId,
      name: p.name,
      isReady: p.isReady || false,
      totalScore: p.score || 0
    })) : [],
    status: game.status === 'playing' ? 'in_game' : 'waiting',
    createdAt: game.createdAt
  };
};

// Adapter l'état du jeu complet
export const adaptGameState = (gameState, currentUsername) => {
  if (!gameState) return null;
  
  const currentPlayer = gameState.players.find(p => p.name === currentUsername);
  
  return {
    roomCode: gameState.roomCode,
    roomName: `Partie ${gameState.roomCode}`,
    status: gameState.status,
    initialPeekPhase: gameState.initialPeekPhase || false,
    playersReadyCount: gameState.playersReadyCount || 0,
    players: gameState.players.map(p => adaptPlayer(p, p.name === currentUsername)),
    currentPlayerId: gameState.currentPlayerId || gameState.players[gameState.currentPlayerIndex]?.socketId,
    currentPlayerIndex: gameState.currentPlayerIndex || 0,
    turnPhase: gameState.turnPhase || 'draw',
    topDiscardCard: gameState.topDiscardCard,
    lastDiscarded: gameState.topDiscardCard, // Ajouter lastDiscarded pour compatibilité
    deckCount: gameState.deckCount || 0,
    drawnCard: gameState.drawnCard,
    tamalouCalledBy: gameState.tamalouCalledBy,
    lastRoundStarted: gameState.lastRoundStarted || false,
    currentRound: 1,
    gameTime: '0 minutes'
  };
};

// Adapter la liste des salles
export const adaptRoomsList = (rooms) => {
  if (!rooms || !Array.isArray(rooms)) return [];
  return rooms.map(adaptRoom).filter(r => r !== null);
};

// Adapter la liste des joueurs
export const adaptPlayersList = (players) => {
  if (!players || !Array.isArray(players)) return [];
  return players.map(p => adaptPlayer(p, false)).filter(p => p !== null);
};
