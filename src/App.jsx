import React, { useState, useEffect, useCallback } from 'react';
import LoginScreen from './components/LoginScreen';
import Lobby from './components/Lobby';
// import GameTable from './components/GameTable';
import TamalouCanvas from './components/TamalouCanvas';
import gameService from './services/gameService';
import './styles/App.css';

function App() {
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login', 'lobby', 'game'
  const [username, setUsername] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [notification, setNotification] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Vérifier si l'utilisateur a déjà un pseudo sauvegardé
  useEffect(() => {
    const savedUsername = localStorage.getItem('tamalou_username');
    if (savedUsername) {
      // Auto-login si le pseudo existe
      // Décommenter pour activer l'auto-login
      // handleLogin(savedUsername);
    }
  }, []);

  // Écouter les événements du jeu
  useEffect(() => {
    console.log('[App] 🚀 useEffect déclenché - username:', username);
    
    if (username) {
      console.log('[App] ✅ Installation des listeners gameService');
      
      // Connexion réussie
      gameService.on('connected', (data) => {
        console.log('[App] Connecté au serveur');
        setIsConnecting(false);
        showNotification('Connecté au serveur !', 'success');
      });

      // Déconnexion
      gameService.on('disconnected', (data) => {
        console.log('[App] Déconnecté:', data);
        showNotification('Déconnecté du serveur', 'error');
      });

      // Reconnexion
      gameService.on('reconnecting', (data) => {
        console.log('[App] Reconnexion...', data);
        showNotification(`Reconnexion en cours (${data.attemptNumber})...`, 'info');
      });

      gameService.on('reconnected', (data) => {
        console.log('[App] Reconnecté');
        showNotification('Reconnecté au serveur !', 'success');
      });

      // Erreurs de connexion
      gameService.on('error', (error) => {
        console.error('[App] Erreur:', error);
        if (error.critical) {
          showNotification(error.message, 'error', 5000);
        } else {
          showNotification(error.message, 'error');
        }
      });

      // Écouter le début de partie
      const handleGameStarted = (data) => {
        console.log('[App] 🎮 Partie démarrée - données reçues:', data);
        console.log('[App] Type de data:', typeof data);
        console.log('[App] Data.players:', data?.players);
        
        setCurrentScreen('game');
        setGameState(data);
        
        console.log('[App] ✅ Screen changé vers "game"');
        console.log('[App] ✅ GameState défini:', data);
      };

      // Écouter les mises à jour de l'état du jeu
      const handleGameStateUpdate = (state) => {
        console.log('[App] 🔔 handleGameStateUpdate APPELÉ !');
        console.log('[App] Mise à jour état jeu - status:', state?.status);
        console.log('[App] État complet:', state);
        setGameState(state);
      };

      // Écouter la fin de partie
      const handleGameEnded = (data) => {
        console.log('[App] Partie terminée', data);
        showNotification('Partie terminée !', 'info');
        setTimeout(() => {
          setCurrentScreen('lobby');
          setGameState(null);
        }, 3000);
      };

      gameService.on('game_started', handleGameStarted);
      gameService.on('game_state_update', handleGameStateUpdate);
      gameService.on('game_ended', handleGameEnded);
      
      console.log('[App] ✅ Listeners enregistrés:', {
        game_started: 'handleGameStarted',
        game_state_update: 'handleGameStateUpdate',
        game_ended: 'handleGameEnded'
      });
      console.log('[App] 📊 Nombre de listeners game_state_update:', gameService.listeners['game_state_update']?.length);

      return () => {
        gameService.off('game_started', handleGameStarted);
        gameService.off('game_state_update', handleGameStateUpdate);
        gameService.off('game_ended', handleGameEnded);
      };
    }
  }, [username]); // gameService est un singleton, pas besoin de le mettre ici

  const showNotification = (message, type = 'info', duration = 3000) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), duration);
  };

  const handleLogin = (user) => {
    console.log('[App] Connexion:', user);
    setUsername(user);
    setIsConnecting(true);
    setCurrentScreen('lobby');
  };

  const handleLogout = () => {
    console.log('[App] Déconnexion');
    gameService.disconnect();
    setUsername(null);
    setCurrentScreen('login');
    setGameState(null);
  };

  const handleBackToLobby = () => {
    console.log('[App] Retour au lobby');
    setCurrentScreen('lobby');
    setGameState(null);
  };

  return (
    <div className="app">
      {currentScreen === 'login' && (
        <LoginScreen onLogin={handleLogin} />
      )}

      {currentScreen === 'lobby' && (
        <>
          {isConnecting && (
            <div className="connection-overlay">
              <div className="spinner"></div>
              <p>Connexion au serveur...</p>
            </div>
          )}
          <Lobby 
            username={username}
            onLogout={handleLogout}
            gameService={gameService}
          />
        </>
      )}

      {currentScreen === 'game' && gameState && (
        // <GameTable 
        //   gameState={gameState}
        //   currentUsername={username}
        //   gameService={gameService}
        //   onBackToLobby={handleBackToLobby}
        // />
        <TamalouCanvas 
          gameState={gameState}
          currentUsername={username}
          gameService={gameService}
          onBackToLobby={handleBackToLobby}
        />
      )}

      {currentScreen === 'game' && !gameState && (
        <div className="loading">
          <div className="spinner"></div>
          <p style={{ marginTop: '20px', color: 'rgba(255,255,255,0.8)' }}>
            Chargement de la partie...
          </p>
        </div>
      )}

      {/* Notifications globales */}
      {notification && (
        <div className={`notification ${notification.type}`}>
          {notification.message}
        </div>
      )}
    </div>
  );
}

export default App;