import React, { useState } from 'react';
import '../styles/CreateRoomModal.css';

const CreateRoomModal = ({ onClose, onCreateRoom }) => {
  const [roomName, setRoomName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!roomName.trim()) {
      setError('Veuillez entrer un nom de salle');
      return;
    }

    if (roomName.trim().length < 3) {
      setError('Le nom doit contenir au moins 3 caractères');
      return;
    }

    if (roomName.trim().length > 30) {
      setError('Le nom ne peut pas dépasser 30 caractères');
      return;
    }

    if (isPrivate && password.length !== 4) {
      setError('Le code doit contenir exactement 4 chiffres');
      return;
    }

    // Créer la salle
    const roomData = {
      name: roomName.trim(),
      isPrivate,
      password: isPrivate ? password : null,
      maxPlayers
    };

    onCreateRoom(roomData);
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPassword(value);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content create-room-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            <span className="modal-icon">➕</span>
            Créer une salle
          </h3>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {/* Nom de la salle */}
          <div className="form-group">
            <label htmlFor="roomName" className="form-label">
              Nom de la salle
            </label>
            <input
              type="text"
              id="roomName"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Ma super partie..."
              className="form-input"
              maxLength={30}
              autoFocus
            />
          </div>

          {/* Nombre de joueurs */}
          <div className="form-group">
            <label htmlFor="maxPlayers" className="form-label">
              Nombre maximum de joueurs
            </label>
            <div className="player-selector">
              {[2, 3, 4, 5, 6].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`player-button ${maxPlayers === num ? 'active' : ''}`}
                  onClick={() => setMaxPlayers(num)}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {/* Salle privée */}
          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => {
                  setIsPrivate(e.target.checked);
                  if (!e.target.checked) {
                    setPassword('');
                  }
                }}
                className="checkbox-input"
              />
              <span className="checkbox-text">
                <span className="checkbox-icon">{isPrivate ? '🔒' : '🌐'}</span>
                Salle privée (nécessite un code)
              </span>
            </label>
          </div>

          {/* Code (si privé) */}
          {isPrivate && (
            <div className="form-group password-group">
              <label htmlFor="password" className="form-label">
                Code d'accès (4 chiffres)
              </label>
              <input
                type="text"
                id="password"
                value={password}
                onChange={handlePasswordChange}
                placeholder="0000"
                className="form-input password-input-large"
                maxLength={4}
                inputMode="numeric"
              />
              <p className="form-hint">
                Ce code sera nécessaire pour rejoindre la salle
              </p>
            </div>
          )}

          {/* Message d'erreur */}
          {error && (
            <div className="error-message-modal">
              <span className="error-icon">⚠️</span>
              {error}
            </div>
          )}

          {/* Récapitulatif */}
          <div className="room-summary">
            <h4 className="summary-title">Récapitulatif</h4>
            <div className="summary-content">
              <div className="summary-item">
                <span className="summary-icon">📝</span>
                <span>{roomName || 'Sans nom'}</span>
              </div>
              <div className="summary-item">
                <span className="summary-icon">👥</span>
                <span>2-{maxPlayers} joueurs</span>
              </div>
              <div className="summary-item">
                <span className="summary-icon">{isPrivate ? '🔒' : '🌐'}</span>
                <span>{isPrivate ? 'Privée' : 'Publique'}</span>
              </div>
            </div>
          </div>

          {/* Boutons */}
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!roomName.trim() || (isPrivate && password.length !== 4)}
            >
              <span className="button-icon">🎮</span>
              Créer la salle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRoomModal;