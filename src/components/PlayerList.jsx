import React from 'react';
import '../styles/PlayerList.css';

const PlayerList = ({ players, currentUsername }) => {
  const getPlayerStatusIcon = (player) => {
    if (player.status === 'in_game') {
      return '🎮';
    }
    if (player.status === 'in_room') {
      return player.isHost ? '👑🏠' : '🏠';
    }
    return '';
  };

  const getPlayerStatusText = (player) => {
    if (player.status === 'in_game') {
      return 'En jeu';
    }
    if (player.status === 'in_room') {
      return 'En salle';
    }
    return 'En ligne';
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'in_game':
        return 'status-in-game';
      case 'in_room':
        return 'status-in-room';
      default:
        return 'status-online';
    }
  };

  return (
    <div className="glass-panel player-list-container">
      <div className="player-list-header">
        <h3 className="section-title">
          <span className="section-icon">👥</span>
          Joueurs connectés
          <span className="player-count">{players.length}</span>
        </h3>
      </div>

      <div className="player-list">
        {players.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">😴</span>
            <p>Aucun joueur connecté pour le moment</p>
          </div>
        ) : (
          players.map((player) => (
            <div 
              key={player.id} 
              className={`player-item ${player.username === currentUsername ? 'is-current' : ''}`}
            >
              <div className="player-avatar-small">
                {player.username === currentUsername ? '⭐' : '👤'}
              </div>
              
              <div className="player-details">
                <div className="player-name-row">
                  <span className="player-username">
                    {player.username}
                    {player.username === currentUsername && (
                      <span className="you-badge">(Vous)</span>
                    )}
                  </span>
                  {player.isHost && player.status === 'in_room' && (
                    <span className="host-crown" title="Créateur de salle">👑</span>
                  )}
                </div>
                
                <div className={`player-status ${getStatusClass(player.status)}`}>
                  <span className="status-dot"></span>
                  <span className="status-text">{getPlayerStatusText(player)}</span>
                  {getPlayerStatusIcon(player) && (
                    <span className="status-emoji">{getPlayerStatusIcon(player)}</span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PlayerList;