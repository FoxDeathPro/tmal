import React, { useState, useEffect } from 'react';
import '../styles/LoginScreen.css';

const LoginScreen = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Charger le pseudo depuis localStorage au montage
  useEffect(() => {
    const savedUsername = localStorage.getItem('tamalou_username');
    if (savedUsername) {
      setUsername(savedUsername);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!username.trim()) {
      setError('Veuillez entrer un pseudo');
      return;
    }

    if (username.trim().length < 3) {
      setError('Le pseudo doit contenir au moins 3 caractères');
      return;
    }

    if (username.trim().length > 20) {
      setError('Le pseudo ne peut pas dépasser 20 caractères');
      return;
    }

    // Vérifier les caractères spéciaux
    const validUsername = /^[a-zA-Z0-9_-]+$/.test(username.trim());
    if (!validUsername) {
      setError('Le pseudo ne peut contenir que des lettres, chiffres, tirets et underscores');
      return;
    }

    setIsLoading(true);

    // Sauvegarder dans localStorage
    localStorage.setItem('tamalou_username', username.trim());

    // Simuler une connexion (remplacer par un appel API plus tard)
    setTimeout(() => {
      onLogin(username.trim());
      setIsLoading(false);
    }, 500);
  };

  const clearSavedUsername = () => {
    localStorage.removeItem('tamalou_username');
    setUsername('');
  };

  return (
    <div className="login-screen">
      <div className="login-background">
        <div className="floating-card card-1">🃏</div>
        <div className="floating-card card-2">🎴</div>
        <div className="floating-card card-3">🂡</div>
        <div className="floating-card card-4">🃟</div>
      </div>

      <div className="login-container">
        <div className="login-header">
          <div className="box-title">
            <span className="title-icon">🎮</span>
            <h1 className="login-title">TAMALOU</h1>
          </div>
          <p className="login-subtitle">Jeu de cartes multijoueur en ligne</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label htmlFor="username" className="input-label">
              Choisissez votre pseudo
            </label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Entrez votre pseudo..."
              className="input-field"
              maxLength={20}
              autoFocus
              disabled={isLoading}
            />
            {username && (
              <button
                type="button"
                className="clear-button"
                onClick={clearSavedUsername}
                title="Effacer le pseudo sauvegardé"
              >
                ✕
              </button>
            )}
          </div>

          {error && (
            <div className="error-message">
              <span className="error-icon">⚠️</span>
              {error}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary login-button"
            disabled={isLoading || !username.trim()}
          >
            {isLoading ? (
              <>
                <span className="spinner-small"></span>
                Connexion...
              </>
            ) : (
              <>
                <span className="button-icon">🚀</span>
                Rejoindre le jeu
              </>
            )}
          </button>
        </form>

        <div className="login-info">
          <div className="info-card">
            <span className="info-icon">👥</span>
            <span>2-6 joueurs</span>
          </div>
          <div className="info-card">
            <span className="info-icon">🎯</span>
            <span>Objectif : ≤ 7 points</span>
          </div>
          <div className="info-card">
            <span className="info-icon">🏆</span>
            <span>Partie jusqu'à 100 pts</span>
          </div>
        </div>

        <div className="login-footer">
          <p className="footer-text">
            Votre pseudo sera sauvegardé localement
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;