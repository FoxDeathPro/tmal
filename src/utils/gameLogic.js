import { calculateHandScore } from './cardUtils';

// Constantes du jeu
export const GAME_CONSTANTS = {
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 6,
  CARDS_PER_PLAYER: 4,
  INITIAL_PEEK_CARDS: 2,
  TAMALOU_THRESHOLD: 7,
  WINNING_SCORE: 100
};

// États du jeu
export const GAME_STATES = {
  LOBBY: 'LOBBY',
  STARTING: 'STARTING',
  PLAYING: 'PLAYING',
  ROUND_END: 'ROUND_END',
  GAME_END: 'GAME_END'
};

// Actions possibles pendant un tour
export const TURN_ACTIONS = {
  TAKE_FROM_DISCARD: 'TAKE_FROM_DISCARD',
  DRAW_FROM_DECK: 'DRAW_FROM_DECK',
  DISCARD: 'DISCARD',
  USE_POWER: 'USE_POWER',
  BURN_CARD: 'BURN_CARD',
  ANNOUNCE_TAMALOU: 'ANNOUNCE_TAMALOU'
};

// Valider si un joueur peut annoncer Tamalou
export const canAnnounceTamalou = (playerCards) => {
  const score = calculateHandScore(playerCards);
  return score <= GAME_CONSTANTS.TAMALOU_THRESHOLD;
};

// Vérifier si le joueur qui a annoncé Tamalou a gagné
export const checkTamalouWinner = (announcerScore, allScores) => {
  // L'annonceur doit avoir <= 7 points
  if (announcerScore > GAME_CONSTANTS.TAMALOU_THRESHOLD) {
    return false;
  }
  
  // L'annonceur doit avoir le score le plus bas
  const minScore = Math.min(...allScores);
  return announcerScore < minScore;
};

// Calculer les scores de la manche
export const calculateRoundScores = (players, announcerId) => {
  const scores = {};
  const playerScores = [];
  
  // Calculer le score de chaque joueur
  players.forEach(player => {
    const score = calculateHandScore(player.cards);
    scores[player.id] = score;
    playerScores.push(score);
  });
  
  // Trouver le score minimum
  const minScore = Math.min(...playerScores);
  
  // Déterminer le gagnant
  let winnerId = null;
  const announcerScore = scores[announcerId];
  
  if (checkTamalouWinner(announcerScore, playerScores.filter((_, i) => players[i].id !== announcerId))) {
    winnerId = announcerId;
  } else {
    // Le joueur avec le score le plus bas gagne
    winnerId = players.find(p => scores[p.id] === minScore)?.id;
  }
  
  // Le gagnant marque 0, les autres marquent leur score
  const roundScores = {};
  players.forEach(player => {
    roundScores[player.id] = player.id === winnerId ? 0 : scores[player.id];
  });
  
  return {
    roundScores,
    winnerId,
    playerScores: scores
  };
};

// Vérifier si la partie est terminée (un joueur >= 100 points)
export const isGameOver = (totalScores) => {
  return Object.values(totalScores).some(score => score >= GAME_CONSTANTS.WINNING_SCORE);
};

// Déterminer le gagnant final (celui avec le moins de points)
export const getFinalWinner = (totalScores) => {
  let winnerId = null;
  let minScore = Infinity;
  
  Object.entries(totalScores).forEach(([playerId, score]) => {
    if (score < minScore) {
      minScore = score;
      winnerId = playerId;
    }
  });
  
  return winnerId;
};

// Valider une action de tour
export const validateTurnAction = (action, gameState, playerId) => {
  // Vérifier que c'est bien le tour du joueur
  if (gameState.currentPlayerId !== playerId) {
    return { valid: false, error: 'Ce n\'est pas votre tour' };
  }
  
  // Vérifier que la partie est en cours
  if (gameState.state !== GAME_STATES.PLAYING) {
    return { valid: false, error: 'La partie n\'est pas en cours' };
  }
  
  // Vérifier que l'action est valide selon l'état du tour
  switch (action.type) {
    case TURN_ACTIONS.TAKE_FROM_DISCARD:
      if (!gameState.discardPile || gameState.discardPile.length === 0) {
        return { valid: false, error: 'La défausse est vide' };
      }
      break;
      
    case TURN_ACTIONS.DRAW_FROM_DECK:
      if (!gameState.deck || gameState.deck.length === 0) {
        return { valid: false, error: 'Le paquet est vide' };
      }
      break;
      
    case TURN_ACTIONS.ANNOUNCE_TAMALOU:
      const player = gameState.players.find(p => p.id === playerId);
      if (!canAnnounceTamalou(player.cards)) {
        return { valid: false, error: 'Vous ne pouvez pas annoncer Tamalou (score > 7)' };
      }
      if (gameState.tamalouAnnounced) {
        return { valid: false, error: 'Tamalou a déjà été annoncé' };
      }
      break;
  }
  
  return { valid: true };
};

// Générer l'ordre des joueurs pour un tour
export const getPlayerOrder = (players, startIndex) => {
  const order = [];
  for (let i = 0; i < players.length; i++) {
    const index = (startIndex + i) % players.length;
    order.push(players[index].id);
  }
  return order;
};

// Obtenir le prochain joueur
export const getNextPlayer = (players, currentPlayerId) => {
  const currentIndex = players.findIndex(p => p.id === currentPlayerId);
  const nextIndex = (currentIndex + 1) % players.length;
  return players[nextIndex].id;
};

// Vérifier si c'est le dernier tour (après annonce de Tamalou)
export const isLastRound = (gameState) => {
  return gameState.tamalouAnnounced && 
         gameState.currentPlayerId === gameState.playerBeforeTamalou;
};

// Statistiques de jeu
export const getGameStats = (players, totalScores) => {
  return players.map(player => ({
    id: player.id,
    name: player.name,
    currentScore: calculateHandScore(player.cards),
    totalScore: totalScores[player.id] || 0,
    cardsCount: player.cards.length
  }));
};