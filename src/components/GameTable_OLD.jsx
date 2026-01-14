import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import CardGrid from './CardGrid';
import ScoreBoard from './ScoreBoard';
import InitialPeekPhase from './InitialPeekPhase';
import CardSwapAnimation from './CardSwapAnimation';
import BurnTimer from './BurnTimer';
import BurnRevealAnimation from './BurnRevealAnimation';
import PowerModal from './PowerModal';
import PeekCardModal from './PeekCardModal';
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
  const [hiddenCard, setHiddenCard] = useState(null); // { playerSocketId, cardIndex } - Carte temporairement masquée
  const [frozenDiscard, setFrozenDiscard] = useState(null); // Défausse gelée pendant l'animation
  const [burnPhase, setBurnPhase] = useState(null); // { card, duration } - Phase de burn active
  const [selectedBurnCards, setSelectedBurnCards] = useState([]); // Array de { card, index } - Cartes sélectionnées pour brûler
  const [burnRevealAnimations, setBurnRevealAnimations] = useState([]); // Array d'animations de révélation
  const [activePower, setActivePower] = useState(null); // { powerType, playerSocketId, playerName, card }
  const [peekCard, setPeekCard] = useState(null); // Carte révélée par PEEK
  
  // Pour l'effet 3D de la carte piochée
  const [cardRotation, setCardRotation] = useState({ x: 0, y: 0 });
  const cardRef = useRef(null);
  const gameStateRef = useRef(gameState); // Ref pour éviter les re-renders
  const isFromDiscardRef = useRef(isFromDiscard); // Ref pour isFromDiscard

  // Mettre à jour les refs quand les valeurs changent
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    isFromDiscardRef.current = isFromDiscard;
  }, [isFromDiscard]);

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

  // DEBUG : Afficher l'ordre des cartes
  useEffect(() => {
    if (myPlayer?.cards) {
      console.log('🃏 MES CARTES ORDRE:', myPlayer.cards.map((c, i) => 
        `[${i}]: ${c?.value}${c?.suit}`
      ).join(', '));
      console.log('🃏 Positions visuelles :');
      console.log('   [0] = Haut gauche    [1] = Haut droite');
      console.log('   [2] = Bas gauche     [3] = Bas droite');
    }
  }, [myPlayer?.cards]);

  // Gestion cartes visibles
  const [visibleCardIndices, setVisibleCardIndices] = useState([]);

  // Les cartes ne sont visibles que quand on utilise un pouvoir (Dame)
  // Pas de synchronisation automatique avec revealedCards !

  useEffect(() => {
    console.log('[GameTable] 🔧 Installation des listeners (une seule fois)');
    
    gameService.on('game_card_drawn', (data) => {
      setDrawnCard(data.card);
      
      // Si c'est la défausse, passer directement en mode échange
      if (isFromDiscardRef.current) {
        setIsExchangeMode(true);
      }
    });

    gameService.on('card_peeked', (data) => {
      setVisibleCardIndices(prev => {
        if (!prev.includes(data.cardIndex)) {
          return [...prev, data.cardIndex];
        }
        return prev;
      });
    });

    // Écouter les actions des joueurs (échanges)
    gameService.on('player_action', (data) => {
      console.log('[GameTable] 🎬 Action joueur reçue:', data);
      console.log('[GameTable] 🔍 Carte défaussée:', data.discardedCard);
      console.log('[GameTable] 🔍 Carte COMPLÈTE:', JSON.stringify(data.discardedCard, null, 2));
      
      if (data.action === 'swap') {
        console.log('[GameTable] 🎴 Déclenchement animation échange');
        
        // Trouver le joueur qui a joué (utiliser gameStateRef)
        const player = gameStateRef.current?.players?.find(p => p.socketId === data.playerSocketId);
        console.log('[GameTable] 👤 Joueur qui a joué:', player?.name, '- socketId:', data.playerSocketId);
        console.log('[GameTable] 📍 Index carte:', data.cardIndex);
        
        // Calculer la position de la carte
        let cardElement = null;
        const mySocketId = gameService.socket?.id;
        
        if (data.playerSocketId === mySocketId) {
          // C'est MOI qui ai joué → Mon jeu est à GAUCHE
          console.log('[GameTable] 📍 Cherche carte dans MON jeu (gauche)');
          cardElement = document.querySelector(`.my-card-wrapper:nth-child(${data.cardIndex + 1})`);
        } else {
          // C'est un adversaire → Son jeu est en BAS (dans la zone adversaires)
          console.log('[GameTable] 📍 Cherche carte dans jeu adversaire (bas)');
          console.log('[GameTable] 📍 SocketId adversaire:', data.playerSocketId);
          // Chercher par data-socket-id
          cardElement = document.querySelector(`.opponent-box[data-socket-id="${data.playerSocketId}"] .opponent-card-wrapper:nth-child(${data.cardIndex + 1})`);
          console.log('[GameTable] 📍 Sélecteur:', `.opponent-box[data-socket-id="${data.playerSocketId}"] .opponent-card-wrapper:nth-child(${data.cardIndex + 1})`);
          console.log('[GameTable] 📍 Élément trouvé:', cardElement);
        }
        
        let cardPosition = null;
        if (cardElement) {
          const rect = cardElement.getBoundingClientRect();
          cardPosition = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
          };
          console.log('[GameTable] 📍 Position carte calculée:', cardPosition);
        } else {
          console.log('[GameTable] ⚠️ Carte non trouvée dans le DOM, position par défaut');
          // Position par défaut au centre de l'écran
          cardPosition = {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2
          };
        }
        
        // Masquer la carte chez le joueur qui a joué
        setHiddenCard({
          playerSocketId: data.playerSocketId,
          cardIndex: data.cardIndex
        });
        
        // Geler la défausse actuelle pendant l'animation
        setFrozenDiscard(gameStateRef.current?.lastDiscarded);
        
        // Déclencher l'animation
        const animData = {
          card: data.discardedCard,
          playerName: player?.name || 'Un joueur',
          playerSocketId: data.playerSocketId,
          cardIndex: data.cardIndex,
          cardPosition: cardPosition // Ajouter la position
        };
        console.log('[GameTable] 📦 Données animation:', animData);
        console.log('[GameTable] 📦 Carte animation COMPLÈTE:', JSON.stringify(animData.card, null, 2));
        setSwapAnimation(animData);
      }
    });

    // Écouter la phase BURN
    gameService.on('burn_phase_start', (data) => {
      console.log('[GameTable] 🔥 Phase BURN démarrée:', data);
      setBurnPhase({
        card: data.card,
        duration: data.duration
      });
    });

    gameService.on('burn_phase_end', () => {
      console.log('[GameTable] 🔥 Phase BURN terminée');
      setBurnPhase(null);
      setSelectedBurnCards([]); // Réinitialiser le tableau
    });

    gameService.on('card_burned', (data) => {
      console.log('[GameTable] 🔥 Carte brûlée par', data.playerName, ':', data.card);
      
      // Calculer la position de la carte
      let cardPosition = null;
      const mySocketId = gameService.socket?.id;
      
      if (data.playerSocketId === mySocketId) {
        // Ma carte
        const cardElement = document.querySelector(`.my-card-wrapper:nth-child(${data.cardIndex + 1})`);
        if (cardElement) {
          const rect = cardElement.getBoundingClientRect();
          cardPosition = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      } else {
        // Carte d'un adversaire
        const cardElement = document.querySelector(`.opponent-box[data-socket-id="${data.playerSocketId}"] .opponent-card-wrapper:nth-child(${data.cardIndex + 1})`);
        if (cardElement) {
          const rect = cardElement.getBoundingClientRect();
          cardPosition = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      }
      
      // Ajouter l'animation de révélation
      const animId = Date.now() + Math.random();
      setBurnRevealAnimations(prev => [...prev, {
        id: animId,
        playerName: data.playerName,
        card: data.card,
        cardPosition,
        isSuccess: true
      }]);
    });

    gameService.on('burn_failed', (data) => {
      console.log('[GameTable] ❌ Burn échoué par', data.playerName, ':', data.attemptedCard);
      
      // Calculer la position de la carte
      let cardPosition = null;
      const mySocketId = gameService.socket?.id;
      
      if (data.playerSocketId === mySocketId) {
        // Ma carte
        const cardElement = document.querySelector(`.my-card-wrapper:nth-child(${data.cardIndex + 1})`);
        if (cardElement) {
          const rect = cardElement.getBoundingClientRect();
          cardPosition = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      } else {
        // Carte d'un adversaire
        const cardElement = document.querySelector(`.opponent-box[data-socket-id="${data.playerSocketId}"] .opponent-card-wrapper:nth-child(${data.cardIndex + 1})`);
        if (cardElement) {
          const rect = cardElement.getBoundingClientRect();
          cardPosition = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      }
      
      // Ajouter l'animation de révélation
      const animId = Date.now() + Math.random();
      setBurnRevealAnimations(prev => [...prev, {
        id: animId,
        playerName: data.playerName,
        card: data.attemptedCard,
        cardPosition,
        isSuccess: false
      }]);
    });

    // Écouter l'activation des pouvoirs
    gameService.on('power_activated', (data) => {
      console.log('[GameTable] 🃏 Pouvoir activé:', data);
      setActivePower({
        powerType: data.powerType,
        playerSocketId: data.playerSocketId,
        playerName: data.playerName,
        card: data.card
      });
      
      // Notification différente selon si c'est moi ou un autre
      const mySocketId = gameService.socket?.id;
      if (data.playerSocketId === mySocketId) {
        // C'est MOI qui ai le pouvoir
        showNotification(`🃏 Votre pouvoir : ${getPowerName(data.powerType)}`, 'power');
      } else {
        // C'est un autre joueur
        showNotification(`🃏 ${data.playerName} utilise : ${getPowerName(data.powerType)}`, 'info');
      }
    });
    
    // Résultat du pouvoir PEEK
    gameService.on('power_peek_result', (data) => {
      console.log('[GameTable] 👁️ Carte révélée:', data.card);
      setPeekCard(data.card);
    });

    return () => {
      console.log('[GameTable] 🗑️ Nettoyage des listeners');
      gameService.off('game_card_drawn');
      gameService.off('card_peeked');
      gameService.off('player_action');
      gameService.off('burn_phase_start');
      gameService.off('burn_phase_end');
      gameService.off('card_burned');
      gameService.off('burn_failed');
      gameService.off('power_activated');
      gameService.off('power_peek_result');
    };
  }, []); // AUCUNE dépendance !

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

  // Helper pour obtenir le nom du pouvoir
  const getPowerName = (powerType) => {
    switch (powerType) {
      case 'PEEK': return 'Regarder une carte';
      case 'EXCHANGE': return 'Échanger deux cartes';
      case 'ADD_CARD': return 'Ajouter une carte';
      default: return 'Pouvoir spécial';
    }
  };

  // Actions
  const handleCardClick = (card, index) => {
    // Si en phase burn, toggle la sélection (plusieurs cartes possibles)
    if (burnPhase) {
      console.log('[GameTable] 🔥 Click sur carte pendant burn - index:', index);
      console.log('[GameTable] 📋 selectedBurnCards avant:', selectedBurnCards);
      
      // Vérifier si déjà sélectionnée
      const alreadySelected = selectedBurnCards.find(c => c.index === index);
      console.log('[GameTable] 🔍 Déjà sélectionnée ?', !!alreadySelected);
      
      if (alreadySelected) {
        // Désélectionner
        console.log('[GameTable] ➖ Désélection carte');
        setSelectedBurnCards(prev => {
          const newCards = prev.filter(c => c.index !== index);
          console.log('[GameTable] 📋 Nouvelles cartes sélectionnées:', newCards);
          return newCards;
        });
      } else {
        // Ajouter à la sélection
        console.log('[GameTable] ➕ Ajout carte à la sélection');
        setSelectedBurnCards(prev => {
          const newCards = [...prev, { card, index }];
          console.log('[GameTable] 📋 Nouvelles cartes sélectionnées:', newCards);
          return newCards;
        });
      }
      return;
    }
    
    // Sinon, comportement normal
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
    setIsExchangeMode(false);
    setIsFromDiscard(false); // Réinitialiser aussi ici
    showNotification('Carte défaussée', 'info');
  };

  const handleAnnounceTamalou = () => {
    gameService.announceTamalou();
    showNotification('TAMALOU annoncé ! 🎯', 'success');
  };

  const handleUsePower = (powerData) => {
    console.log('[GameTable] 🃏 Utilisation du pouvoir:', powerData);
    
    switch (powerData.type) {
      case 'PEEK':
        gameService.usePowerPeek(powerData.targetPlayerId, powerData.cardIndex);
        break;
      case 'EXCHANGE':
        gameService.usePowerExchange(
          powerData.player1Id, 
          powerData.card1Index, 
          powerData.player2Id, 
          powerData.card2Index
        );
        break;
      case 'ADD_CARD':
        gameService.usePowerAddCard(powerData.targetPlayerId);
        break;
    }
    
    // Fermer le modal
    setActivePower(null);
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
            {myPlayer?.cards?.map((card, index) => {
              // Vérifier si cette carte doit être masquée
              const shouldHide = hiddenCard && 
                                 hiddenCard.playerSocketId === myPlayer?.socketId && 
                                 hiddenCard.cardIndex === index;
              
              return (
                <motion.div
                  key={`my-card-${index}`}
                  className="my-card-wrapper"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ 
                    opacity: shouldHide ? 0 : 1, 
                    y: 0 
                  }}
                  transition={{ delay: index * 0.05 }}
                  style={{ 
                    visibility: shouldHide ? 'hidden' : 'visible'
                  }}
                >
                  <Card
                    card={card}
                    isVisible={visibleCardIndices.includes(index)}
                    isHidden={!visibleCardIndices.includes(index)}
                    onClick={() => handleCardClick(card, index)}
                    isClickable={burnPhase || (isMyTurn && drawnCard)}
                    isSelected={selectedCard?.index === index || (burnPhase && selectedBurnCards.some(c => c.index === index))}
                    size="small"
                    showPower={visibleCardIndices.includes(index)}
                  />
                </motion.div>
              );
            })}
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
                    {/* Utiliser frozenDiscard pendant l'animation, sinon gameState.lastDiscarded */}
                    {(frozenDiscard || gameState.lastDiscarded) ? (
                      <Card 
                        card={frozenDiscard || gameState.lastDiscarded} 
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
                  {(frozenDiscard || gameState.lastDiscarded) && (
                    <div className="card-points-display">
                      {(frozenDiscard || gameState.lastDiscarded).points} {(frozenDiscard || gameState.lastDiscarded).points === 1 ? 'pt' : 'pts'}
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
              data-socket-id={opponent.socketId}
            >
              <div className="opponent-header">
                <div className="opponent-name">{opponent.name}</div>
                <div className="opponent-score">{opponent.totalScore || 0} points</div>
              </div>
              
              <div 
                className="opponent-cards"
                data-card-count={opponent.cards?.length || 0}
              >
                {opponent.cards?.map((card, index) => {
                  // Vérifier si cette carte doit être masquée
                  const shouldHide = hiddenCard && 
                                     hiddenCard.playerSocketId === opponent.socketId && 
                                     hiddenCard.cardIndex === index;
                  
                  return (
                    <div 
                      key={`${opponent.id}-card-${index}`}
                      className="opponent-card-wrapper"
                      style={{ 
                        opacity: shouldHide ? 0 : 1,
                        visibility: shouldHide ? 'hidden' : 'visible'
                      }}
                    >
                      <Card isHidden={true} size="small" />
                    </div>
                  );
                })}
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
          cardPosition={swapAnimation.cardPosition}
          onPhaseChange={(phase) => {
            console.log('[GameTable] Phase animation:', phase);
            if (phase === 'done') {
              // Réafficher la carte
              setHiddenCard(null);
              // Dégeler la défausse
              setFrozenDiscard(null);
              // Toast final
              showNotification(
                `${swapAnimation.playerName} a défaussé ${swapAnimation.card.value}${swapAnimation.card.suit}`,
                'info'
              );
            }
          }}
          onComplete={() => {
            setSwapAnimation(null);
          }}
        />
      )}

      {/* Timer de BURN */}
      {burnPhase && (
        <BurnTimer
          card={burnPhase.card}
          duration={burnPhase.duration}
          onComplete={() => {
            console.log('[GameTable] ⏱️ Timer burn terminé - onComplete déclenché !');
            console.log('[GameTable] 📋 selectedBurnCards:', selectedBurnCards);
            console.log('[GameTable] 📋 Nombre de cartes sélectionnées:', selectedBurnCards.length);
            
            // Envoyer toutes les cartes sélectionnées
            if (selectedBurnCards.length > 0) {
              console.log('[GameTable] 🔥 Envoi cartes sélectionnées:', selectedBurnCards.map(c => c.index));
              
              // Envoyer chaque carte au backend
              selectedBurnCards.forEach(({ index }, i) => {
                console.log(`[GameTable] 🔥 Envoi carte ${i + 1}/${selectedBurnCards.length} - index:`, index);
                gameService.burnCard(index);
              });
            } else {
              console.log('[GameTable] ℹ️ Aucune carte sélectionnée');
            }
            
            // Réinitialiser après un court délai (pour laisser l'animation)
            setTimeout(() => {
              console.log('[GameTable] 🧹 Réinitialisation selectedBurnCards');
              setSelectedBurnCards([]);
            }, 100);
          }}
        />
      )}

      {/* Animations de révélation de burn */}
      {burnRevealAnimations.map((anim) => (
        <BurnRevealAnimation
          key={anim.id}
          playerName={anim.playerName}
          card={anim.card}
          cardPosition={anim.cardPosition}
          isSuccess={anim.isSuccess}
          onComplete={() => {
            console.log('[GameTable] Animation révélation terminée:', anim.id);
            setBurnRevealAnimations(prev => prev.filter(a => a.id !== anim.id));
          }}
        />
      ))}

      {/* Modal de pouvoir */}
      {activePower && activePower.playerSocketId === gameService.socket?.id && (
        <PowerModal
          powerType={activePower.powerType}
          playerName={activePower.playerName}
          card={activePower.card}
          players={gameState.players}
          mySocketId={gameService.socket?.id}
          onUsePower={handleUsePower}
          onClose={() => setActivePower(null)}
        />
      )}

      {/* Modal carte révélée (PEEK) */}
      {peekCard && (
        <PeekCardModal
          card={peekCard}
          duration={4000}
          onComplete={() => setPeekCard(null)}
        />
      )}
    </div>
  );
};

export default GameTable;