import React, { useState } from 'react';
import '../styles/RoomList.css';

const RoomList = ({ rooms, onJoinRoom }) => {
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [password, setPassword] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'available', 'in_game'

  const handleJoinClick = (room) => {
    if (room.status === 'in_game') {
      return; // Ne pas permettre de rejoindre une partie en cours
    }

    if (room.isPrivate) {
      setSelectedRoom(room);
      setShowPasswordModal(true);
    } else {
      onJoinRoom(room.id);
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (password.length === 4 && selectedRoom) {
      onJoinRoom(selectedRoom.id, password);
      setShowPasswordModal(false);
      setPassword('');
      setSelectedRoom(null);
    }
  };

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setPassword('');
    setSelectedRoom(null);
  };

  const getMaxScore = (room) => {
    if (!room.players || room.players.length === 0) return 0;
    return Math.max(...room.players.map(p => p.totalScore || 0));
  };

  // Filtrer les salles
  const getFilteredRooms = () => {
    switch (filter) {
      case 'available':
        return rooms.filter(r => r.status !== 'in_game');
      case 'in_game':
        return rooms.filter(r => r.status === 'in_game');
      default:
        return rooms;
    }
  };

  const filteredRooms = getFilteredRooms();

  return (
    <div className="glass-panel room-list-container">
      <div className="room-list-header">
        <h3 className="section-title">
          <span className="section-icon">🏠</span>
          Salles
          <span className="room-count">{filteredRooms.length}</span>
        </h3>

        {/* Filtres */}
        <div className="room-filters">
          <button 
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Toutes
          </button>
          <button 
            className={`filter-btn ${filter === 'available' ? 'active' : ''}`}
            onClick={() => setFilter('available')}
          >
            Disponibles
          </button>
          <button 
            className={`filter-btn ${filter === 'in_game' ? 'active' : ''}`}
            onClick={() => setFilter('in_game')}
          >
            En jeu
          </button>
        </div>
      </div>

      <div className="room-list">
        {filteredRooms.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🎲</span>
            <p>Aucune salle {filter === 'available' ? 'disponible' : filter === 'in_game' ? 'en jeu' : ''}</p>
            {filter === 'all' && (
              <p className="empty-subtitle">Créez la première salle pour commencer !</p>
            )}
          </div>
        ) : (
          <>
            {filteredRooms.map((room) => (
              <div key={room.id} className={`room-card ${room.status === 'in_game' ? 'in-game' : ''}`}>
                <div className="room-card-header">
                  <div className="room-name-section">
                    <h4 className="room-name">{room.name}</h4>
                    <div className="room-badges">
                      {room.isPrivate ? (
                        <span className="room-badge private">
                          🔒 Privée
                        </span>
                      ) : (
                        <span className="room-badge public">
                          🌐 Publique
                        </span>
                      )}
                      {room.status === 'in_game' && (
                        <span className="room-badge in-game-badge">
                          🎮 En jeu
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="room-card-body">
                  <div className="room-info-grid">
                    <div className="room-info-item">
                      <span className="info-icon">👥</span>
                      <span className="info-text">
                        {room.players.length}/{room.maxPlayers} joueurs
                      </span>
                    </div>

                    <div className="room-info-item">
                      <span className="info-icon">🎯</span>
                      <span className="info-text">
                        Score max: {getMaxScore(room)} pts
                      </span>
                    </div>

                    <div className="room-info-item">
                      <span className="info-icon">👑</span>
                      <span className="info-text">
                        Hôte: {room.hostName}
                      </span>
                    </div>
                  </div>
                </div>

                {room.status !== 'in_game' && (
                  <div className="room-card-footer">
                    <button
                      className="btn btn-primary btn-join"
                      onClick={() => handleJoinClick(room)}
                      disabled={room.players.length >= room.maxPlayers}
                    >
                      {room.players.length >= room.maxPlayers ? (
                        <>
                          <span className="button-icon">🔒</span>
                          Salle pleine
                        </>
                      ) : (
                        <>
                          <span className="button-icon">🚪</span>
                          Rejoindre
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Modal pour entrer le code de la salle privée */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={closePasswordModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <span className="modal-icon">🔒</span>
                Salle privée
              </h3>
              <button className="modal-close" onClick={closePasswordModal}>
                ✕
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="modal-body">
              <p className="modal-description">
                Entrez le code à 4 chiffres pour rejoindre "{selectedRoom?.name}"
              </p>

              <input
                type="text"
                value={password}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setPassword(value);
                }}
                placeholder="Code (4 chiffres)"
                className="password-input"
                maxLength={4}
                autoFocus
              />

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closePasswordModal}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={password.length !== 4}
                >
                  Rejoindre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomList;