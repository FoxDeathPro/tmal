import React, { useState, useEffect } from 'react';
import PlayerList from './PlayerList';
import RoomList from './RoomList';
import CreateRoomModal from './CreateRoomModal';
import '../styles/Lobby.css';

const Lobby = ({ username, onLogout, gameService }) => {
  const [players, setPlayers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [showCreateRoomModal, setShowCreateRoomModal] = useState(false);
  const [showJoinRoomModal, setShowJoinRoomModal] = useState(false);
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [currentRoom, setCurrentRoom] = useState(null);
  const [notification, setNotification] = useState(null);
  const [roomPlayers, setRoomPlayers] = useState([]);

  useEffect(() => {
    // Connexion au service de jeu
    gameService.connect(username);

    // Écouter les mises à jour des joueurs
    gameService.on('players_update', (updatedPlayers) => {
      console.log('[Lobby] Joueurs mis à jour:', updatedPlayers);
      setPlayers(updatedPlayers);
    });

    // Écouter les mises à jour des salles
    gameService.on('rooms_update', (updatedRooms) => {
      console.log('[Lobby] Salles mises à jour:', updatedRooms);
      setRooms(updatedRooms);
    });

    // Écouter quand on crée une salle
    gameService.on('room_created', (room) => {
      console.log('[Lobby] Salle créée:', room);
      setCurrentRoom(room);
      setRoomPlayers(room.players || []);
      showNotification('Salle créée avec succès !', 'success');
    });

    // Écouter quand on rejoint une salle
    gameService.on('room_joined', (room) => {
      console.log('[Lobby] Salle rejointe:', room);
      setCurrentRoom(room);
      setRoomPlayers(room.players || []);
      showNotification('Vous avez rejoint la salle !', 'success');
    });

    // Mise à jour de la salle
    gameService.on('room_update', (data) => {
      console.log('[Lobby] Mise à jour salle:', data);
      if (data.players) {
        setRoomPlayers(data.players);
      }
      if (data.message) {
        showNotification(data.message, 'info');
      }
    });

    // Écouter les erreurs
    gameService.on('error', (error) => {
      showNotification(error.message, 'error');
    });

    // Cleanup
    return () => {
      gameService.removeAllListeners();
    };
  }, [username, gameService]);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCreateRoom = (roomData) => {
    console.log('[Lobby] handleCreateRoom appelé avec:', roomData);
    console.log('[Lobby] gameService:', gameService);
    console.log('[Lobby] gameService.createRoom:', gameService.createRoom);
    
    gameService.createRoom(roomData);
    setShowCreateRoomModal(false);
  };

  const handleJoinRoom = (roomId, password = null) => {
    gameService.joinRoom(roomId, password);
  };

  const handleJoinByCode = () => {
    if (joinRoomCode.length >= 4) {
      handleJoinRoom(joinRoomCode);
      setShowJoinRoomModal(false);
      setJoinRoomCode('');
    }
  };

  const handleLeaveRoom = () => {
    if (currentRoom) {
      gameService.leaveRoom(currentRoom.roomCode);
      setCurrentRoom(null);
      showNotification('Vous avez quitté la salle', 'info');
    }
  };

  const handleLogout = () => {
    gameService.disconnect();
    onLogout();
  };

  // Si le joueur est dans une salle, afficher la room
  if (currentRoom) {
    return (
      <div className="lobby">
        <div className="room-view">
          <div className="room-header">
            <h2 className="room-title">
              <span className="room-icon">🏠</span>
              {currentRoom.name} - Code: {currentRoom.roomCode}
              {currentRoom.isPrivate && <span className="private-badge">🔒 Privée</span>}
            </h2>
            <button onClick={handleLeaveRoom} className="btn btn-danger">
              Quitter la salle
            </button>
          </div>

          <div className="room-players">
            <h3>Joueurs dans la salle ({roomPlayers.length}/{currentRoom.maxPlayers})</h3>
            <div className="room-players-grid">
              {roomPlayers.map(player => (
                <div key={player.id || player.socketId} className="room-player-card">
                  <span className="player-avatar">👤</span>
                  <span className="player-name">{player.name}</span>
                  {(player.id === currentRoom.hostId || player.socketId === currentRoom.hostId) && (
                    <span className="host-badge" title="Créateur">👑</span>
                  )}
                  {player.isReady && (
                    <span className="ready-badge" title="Prêt">✓</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {currentRoom.hostId === gameService.socket?.id && (
            <div className="room-controls">
              <button 
                className="btn btn-primary btn-large"
                disabled={roomPlayers.length < 2}
                onClick={() => gameService.startGame()}
              >
                <span className="button-icon">🎮</span>
                Démarrer la partie
              </button>
              {roomPlayers.length < 2 && (
                <p className="room-info">En attente d'au moins 2 joueurs...</p>
              )}
            </div>
          )}

          {currentRoom.hostId !== gameService.socket?.id && (
            <div className="room-waiting">
              <div className="waiting-animation">⏳</div>
              <p>En attente que l'hôte démarre la partie...</p>
            </div>
          )}
        </div>

        {notification && (
          <div className={`notification ${notification.type}`}>
            {notification.message}
          </div>
        )}
      </div>
    );
  }

  // Sinon, afficher le lobby principal
  return (
    <div className="lobby">
      <header className="lobby-header">
        <div className="lobby-logo">
          <h1 className="lobby-title">
            <span className="title-icon">🎮</span>
            TAMALOU
          </h1>
        </div>
      </header>

      <div className="lobby-content">
        {/* Section profil + actions en haut */}
        <div className="lobby-top-section">
          <div className="glass-panel profile-actions-panel">
            <div className="profile-header">
              <div className="profile-avatar">👤</div>
              <div className="profile-info">
                <h3 className="profile-name">{username}</h3>
                <span className="profile-status">
                  <span className="status-indicator online"></span>
                  En ligne
                </span>
              </div>
              <button 
                className="btn-logout"
                onClick={handleLogout}
                title="Déconnexion"
              >
                🚪
              </button>
            </div>

            <div className="action-buttons">
              <button 
                className="btn btn-primary btn-block btn-action"
                onClick={() => setShowCreateRoomModal(true)}
              >
                <span className="button-icon">➕</span>
                Créer une salle
              </button>
              
              <button 
                className="btn btn-secondary btn-block btn-action"
                onClick={() => setShowJoinRoomModal(true)}
              >
                <span className="button-icon">🔢</span>
                Rejoindre avec un code
              </button>
            </div>
          </div>
        </div>

        {/* Section salles et joueurs */}
        <div className="lobby-bottom-section">
          <div className="rooms-section-wide">
            <RoomList 
              rooms={rooms} 
              onJoinRoom={handleJoinRoom}
            />
          </div>

          <div className="players-section-narrow">
            <PlayerList players={players} currentUsername={username} />
          </div>
        </div>
      </div>

      {/* Modal de création de salle */}
      {showCreateRoomModal && (
        <CreateRoomModal 
          onClose={() => setShowCreateRoomModal(false)}
          onCreateRoom={handleCreateRoom}
        />
      )}

      {/* Modal rejoindre par code */}
      {showJoinRoomModal && (
        <div className="modal-overlay" onClick={() => setShowJoinRoomModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <span className="modal-icon">🔢</span>
                Rejoindre une salle
              </h3>
              <button className="modal-close" onClick={() => setShowJoinRoomModal(false)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <p className="modal-description">
                Entrez le code de la salle partagé par votre ami
              </p>

              <input
                type="text"
                value={joinRoomCode}
                onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                placeholder="Code de la salle"
                className="form-input"
                maxLength={4}
                autoFocus
              />

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowJoinRoomModal(false)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleJoinByCode}
                  disabled={joinRoomCode.length < 4}
                >
                  Rejoindre
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {notification && (
        <div className={`notification ${notification.type}`}>
          {notification.message}
        </div>
      )}
    </div>
  );
};

export default Lobby;