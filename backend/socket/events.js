// Événements Socket.io pour le jeu Tamalou

module.exports = {
  // Lobby
  CREATE_GAME: 'create_game',
  JOIN_GAME: 'join_game',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  START_GAME: 'start_game',
  GAME_STARTED: 'game_started',
  
  // Gameplay
  DRAW_CARD: 'draw_card',
  TAKE_FROM_DISCARD: 'take_from_discard',
  SWAP_CARD: 'swap_card',
  DISCARD_DRAWN_CARD: 'discard_drawn_card',
  PEEK_OWN_CARD: 'peek_own_card',
  CALL_TAMALOU: 'call_tamalou',
  TAMALOU_CALLED: 'tamalou_called',
  
  PLAYER_ACTION: 'player_action',
  GAME_STATE_UPDATE: 'game_state_update',
  GAME_ENDED: 'game_ended',
  GAME_CANCELLED: 'game_cancelled',
  
  // Chat
  SEND_MESSAGE: 'send_message',
  NEW_MESSAGE: 'new_message',
  
  // Stats
  GET_STATS: 'get_stats'
};