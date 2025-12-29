import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import ScoreBoard from './ScoreBoard';
import InitialPeekPhase from './InitialPeekPhase';
import CardSwapAnimation from './CardSwapAnimation';
import '../styles/GameTable.css';

const GameTable = ({ gameState: initialGameState, currentUsername, gameService, onBackToLobby }) => {
  const [gameState, setGameState] = useState(initialGameState);
  const [selectedCard, setSelectedCard] = useState(null);
  const [drawnCard, setDrawnCard] = useState(null);
  const [showScoreBoard, setShowScoreBoard] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExchangeMode, setIsExchangeMode] = useState(false); // Mode sélection carte pour échange
  const [isFromDiscard, setIsFromDiscard] = useState(false); // Si la carte vient de la défausse
  const [swapAnimation, setSwapAnimation] = useState(null); // Animation d'échange
  
  // Pour l'effet 3D de la carte piochée
  const [cardRotation, setCardRotation] = useState({ x: 0, y: 0 });
  const cardRef = useRef(null);

  // Écouter les mises à jour de gameState
  useEffect(() => {
    console.log('[GameTable] 🎮 Installation listener game_state_update');
    
    const handleGameStateUpdate = (state) => {
      console.log('[GameTable] 🔔 game_state_update reçu - status:', state?.status);
      setGameState(state);
    };
    
    gameService.on('game_state_update', handleGameStateUpdate);
    
    return () => {
      console.log('[GameTable] 🗑️ Nettoyage listener game_state_update');
      gameService.off('game_state_update', handleGameStateUpdate);
    };
  }, [gameService]);

  const currentPlayer = gameState?.players?.find(p => p.name === currentUsername);
  const isMyTurn = gameState?.currentPlayerId === currentPlayer?.socketId;
  const activePlayer = gameState?.players?.find(p => p.socketId === gameState?.currentPlayerId);

  // Réorganiser les joueurs
  const arrangePlayersForDisplay = () => {
    if (!gameState?.players) return [];
    
    const currentPlayerIndex = gameState.players.findIndex(p => p.name === currentUsername);
    if (currentPlayerIndex === -1) return gameState.players;

    const arranged = [
      ...gameState.players.slice(currentPlayerIndex),
      ...gameState.players.slice(0, currentPlayerIndex)
    ];

    return arranged;
  };

  const players = arrangePlayersForDisplay();
  const myPlayer = players[0];
  const opponents = players.slice(1);

  // Gestion cartes visibles
  const [visibleCardIndices, setVisibleCardIndices] = useState([]);

  // Les cartes ne sont visibles que quand on utilise un pouvoir (Dame)
  // Pas de synchronisation automatique avec revealedCards !

  useEffect(() => {
    gameService.on('game_card_drawn', (data) => {
      setDrawnCard(data.card);
      
      // Si c'est la défausse, passer directement en mode échange
      if (isFromDiscard) {
        setIsExchangeMode(true);
      }
    });

    gameService.on('card_peeked', (data) => {
      if (!visibleCardIndices.includes(data.cardIndex)) {
        setVisibleCardIndices([...visibleCardIndices, data.cardIndex]);
      }
    });

    // Écouter les actions des joueurs (échanges)
    gameService.on('game:playerAction', (data) => {
      console.log('[GameTable] Action joueur reçue:', data);
      if (data.action === 'swap') {
        // Trouver le joueur
        const player = gameState?.players?.find(p => p.socketId === data.playerSocketId);
        
        // Déclencher l'animation
        setSwapAnimation({
          card: data.discardedCard,
          playerName: player?.name || 'Un joueur',
          cardIndex: data.cardIndex
        });
      }
    });

    return () => {
      gameService.off('game_card_drawn');
      gameService.off('card_peeked');
      gameService.off('game:playerAction');
    };
  }, [visibleCardIndices, isFromDiscard, gameState]);

  // Effet 3D sur la carte piochée - SUIT LA SOURIS SUR TOUT L'ÉCRAN
  const handleCardMouseMove = (e) => {
    if (!cardRef.current) return;
    
    // Utiliser les coordonnées de l'écran entier, pas juste la carte
    const x = e.clientX;
    const y = e.clientY;
    
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    
    // Rotation plus prononcée (divisé par 20 au lieu de 10)
    const rotateX = (y - centerY) / 20;
    const rotateY = -(x - centerX) / 20;
    
    setCardRotation({ x: rotateX, y: rotateY });
  };

  const handleCardMouseLeave = () => {
    setCardRotation({ x: 0, y: 0 });
  };

  // Actions
  const handleCardClick = (card, index) => {
    if (!isMyTurn || !drawnCard) return;
    setSelectedCard(selectedCard?.index === index ? null : { card, index });
  };

  const handleDrawCard = () => {
    if (!isMyTurn) return;
    setIsFromDiscard(false); // C'est le deck, pas la défausse
    gameService.drawCard();
  };

  const handleTakeFromDiscard = () => {
    if (!isMyTurn) return;
    setIsFromDiscard(true); // Marquer que c'est la défausse
    gameService.takeFromDiscard();
  };

  const handlePlayCard = () => {
    if (!selectedCard || !drawnCard) return;
    gameService.playCard(selectedCard.index);
    setSelectedCard(null);
    setDrawnCard(null);
    setIsExchangeMode(false);
    setIsFromDiscard(false); // Réinitialiser
    showNotification('Carte échangée !', 'success');
  };

  const handleStartExchange = () => {
    // Passer en mode sélection de carte
    setIsExchangeMode(true);
  };

  const handleDiscardDrawn = () => {
    if (!drawnCard) return;
    gameService.discardDrawnCard();
    setDrawnCard(null);
    setIsExchangeMode(false); // Réinitialiser le mode
    showNotification('Carte défaussée', 'info');
  };

  const handleAnnounceTamalou = () => {
    gameService.announceTamalou();
    showNotification('TAMALOU annoncé ! 🎯', 'success');
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  if (!gameState) {
    return (
      <div className="game-table loading">
        <div className="spinner"></div>
        <p>Chargement du jeu...</p>
      </div>
    );
  }

  return (
    <div className="game-table">
      {/* Phase de choix des 2 cartes initiales */}
      <AnimatePresence>
        {gameState?.status === 'initial_peek' && (
          <InitialPeekPhase 
            gameState={gameState}
            gameService={gameService}
            currentUsername={currentUsername}
          />
        )}
      </AnimatePresence>

      {/* ==================== HEADER ==================== */}
      <header className="game-header">
        <div className="game-info">
          <div className="game-info-text">
            <span>Partie {gameState.roomName || ''} | {gameState.players?.length || 0} joueurs | Manche {gameState.currentRound || 1}</span>
            <span>Temps de la partie : {gameState.gameTime || '0 minutes'}</span>
          </div>
        </div>

        <div className="game-actions">
          <button className="btn btn-fullscreen" onClick={toggleFullscreen}>
            {isFullscreen ? '⛶' : '⛶'} Fullscreen
          </button>
          <button className="btn btn-secondary" onClick={() => setShowScoreBoard(!showScoreBoard)}>
            📊 Scores
          </button>
          <button className="btn btn-danger" onClick={onBackToLobby}>
            Quitter
          </button>
        </div>
      </header>

      {/* ==================== MAIN LAYOUT ==================== */}
      <div className="game-area">
        
        {/* ===== VOTRE JEU (Gauche) ===== */}
        <div className="my-cards-zone">
          <div className="my-cards-title">
            <div className="my-cards-title-text">
              <span>⭐</span>
              <span>Votre jeu</span>
            </div>
            <div className="my-cards-title-score">
              {myPlayer?.totalScore || 0} points
            </div>
          </div>
          
          <div className="my-cards-grid">
            {myPlayer?.cards?.map((card, index) => (
              <motion.div
                key={`my-card-${index}`}
                className="my-card-wrapper"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  card={card}
                  isVisible={visibleCardIndices.includes(index)}
                  isHidden={!visibleCardIndices.includes(index)}
                  onClick={() => handleCardClick(card, index)}
                  isClickable={isMyTurn && drawnCard}
                  isSelected={selectedCard?.index === index}
                  size="small"
                  showPower={visibleCardIndices.includes(index)}
                />
              </motion.div>
            ))}
          </div>

          <button 
            className="btn-tamalou"
            onClick={handleAnnounceTamalou}
            disabled={!isMyTurn}
          >
            <motion.span 
              className="tamalou-icon"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              🎯
            </motion.span>
            <span>TAMALOU !</span>
          </button>
        </div>

        {/* ===== ZONE CENTRE ===== */}
        <div className="center-zone">
          <div className="main-game-block">
            {/* HEADER - 8% hauteur : Nom + Timer + Actions */}
            <div className="main-game-block-header">
              <div className="current-player-info">
                <div className="current-player-name">
                  {activePlayer?.name || 'Joueur'} 
                  {isMyTurn && ' (Vous)'}
                </div>
                {isMyTurn && (
                  <div className="current-player-timer">
                    <span className="timer-icon">⏱️</span>
                    <span>30s</span>
                  </div>
                )}
              </div>
              
              <div className="current-action">
                {!isMyTurn 
                  ? `En attente de ${activePlayer?.name || 'joueur'}...`
                  : !drawnCard 
                    ? 'Piochez une carte ou prenez la défausse'
                    : selectedCard
                      ? 'Sélectionnez Échanger ou Défausser'
                      : 'Choisissez une carte à échanger'}
              </div>
            </div>

            {/* BODY - 92% hauteur : Pioche + Défausse */}
            <div className="main-game-block-body">
              <div className="decks-container">
                {/* PIOCHE */}
                <div className="deck-wrapper">
                  <div className="deck-label pioche">PIOCHE</div>
                  <motion.div
                    className="deck-card-wrapper"
                    whileHover={{ scale: isMyTurn && !drawnCard ? 1.2 : 1.1 }}
                    whileTap={{ scale: isMyTurn && !drawnCard ? 1.05 : 1.1 }}
                    onClick={handleDrawCard}
                    style={{ cursor: isMyTurn && !drawnCard ? 'pointer' : 'default' }}
                  >
                    <Card isHidden={true} size="normal" />
                  </motion.div>
                  <div className="deck-count">{gameState.deckCount || 0} cartes</div>
                </div>

                {/* DÉFAUSSE */}
                <div className="deck-wrapper">
                  <div className="deck-label defausse">DÉFAUSSE</div>
                  <motion.div
                    className="deck-card-wrapper"
                    whileHover={{ scale: isMyTurn && !drawnCard ? 1.2 : 1.1 }}
                    whileTap={{ scale: isMyTurn && !drawnCard ? 1.05 : 1.1 }}
                    onClick={handleTakeFromDiscard}
                    style={{ cursor: isMyTurn && !drawnCard ? 'pointer' : 'default' }}
                  >
                    {gameState.lastDiscarded ? (
                      <Card 
                        card={gameState.lastDiscarded} 
                        isVisible={true}
                        size="normal"
                      />
                    ) : (
                      <div style={{ width: '90px', height: '126px', background: 'rgba(255,255,255,0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '12px' }}>
                        Vide
                      </div>
                    )}
                  </motion.div>
                  {/* Affichage des points EN DEHORS de la carte */}
                  {gameState.lastDiscarded && (
                    <div className="card-points-display">
                      {gameState.lastDiscarded.value} {gameState.lastDiscarded.value === 1 ? 'pt' : 'pts'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ===== ADVERSAIRES (Bas) ===== */}
        <div className="opponents-zone">
          {opponents.map((opponent) => (
            <div 
              key={opponent.socketId || opponent.id}
              className={`opponent-box ${gameState.currentPlayerId === opponent.socketId ? 'is-active' : ''}`}
            >
              <div className="opponent-header">
                <div className="opponent-name">{opponent.name}</div>
                <div className="opponent-score">{opponent.totalScore || 0} points</div>
              </div>
              
              <div 
                className="opponent-cards"
                data-card-count={opponent.cards?.length || 0}
              >
                {opponent.cards?.map((card, index) => (
                  <div 
                    key={`${opponent.id}-card-${index}`}
                    className="opponent-card-wrapper"
                  >
                    <Card isHidden={true} size="small" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ==================== MODAL CARTE PIOCHÉE ==================== */}
      <AnimatePresence>
        {drawnCard && (
          <motion.div 
            className="drawn-card-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className={`drawn-card-content ${isExchangeMode ? 'exchange-mode' : ''}`}>
              
              {!isExchangeMode ? (
                // MODE 1 : Voir la carte avec effet 3D
                <>
                  <div 
                    ref={cardRef}
                    className="drawn-card-3d"
                    style={{
                      transform: `rotateX(${cardRotation.x}deg) rotateY(${cardRotation.y}deg)`
                    }}
                    onMouseMove={handleCardMouseMove}
                    onMouseLeave={handleCardMouseLeave}
                  >
                    <div className="drawn-card-inner">
                      <Card 
                        card={drawnCard} 
                        isVisible={true}
                        size="large"
                        showPower={true}
                      />
                    </div>
                  </div>

                  <div className="drawn-card-actions">
                    <button 
                      className="btn btn-exchange"
                      onClick={handleStartExchange}
                    >
                      🔄 Échanger
                    </button>
                    {!isFromDiscard && (
                      <button 
                        className="btn btn-discard"
                        onClick={handleDiscardDrawn}
                      >
                        🗑️ Défausser
                      </button>
                    )}
                  </div>
                </>
              ) : (
                // MODE 2 : Sélection de carte pour échange
                <div className="exchange-selection-container">
                  {/* Gauche : Carte piochée */}
                  <div className="exchange-left">
                    <div className="exchange-label">Carte piochée</div>
                    <Card 
                      card={drawnCard} 
                      isVisible={true}
                      size="medium"
                      showPower={true}
                    />
                  </div>

                  {/* Droite : Toutes mes cartes */}
                  <div className="exchange-right">
                    <div className="exchange-label">
                      {selectedCard 
                        ? 'Cliquez sur "Confirmer" pour échanger' 
                        : 'Choisissez une carte à échanger'}
                    </div>
                    <div className="exchange-cards-grid">
                      {currentPlayer?.cards?.map((card, index) => (
                        <motion.div
                          key={`exchange-card-${index}`}
                          className={`exchange-card-wrapper ${selectedCard?.index === index ? 'selected' : ''}`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleCardClick(card, index)}
                        >
                          <Card
                            card={card}
                            isVisible={false}
                            isHidden={true}
                            size="small"
                          />
                          {selectedCard?.index === index && (
                            <div className="selection-indicator">✓</div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                    <button 
                      className="btn btn-confirm-exchange"
                      onClick={handlePlayCard}
                      disabled={!selectedCard}
                    >
                      ✅ Confirmer l'échange
                    </button>
                  </div>
                </div>
              )}
              
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ScoreBoard Modal */}
      <AnimatePresence>
        {showScoreBoard && (
          <ScoreBoard 
            players={players}
            onClose={() => setShowScoreBoard(false)}
          />
        )}
      </AnimatePresence>

      {/* Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            className="notification"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            style={{
              position: 'fixed',
              top: '80px',
              right: '20px',
              background: 'rgba(138, 43, 226, 0.95)',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '12px',
              fontWeight: '600',
              zIndex: 2000,
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
            }}
          >
            {notification.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animation d'échange de carte */}
      {swapAnimation && (
        <CardSwapAnimation
          card={swapAnimation.card}
          playerName={swapAnimation.playerName}
          cardIndex={swapAnimation.cardIndex}
          onComplete={() => setSwapAnimation(null)}
        />
      )}
    </div>
  );
};

export default GameTable;