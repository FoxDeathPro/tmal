const Game = require('./Game');

class GameManager {
  constructor() {
    this.games = new Map(); // roomCode -> Game
    this.playerToRoom = new Map(); // socketId -> roomCode
    this.playerStats = new Map(); // socketId -> stats
  }

  generateRoomCode() {
    let code;
    do {
      code = Math.random().toString(36).substring(2, 6).toUpperCase();
    } while (this.games.has(code));
    return code;
  }

  createGame(hostSocketId, hostName, options = {}) {
    const roomCode = this.generateRoomCode();
    const game = new Game(roomCode, hostSocketId, hostName, options);
    
    this.games.set(roomCode, game);
    this.playerToRoom.set(hostSocketId, roomCode);
    
    this.initPlayerStats(hostSocketId, hostName);
    
    console.log(`🎮 Partie créée: ${roomCode} par ${hostName}`);
    return { roomCode, game };
  }

  joinGame(roomCode, socketId, playerName) {
    const game = this.games.get(roomCode);
    
    if (!game) {
      return { success: false, error: 'Salle introuvable' };
    }
    
    if (game.status !== 'waiting') {
      return { success: false, error: 'Partie déjà commencée' };
    }
    
    if (game.players.length >= game.maxPlayers) {
      return { success: false, error: 'Salle pleine' };
    }
    
    game.addPlayer(socketId, playerName);
    this.playerToRoom.set(socketId, roomCode);
    this.initPlayerStats(socketId, playerName);
    
    console.log(`✅ ${playerName} a rejoint ${roomCode}`);
    return { success: true, game };
  }

  getGame(roomCode) {
    return this.games.get(roomCode);
  }

  getPlayerGame(socketId) {
    const roomCode = this.playerToRoom.get(socketId);
    console.log(`[GameManager] getPlayerGame pour socket ${socketId} → roomCode: ${roomCode}`);
    if (!roomCode) {
      console.log('[GameManager] ❌ Socket non trouvé dans playerToRoom');
      console.log('[GameManager] playerToRoom actuel:', Array.from(this.playerToRoom.entries()));
    }
    return roomCode ? this.games.get(roomCode) : null;
  }

  startGame(roomCode) {
    const game = this.games.get(roomCode);
    if (!game) return { success: false, error: 'Partie introuvable' };
    
    const result = game.startGame();
    return result;
  }

  handleDisconnect(socketId, io, lobbyManager) {
    const roomCode = this.playerToRoom.get(socketId);
    if (!roomCode) {
      lobbyManager.removePlayer(socketId);
      return;
    }
    
    const game = this.games.get(roomCode);
    if (!game) {
      lobbyManager.removePlayer(socketId);
      return;
    }
    
    const player = game.players.find(p => p.socketId === socketId);
    const playerName = player ? player.name : 'Joueur';
    
    game.removePlayer(socketId);
    
    if (game.players.length === 0) {
      this.games.delete(roomCode);
      console.log(`🗑️ Partie ${roomCode} supprimée (vide)`);
    } else {
      io.to(roomCode).emit('room:update', game.getRoomInfo());
      
      if (game.status === 'playing' && game.players.length < 2) {
        game.status = 'finished';
        io.to(roomCode).emit('game:cancelled', {
          message: 'Partie annulée: pas assez de joueurs'
        });
        this.games.delete(roomCode);
      }
    }
    
    this.playerToRoom.delete(socketId);
    lobbyManager.removePlayer(socketId);
    
    // Broadcast lobby update
    const players = lobbyManager.getAllPlayers();
    const rooms = Array.from(this.games.values()).map(g => g.getRoomInfo());
    io.emit('players:update', players);
    io.emit('rooms:update', rooms);
  }

  initPlayerStats(socketId, playerName) {
    if (!this.playerStats.has(socketId)) {
      this.playerStats.set(socketId, {
        name: playerName,
        gamesPlayed: 0,
        wins: 0,
        tamalouCalled: 0,
        cardsSwapped: 0
      });
    }
  }

  updateStats(socketId, statsUpdate) {
    const stats = this.playerStats.get(socketId);
    if (stats) {
      Object.assign(stats, statsUpdate);
    }
  }

  getPlayerStats(socketId) {
    return this.playerStats.get(socketId) || null;
  }

  getGlobalStats() {
    return {
      totalGames: this.games.size,
      activeGames: Array.from(this.games.values()).filter(g => g.status === 'playing').length,
      totalPlayers: this.playerToRoom.size
    };
  }

  getGamesCount() {
    return this.games.size;
  }

  getPlayersCount() {
    return this.playerToRoom.size;
  }
}

module.exports = GameManager;