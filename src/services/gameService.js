import io from 'socket.io-client';
import { 
  adaptGameState, 
  adaptPlayersList, 
  adaptRoomsList,
  adaptCard 
} from '../utils/dataAdapter';

// URL du backend
const BACKEND_URL = 'https://symmetrical-engine-7v9x5rj555gq3pqxr-3001.app.github.dev/';

class GameService {
  constructor() {
    this.listeners = {};
    this.socket = null;
    this.isConnected = false;
    this.currentUser = null;
    this.currentRoom = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  // Connexion au serveur
  connect(username) {
    console.log(`[GameService] Connexion de ${username} au serveur ${BACKEND_URL}`);
    
    this.currentUser = { username };

    // Si déjà connecté, ne pas reconnecter
    if (this.socket && this.socket.connected) {
      console.log('[GameService] Déjà connecté, envoi register seulement');
      this.socket.emit('register', { username: this.currentUser.username });
      return;
    }

    // Connexion Socket.io
    this.socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts
    });

    this.setupSocketListeners();
  }

  // Configurer tous les listeners Socket.io
  setupSocketListeners() {
    if (!this.socket) return;

    // Retirer les anciens listeners pour éviter les doublons
    this.socket.removeAllListeners();

    // Gestion de la connexion
    this.socket.on('connect', () => {
      console.log('[GameService] Connecté au serveur !');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      // S'enregistrer immédiatement après la connexion
      console.log('[GameService] Envoi de register avec username:', this.currentUser.username);
      this.socket.emit('register', { username: this.currentUser.username });
      
      this.emit('connected', { message: 'Connecté au serveur !' });
    });

    // Gestion de la déconnexion
    this.socket.on('disconnect', (reason) => {
      console.log('[GameService] Déconnecté:', reason);
      this.isConnected = false;
      
      this.emit('disconnected', { 
        message: 'Déconnecté du serveur',
        reason 
      });
    });

    // Erreur de connexion
    this.socket.on('connect_error', (error) => {
      console.error('[GameService] Erreur de connexion:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        this.emit('error', { 
          message: `Impossible de se connecter au serveur après ${this.maxReconnectAttempts} tentatives.`,
          critical: true
        });
      } else {
        this.emit('error', { 
          message: `Tentative de reconnexion (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`,
          critical: false
        });
      }
    });

    // Reconnexion réussie
    this.socket.on('reconnect', (attemptNumber) => {
      console.log(`[GameService] Reconnecté après ${attemptNumber} tentatives`);
      this.reconnectAttempts = 0;
      this.socket.emit('register', { username: this.currentUser.username });
      this.emit('reconnected', { message: 'Reconnecté au serveur !' });
    });

    // === ÉVÉNEMENTS DU SERVEUR ===
    console.log('[GameService] 📡 Enregistrement des listeners d\'événements');

    // Mise à jour de la liste des joueurs
    this.socket.on('players:update', (players) => {
      console.log('[GameService] Mise à jour des joueurs:', players);
      const adaptedPlayers = adaptPlayersList(players);
      this.emit('players_update', adaptedPlayers);
    });

    // Mise à jour de la liste des salles
    this.socket.on('rooms:update', (rooms) => {
      console.log('[GameService] Mise à jour des salles:', rooms);
      const adaptedRooms = adaptRoomsList(rooms);
      this.emit('rooms_update', adaptedRooms);
    });

    // Salle créée
    this.socket.on('room:created', (room) => {
      console.log('[GameService] 🎉 EVENT room:created reçu !');
      console.log('[GameService] Salle créée (raw):', room);
      this.currentRoom = {
        roomCode: room.roomCode,
        ...room
      };
      this.emit('room_created', this.currentRoom);
      console.log('[GameService] Event room_created émis vers le Lobby');
    });

    // Salle rejointe
    this.socket.on('room:joined', (room) => {
      console.log('[GameService] Salle rejointe:', room);
      this.currentRoom = {
        roomCode: room.roomCode,
        ...room
      };
      this.emit('room_joined', this.currentRoom);
    });

    // Mise à jour de la salle
    this.socket.on('room:update', (room) => {
      console.log('[GameService] Mise à jour salle:', room);
      this.emit('room_update', room);
    });

    // Salle quittée
    this.socket.on('room:left', () => {
      console.log('[GameService] Salle quittée');
      this.currentRoom = null;
      this.emit('room_left');
    });

    // Joueur a rejoint
    this.socket.on('player_joined', (data) => {
      console.log('[GameService] Joueur rejoint:', data);
      this.emit('room_update', {
        players: data.players,
        message: `${data.playerName} a rejoint la partie`
      });
    });

    // Joueur a quitté
    this.socket.on('player_left', (data) => {
      console.log('[GameService] Joueur parti:', data);
      this.emit('room_update', {
        players: data.players,
        message: data.message
      });
    });

    // Partie démarrée
    this.socket.on('game:started', (data) => {
      console.log('[GameService] Partie démarrée:', data);
      const adaptedState = adaptGameState(data.gameState, this.currentUser.username);
      this.emit('game_started', adaptedState);
    });

    // Mise à jour de l'état du jeu
    this.socket.on('game:state', (data) => {
      console.log('[GameService] État du jeu:', data);
      const adaptedState = adaptGameState(data.gameState, this.currentUser.username);
      this.emit('game_state_update', adaptedState);
    });

    // Action d'un joueur
    this.socket.on('game:playerAction', (data) => {
      console.log('[GameService] Action joueur:', data);
      this.emit('player_action', data);
    });

    // Carte piochée
    this.socket.on('game:cardDrawn', (data) => {
      console.log('[GameService] Carte piochée:', data);
      const adaptedData = {
        ...data,
        card: adaptCard(data.card)
      };
      this.emit('game_card_drawn', adaptedData);
    });

    // Carte révélée
    this.socket.on('game:cardPeeked', (data) => {
      console.log('[GameService] Carte révélée:', data);
      this.emit('card_peeked', {
        cardIndex: data.cardIndex,
        card: adaptCard(data.card)
      });
    });

    // === BURN PHASE ===
    
    // Démarrage phase burn
    this.socket.on('game:burnPhaseStart', (data) => {
      console.log('[GameService] 🔥 Phase BURN démarrée:', data);
      this.emit('burn_phase_start', {
        card: adaptCard(data.card),
        duration: data.duration
      });
    });
    
    // Fin phase burn
    this.socket.on('game:burnPhaseEnd', () => {
      console.log('[GameService] 🔥 Phase BURN terminée');
      this.emit('burn_phase_end');
    });
    
    // Carte brûlée avec succès
    this.socket.on('game:cardBurned', (data) => {
      console.log('[GameService] 🔥 Carte brûlée:', data);
      this.emit('card_burned', {
        playerSocketId: data.playerSocketId,
        playerName: data.playerName,
        card: adaptCard(data.card),
        cardIndex: data.cardIndex
      });
    });
    
    // Burn échoué (pénalité)
    this.socket.on('game:burnFailed', (data) => {
      console.log('[GameService] ❌ Burn échoué:', data);
      this.emit('burn_failed', {
        playerSocketId: data.playerSocketId,
        playerName: data.playerName,
        attemptedCard: adaptCard(data.attemptedCard),
        cardIndex: data.cardIndex
      });
    });

    // Tamalou annoncé
    this.socket.on('game:tamalouAnnounced', (data) => {
      console.log('[GameService] Tamalou annoncé:', data);
      this.emit('game_tamalou_announced', data);
    });

    // Partie terminée
    this.socket.on('game:ended', (data) => {
      console.log('[GameService] Partie terminée:', data);
      this.emit('game_ended', data);
    });

    // === POUVOIRS ===
    
    // Pouvoir activé
    this.socket.on('game:powerActivated', (data) => {
      console.log('[GameService] 🃏 Pouvoir activé:', data);
      this.emit('power_activated', {
        powerType: data.powerType,
        playerSocketId: data.playerSocketId,
        playerName: data.playerName,
        card: adaptCard(data.card)
      });
    });
    
    // Résultat du pouvoir PEEK
    this.socket.on('game:powerPeekResult', (data) => {
      console.log('[GameService] 👁️ Résultat PEEK:', data);
      this.emit('power_peek_result', {
        card: adaptCard(data.card),
        targetPlayerId: data.targetPlayerId,
        cardIndex: data.cardIndex
      });
    });

    // Phase de choix initial terminée
    this.socket.on('game:initialPeekEnded', (data) => {
      console.log('[GameService] Phase initiale terminée:', data);
      this.emit('initial_peek_ended', data);
    });

    // Cartes initiales choisies
    this.socket.on('game:initialCardsChosen', (data) => {
      console.log('[GameService] Cartes initiales choisies:', data);
      this.emit('initial_cards_chosen', data);
    });

    // Mise à jour du nombre de joueurs prêts
    this.socket.on('game:playersReadyUpdate', (data) => {
      console.log('[GameService] Joueurs prêts:', data);
      this.emit('players_ready_update', data);
    });

    // Partie annulée
    this.socket.on('game:cancelled', (data) => {
      console.log('[GameService] Partie annulée:', data);
      this.emit('game_cancelled', data);
    });

    // Messages chat
    this.socket.on('game:newMessage', (message) => {
      console.log('[GameService] Nouveau message:', message);
      this.emit('chat_message', message);
    });

    // Erreurs
    this.socket.on('error', (error) => {
      console.error('[GameService] Erreur du serveur:', error);
      this.emit('error', { 
        message: error.message || 'Une erreur est survenue',
        critical: false
      });
    });

    console.log('[GameService] ✅ Tous les listeners sont enregistrés');
  }

  // Déconnexion
  disconnect() {
    console.log('[GameService] Déconnexion');
    
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.isConnected = false;
    this.currentUser = null;
    this.currentRoom = null;
  }

  // === ACTIONS LOBBY ===

  // Créer une salle
  createRoom(roomData) {
    console.log('[GameService] Création de salle:', roomData);
    console.log('[GameService] État connexion:', {
      isConnected: this.isConnected,
      hasSocket: !!this.socket,
      socketConnected: this.socket?.connected
    });
    
    if (!this.isConnected || !this.socket) {
      console.error('[GameService] ❌ Non connecté au serveur');
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    console.log('[GameService] ✅ Envoi de room:create au serveur');
    this.socket.emit('room:create', {
      name: roomData.name,
      maxPlayers: roomData.maxPlayers,
      isPrivate: roomData.isPrivate,
      password: roomData.password
    });
    console.log('[GameService] ✅ Événement room:create envoyé');
  }

  // Rejoindre une salle
  joinRoom(roomId, password = null) {
    console.log('[GameService] Rejoindre salle:', roomId);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('room:join', {
      roomId: roomId,
      password: password
    });
  }

  // Quitter une salle
  leaveRoom() {
    console.log('[GameService] Quitter salle');
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('room:leave');
  }

  // Démarrer la partie
  startGame() {
    console.log('[GameService] Démarrer partie');
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:start');
  }

  // === ACTIONS DE JEU ===

  // Piocher une carte
  drawCard() {
    console.log('[GameService] Piocher une carte');
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:drawCard');
  }

  // Prendre de la défausse
  takeFromDiscard() {
    console.log('[GameService] Prendre de la défausse');
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:takeDiscard');
  }

  // Échanger une carte
  playCard(cardIndex) {
    console.log('[GameService] Échanger carte:', cardIndex);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:swapCard', { cardIndex });
  }

  // Défausser la carte piochée
  discardDrawnCard() {
    console.log('[GameService] Défausser carte piochée');
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:discardDrawn');
  }

  // Brûler une carte
  burnCard(cardIndex) {
    console.log('[GameService] 🔥 Brûler carte:', cardIndex);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:burnCard', { cardIndex });
  }

  // Regarder une carte
  peekCard(cardIndex) {
    console.log('[GameService] Regarder carte:', cardIndex);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:peekCard', { cardIndex });
  }

  // === POUVOIRS ===
  
  // Pouvoir PEEK - Regarder une carte
  usePowerPeek(targetPlayerId, cardIndex) {
    console.log('[GameService] 🃏 PEEK:', targetPlayerId, 'carte', cardIndex);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:usePowerPeek', { targetPlayerId, cardIndex });
  }
  
  // Pouvoir EXCHANGE - Échanger 2 cartes
  usePowerExchange(player1Id, card1Index, player2Id, card2Index) {
    console.log('[GameService] 🃏 EXCHANGE:', player1Id, card1Index, '↔️', player2Id, card2Index);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:usePowerExchange', { player1Id, card1Index, player2Id, card2Index });
  }
  
  // Pouvoir ADD_CARD - Ajouter une carte
  usePowerAddCard(targetPlayerId) {
    console.log('[GameService] 🃏 ADD_CARD:', targetPlayerId);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:usePowerAddCard', { targetPlayerId });
  }

  // Annoncer Tamalou
  announceTamalou() {
    console.log('[GameService] Annoncer Tamalou');
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:announceTamalou');
  }

  // Choisir les cartes initiales
  chooseInitialCards(cardIndices) {
    console.log('[GameService] Choisir cartes initiales:', cardIndices);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:chooseInitialCards', { cardIndices });
  }

  // Envoyer un message chat
  sendMessage(message) {
    console.log('[GameService] Envoyer message:', message);
    
    if (!this.isConnected || !this.socket) {
      this.emit('error', { message: 'Non connecté au serveur', critical: false });
      return;
    }

    this.socket.emit('game:sendMessage', { message });
  }

  // === GESTION DES ÉVÉNEMENTS ===

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  removeAllListeners() {
    this.listeners = {};
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  isSocketConnected() {
    return this.isConnected && this.socket && this.socket.connected;
  }

  getCurrentRoom() {
    return this.currentRoom;
  }
}

// Export singleton
const gameService = new GameService();
export default gameService;