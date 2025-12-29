function socketHandler(socket, io, gameManager, lobbyManager) {
  
  console.log('[Socket] Enregistrement des listeners pour', socket.id);
  
  // ==================== LOBBY ====================
  
  // Enregistrer un joueur
  socket.on('register', ({ username }) => {
    lobbyManager.registerPlayer(socket.id, username);
    console.log(`👤 ${username} enregistré`);
    
    // Envoyer immédiatement les listes au joueur qui se connecte
    const players = lobbyManager.getAllPlayers();
    const rooms = Array.from(gameManager.games.values()).map(g => g.getRoomInfo());
    
    socket.emit('players:update', players);
    socket.emit('rooms:update', rooms);
    
    // Envoyer la liste des joueurs et salles à tout le monde
    broadcastLobbyUpdate(io, gameManager, lobbyManager);
  });
  
  // Créer une salle
  socket.on('room:create', ({ name, maxPlayers, isPrivate, password }) => {
    console.log('[Socket] ✅ Événement room:create reçu de', socket.id, ':', { name, maxPlayers, isPrivate });
    
    try {
      const player = lobbyManager.getPlayer(socket.id);
      if (!player) {
        console.log('[Socket] ❌ Joueur non enregistré:', socket.id);
        socket.emit('error', { message: 'Joueur non enregistré' });
        return;
      }
      
      console.log('[Socket] ✅ Joueur trouvé:', player.username);
      
      const { roomCode, game } = gameManager.createGame(
        socket.id, 
        player.username,
        { name, maxPlayers, isPrivate, password }
      );
      
      console.log('[Socket] ✅ Salle créée avec code:', roomCode);
      
      socket.join(roomCode);
      
      // Mettre à jour le statut du joueur
      lobbyManager.updatePlayerStatus(socket.id, 'in_room', roomCode, true);
      
      const roomInfo = game.getRoomInfo();
      console.log('[Socket] Envoi de room:created:', roomInfo);
      
      // Envoyer la salle créée au joueur
      socket.emit('room:created', roomInfo);
      
      // Mettre à jour le lobby pour tous
      broadcastLobbyUpdate(io, gameManager, lobbyManager);
      
      console.log(`🎮 ${player.username} a créé la salle ${roomCode}`);
    } catch (error) {
      console.error('[Socket] ❌ Erreur création salle:', error);
      socket.emit('error', { message: error.message });
    }
  });

  // Rejoindre une salle
  socket.on('room:join', ({ roomId, password }) => {
    try {
      const player = lobbyManager.getPlayer(socket.id);
      if (!player) {
        socket.emit('error', { message: 'Joueur non enregistré' });
        return;
      }
      
      const game = gameManager.getGame(roomId);
      if (!game) {
        socket.emit('error', { message: 'Salle introuvable' });
        return;
      }
      
      // Vérifier le mot de passe si salle privée
      if (game.isPrivate && !game.checkPassword(password)) {
        socket.emit('error', { message: 'Code incorrect' });
        return;
      }
      
      if (game.status !== 'waiting') {
        socket.emit('error', { message: 'Partie déjà commencée' });
        return;
      }
      
      if (game.players.length >= game.maxPlayers) {
        socket.emit('error', { message: 'Salle pleine' });
        return;
      }
      
      game.addPlayer(socket.id, player.username);
      gameManager.playerToRoom.set(socket.id, roomId); // ✅ FIX: Enregistrer le joueur dans playerToRoom
      socket.join(roomId);
      
      // Mettre à jour le statut
      lobbyManager.updatePlayerStatus(socket.id, 'in_room', roomId, false);
      
      // Envoyer confirmation
      socket.emit('room:joined', game.getRoomInfo());
      
      // Notifier les autres
      socket.to(roomId).emit('room:update', game.getRoomInfo());
      
      // Mettre à jour le lobby
      broadcastLobbyUpdate(io, gameManager, lobbyManager);
      
      console.log(`✅ ${player.username} a rejoint ${roomId}`);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // Quitter une salle
  socket.on('room:leave', () => {
    try {
      const player = lobbyManager.getPlayer(socket.id);
      const game = gameManager.getPlayerGame(socket.id);
      
      if (!game) return;
      
      game.removePlayer(socket.id);
      socket.leave(game.roomCode);
      
      // Mettre à jour le statut
      lobbyManager.updatePlayerStatus(socket.id, 'online', null, false);
      
      // Notifier
      socket.emit('room:left');
      
      if (game.players.length === 0) {
        gameManager.games.delete(game.roomCode);
      } else {
        io.to(game.roomCode).emit('room:update', game.getRoomInfo());
      }
      
      broadcastLobbyUpdate(io, gameManager, lobbyManager);
      
      console.log(`👋 ${player?.username} a quitté la salle`);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // Démarrer la partie
  socket.on('game:start', () => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      if (game.hostSocketId !== socket.id) {
        socket.emit('error', { message: 'Seul l\'hôte peut démarrer' });
        return;
      }
      
      const result = game.startGame();
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      // Mettre à jour les statuts
      game.players.forEach(p => {
        lobbyManager.updatePlayerStatus(p.socketId, 'in_game', game.roomCode);
      });
      
      // Envoyer l'état initial à tous (phase de choix des cartes)
      game.players.forEach(player => {
        io.to(player.socketId).emit('game:started', {
          gameState: game.getGameState(player.socketId)
        });
      });
      
      // Timer de 15 secondes pour la phase de choix
      game.initialPeekTimer = setTimeout(() => {
        console.log('[Game] Timer de 15s écoulé, auto-choix pour les joueurs non prêts');
        game.forceInitialPeekEnd();
        
        // Envoyer l'état mis à jour pour que les joueurs voient les cartes auto-choisies
        game.players.forEach(player => {
          io.to(player.socketId).emit('game:state', {
            gameState: game.getGameState(player.socketId)
          });
        });
        
        // Notifier tous les joueurs de démarrer la phase de révélation
        io.to(game.roomCode).emit('game:revealPhaseStart', {
          message: 'Phase de révélation'
        });
        
        // Attendre 6 secondes pour la phase de révélation
        setTimeout(() => {
          // Terminer la phase et passer au jeu
          game.endInitialPeekPhase();
          
          // Notifier tous les joueurs
          game.players.forEach(player => {
            io.to(player.socketId).emit('game:state', {
              gameState: game.getGameState(player.socketId)
            });
          });
          
          io.to(game.roomCode).emit('game:initialPeekEnded', {
            message: 'Phase de choix terminée !'
          });
        }, 6000); // 6 secondes de révélation
      }, 15000); // 15 secondes de sélection
      
      broadcastLobbyUpdate(io, gameManager, lobbyManager);
      
      console.log(`🎲 Partie ${game.roomCode} démarrée!`);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // Choisir les 2 cartes initiales
  socket.on('game:chooseInitialCards', ({ cardIndices }) => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.chooseInitialCards(socket.id, cardIndices);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      // Confirmer au joueur
      socket.emit('game:initialCardsChosen', {
        cardIndices,
        readyCount: result.readyCount,
        totalPlayers: result.totalPlayers
      });
      
      // Notifier tout le monde du nombre de joueurs prêts
      io.to(game.roomCode).emit('game:playersReadyUpdate', {
        readyCount: result.readyCount,
        totalPlayers: result.totalPlayers
      });
      
      // Plus de skip du timer - on laisse toujours les 15s se terminer
      // La révélation se fera automatiquement quand le timer expire
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // ==================== GAMEPLAY ====================
  
  socket.on('game:drawCard', () => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.drawCard(socket.id);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      socket.emit('game:cardDrawn', { card: result.card });
      
      socket.to(game.roomCode).emit('game:playerAction', {
        action: 'draw',
        playerIndex: game.currentPlayerIndex
      });
      
      broadcastGameState(io, game);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('game:takeDiscard', () => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.takeFromDiscard(socket.id);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      socket.emit('game:cardDrawn', { card: result.card });
      
      socket.to(game.roomCode).emit('game:playerAction', {
        action: 'take_discard',
        playerIndex: game.currentPlayerIndex,
        card: result.card
      });
      
      broadcastGameState(io, game);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('game:swapCard', ({ cardIndex }) => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.swapCard(socket.id, cardIndex);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      // Envoyer à TOUS les joueurs (y compris celui qui joue) pour l'animation
      io.to(game.roomCode).emit('game:playerAction', {
        action: 'swap',
        playerSocketId: socket.id,
        playerIndex: game.currentPlayerIndex,
        cardIndex,
        discardedCard: result.discardedCard
      });
      
      broadcastGameState(io, game);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('game:discardDrawn', () => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.discardDrawnCard(socket.id);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      socket.to(game.roomCode).emit('game:playerAction', {
        action: 'discard',
        playerIndex: game.currentPlayerIndex,
        card: result.card
      });
      
      broadcastGameState(io, game);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('game:peekCard', ({ cardIndex }) => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.peekOwnCard(socket.id, cardIndex);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      socket.emit('game:cardPeeked', { cardIndex, card: result.card });
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('game:announceTamalou', () => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) {
        socket.emit('error', { message: 'Partie introuvable' });
        return;
      }
      
      const result = game.callTamalou(socket.id);
      
      if (!result.success) {
        socket.emit('error', { message: result.error });
        return;
      }
      
      io.to(game.roomCode).emit('game:tamalouAnnounced', {
        playerName: result.playerName,
        message: `${result.playerName} a annoncé TAMALOU ! Dernier tour !`
      });
      
      broadcastGameState(io, game);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // ==================== CHAT ====================
  
  socket.on('game:sendMessage', ({ message }) => {
    try {
      const game = gameManager.getPlayerGame(socket.id);
      if (!game) return;
      
      const chatMessage = game.addChatMessage(socket.id, message);
      
      if (chatMessage) {
        io.to(game.roomCode).emit('game:newMessage', chatMessage);
      }
    } catch (error) {
      console.error('Chat error:', error);
    }
  });
}

// Diffuser l'état du jeu
function broadcastGameState(io, game) {
  game.players.forEach(player => {
    io.to(player.socketId).emit('game:state', {
      gameState: game.getGameState(player.socketId)
    });
  });
  
  if (game.status === 'finished') {
    const result = game.endGame();
    io.to(game.roomCode).emit('game:ended', result);
  }
}

// Diffuser les mises à jour du lobby
function broadcastLobbyUpdate(io, gameManager, lobbyManager) {
  const players = lobbyManager.getAllPlayers();
  const rooms = Array.from(gameManager.games.values()).map(g => g.getRoomInfo());
  
  io.emit('players:update', players);
  io.emit('rooms:update', rooms);
}

module.exports = socketHandler;