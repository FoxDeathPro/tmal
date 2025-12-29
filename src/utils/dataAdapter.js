// Adaptateur pour convertir les données du backend au format frontend

// Adapter une carte du backend
export const adaptCard = (card) => {
  if (!card) return null;
  
  return {
    rank: card.value,
    suit: card.suit,
    id: `${card.value}_${card.suit}`,
    value: calculateCardValue(card)
  };
};

// Calculer la valeur en points d'une carte
const calculateCardValue = (card) => {
  if (card.value === 'JOKER') return -1; // Joker = -1 point
  if (card.value === 'K') {
    // Roi = 0 point (tous les rois dans Tamalou)
    return 0;
  }
  if (card.value === 'Q' || card.value === 'J') return 10;
  if (card.value === 'A') return 1;
  return parseInt(card.value);
};

// Adapter un joueur du backend
export const adaptPlayer = (player, isCurrentUser = false) => {
  if (!player) return null;
  
  return {
    id: player.socketId,
    name: player.name,
    index: player.index,
    cards: player.hand ? player.hand.map(adaptCard) : [],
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
    isPrivate: false, // TODO: ajouter cette info côté backend si besoin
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
    currentPlayerIndex: gameState.currentPlayerIndex,
    currentPlayerId: gameState.players[gameState.currentPlayerIndex]?.socketId,
    turnPhase: gameState.turnPhase,
    lastDiscarded: adaptCard(gameState.topDiscardCard),
    deckCount: gameState.deckCount,
    drawnCard: gameState.drawnCard ? adaptCard(gameState.drawnCard) : null,
    tamalouAnnounced: gameState.tamalouCalledBy !== null,
    tamalouCalledBy: gameState.tamalouCalledBy,
    lastRoundStarted: gameState.lastRoundStarted,
    discardPile: gameState.topDiscardCard ? [adaptCard(gameState.topDiscardCard)] : [],
    currentRound: 1 // TODO: ajouter le numéro de manche côté backend si multi-manches
  };
};

// Adapter la liste des joueurs connectés (pour le lobby)
export const adaptPlayersList = (players) => {
  if (!players || !Array.isArray(players)) return [];
  
  return players.map(player => ({
    id: player.socketId || player.id,
    username: player.name || player.username,
    status: player.inGame ? 'in_game' : player.inRoom ? 'in_room' : 'online',
    isHost: player.isHost || false
  }));
};

// Adapter la liste des salles (pour le lobby)
export const adaptRoomsList = (games) => {
  if (!games || !Array.isArray(games)) return [];
  
  return games.map(game => adaptRoom(game));
};