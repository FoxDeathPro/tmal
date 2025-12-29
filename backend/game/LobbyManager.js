// Gestion du lobby et des joueurs connectés

class LobbyManager {
  constructor() {
    this.connectedPlayers = new Map(); // socketId -> player info
  }

  // Enregistrer un joueur
  registerPlayer(socketId, username) {
    const player = {
      socketId,
      username,
      status: 'online', // online, in_room, in_game
      roomCode: null,
      isHost: false,
      connectedAt: Date.now()
    };
    
    this.connectedPlayers.set(socketId, player);
    console.log(`👤 ${username} enregistré (${socketId})`);
    return player;
  }

  // Retirer un joueur
  removePlayer(socketId) {
    const player = this.connectedPlayers.get(socketId);
    if (player) {
      console.log(`👋 ${player.username} déconnecté`);
      this.connectedPlayers.delete(socketId);
    }
    return player;
  }

  // Mettre à jour le statut d'un joueur
  updatePlayerStatus(socketId, status, roomCode = null, isHost = false) {
    const player = this.connectedPlayers.get(socketId);
    if (player) {
      player.status = status;
      player.roomCode = roomCode;
      player.isHost = isHost;
    }
  }

  // Obtenir un joueur
  getPlayer(socketId) {
    return this.connectedPlayers.get(socketId);
  }

  // Obtenir tous les joueurs pour le lobby
  getAllPlayers() {
    return Array.from(this.connectedPlayers.values()).map(p => ({
      id: p.socketId,
      username: p.username,
      status: p.status,
      isHost: p.isHost
    }));
  }

  // Obtenir le nombre de joueurs
  getPlayerCount() {
    return this.connectedPlayers.size;
  }
}

module.exports = LobbyManager;