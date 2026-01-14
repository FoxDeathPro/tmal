import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CardGrid from './CardGrid';
import DeckZone from './DeckZone';
import DrawnCardDisplay from './DrawnCardDisplay';
import ScoreBoard from './ScoreBoard';
import InitialPeekPhase from './InitialPeekPhase';
import PowerModal from './PowerModal';
import PeekCardModal from './PeekCardModal';
import BurnTimer from './BurnTimer';
import '../styles/GameTable.css';

const GameTable = ({ gameState: initialGameState, currentUsername, gameService, onBackToLobby }) => {
  // ==================== STATES ====================
  const [gameState, setGameState] = useState(initialGameState);
  const [selectedCard, setSelectedCard] = useState(null);
  const [drawnCard, setDrawnCard] = useState(null);
  const [showScoreBoard, setShowScoreBoard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [notification, setNotification] = useState(null);
  const [burnPhase, setBurnPhase] = useState(null);
  const [selectedBurnCards, setSelectedBurnCards] = useState([]);
  const [activePower, setActivePower] = useState(null);
  const [peekCard, setPeekCard] = useState(null);
  const [visibleCardIndices, setVisibleCardIndices] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const gameStateRef = useRef(gameState);

  // ==================== GAME STATE LISTENER ====================
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    const handleGameStateUpdate = (state) => {
      setGameState(state);
    };
    
    gameService.on('game_state_update', handleGameStateUpdate);
    
    return () => {
      gameService.off('game_state_update', handleGameStateUpdate);
    };
  }, [gameService]);

  // ==================== COMPUTED VALUES ====================
  const currentPlayer = gameState?.players?.find(p => p.name === currentUsername);
  const isMyTurn = gameState?.currentPlayerId === currentPlayer?.socketId;

  const arrangePlayersForDisplay = () => {
    if (!gameState?.players) return [];
    const currentPlayerIndex = gameState.players.findIndex(p => p.name === currentUsername);
    if (currentPlayerIndex === -1) return gameState.players;
    return [
      ...gameState.players.slice(currentPlayerIndex),
      ...gameState.players.slice(0, currentPlayerIndex)
    ];
  };

  const players = arrangePlayersForDisplay();
  const myPlayer = players[0];
  const opponents = players.slice(1);

  // ==================== HANDLERS ====================
  const handleCardClick = (card, index) => {
    if (burnPhase) {
      const alreadySelected = selectedBurnCards.find(c => c.index === index);
      if (alreadySelected) {
        setSelectedBurnCards(selectedBurnCards.filter(c => c.index !== index));
      } else {
        setSelectedBurnCards([...selectedBurnCards, { card, index }]);
      }
      return;
    }

    if (drawnCard) {
      gameService.emit('swapCard', { cardIndex: index });
      setDrawnCard(null);
      setSelectedCard(null);
    }
  };

  const handleDrawCard = () => {
    if (!isMyTurn || drawnCard) return;
    gameService.emit('drawCard');
  };

  const handleTakeFromDiscard = () => {
    if (!isMyTurn || drawnCard) return;
    gameService.emit('takeFromDiscard');
  };

  const handleAnnounceTamalou = () => {
    if (!isMyTurn) return;
    gameService.emit('announceTamalou');
  };

  const handleDiscardDrawnCard = () => {
    gameService.emit('discardDrawnCard');
    setDrawnCard(null);
  };

  const handleUsePower = () => {
    if (drawnCard) {
      setActivePower({
        powerType: drawnCard.value === 'Q' ? 'PEEK' : 
                   (drawnCard.value === 'J' && (drawnCard.suit === '♥' || drawnCard.suit === '♦')) ? 'EXCHANGE' : 'ADD_CARD',
        card: drawnCard,
        playerName: currentUsername
      });
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // ==================== LISTENERS ====================
  useEffect(() => {
    const handleCardDrawn = (card) => {
      setDrawnCard(card);
    };

    const handleBurnPhase = (data) => {
      setBurnPhase(data);
      setSelectedBurnCards([]);
    };

    const handleBurnPhaseEnd = () => {
      setBurnPhase(null);
      setSelectedBurnCards([]);
    };

    const handlePowerPeekResult = (data) => {
      setPeekCard(data.card);
      setTimeout(() => setPeekCard(null), 4000);
    };

    gameService.on('card_drawn', handleCardDrawn);
    gameService.on('burn_phase_start', handleBurnPhase);
    gameService.on('burn_phase_end', handleBurnPhaseEnd);
    gameService.on('power_peek_result', handlePowerPeekResult);

    return () => {
      gameService.off('card_drawn', handleCardDrawn);
      gameService.off('burn_phase_start', handleBurnPhase);
      gameService.off('burn_phase_end', handleBurnPhaseEnd);
      gameService.off('power_peek_result', handlePowerPeekResult);
    };
  }, [gameService]);

  // ==================== RENDER CONDITIONS ====================
  if (gameState?.status === 'waiting') {
    return <div className="game-table">En attente de joueurs...</div>;
  }

  if (gameState?.status === 'initial_peek') {
    return (
      <InitialPeekPhase
        gameState={gameState}
        gameService={gameService}
        currentUsername={currentUsername}
      />
    );
  }

  // ==================== MAIN RENDER ====================
  return (
    <div className="game-table-uno">
      
      {/* ==================== SETTINGS BUTTON ==================== */}
      <div 
        className="settings-trigger"
        onMouseEnter={() => setShowSettings(true)}
        onMouseLeave={() => setShowSettings(false)}
      >
        <div className="settings-icon">⚙️</div>
        
        <AnimatePresence>
          {showSettings && (
            <motion.div 
              className="settings-menu"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <button onClick={() => setShowScoreBoard(true)} className="settings-btn">
                📊 Scores
              </button>
              <button onClick={toggleFullscreen} className="settings-btn">
                {isFullscreen ? '📉' : '📈'} Fullscreen
              </button>
              <button onClick={onBackToLobby} className="settings-btn quit">
                ⬅️ Quitter
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ==================== OPPONENTS CIRCLE ==================== */}
      <div className="opponents-circle">
        {opponents.map((opponent, index) => {
          const isActive = opponent.socketId === gameState?.currentPlayerId;
          const totalOpponents = opponents.length;
          
          // Calculer position en cercle - RAYON AUGMENTÉ
          const angle = (index / totalOpponents) * 2 * Math.PI - Math.PI / 2;
          const radius = 42; // % du viewport (augmenté de 35 à 42)
          const x = 50 + radius * Math.cos(angle);
          const y = 30 + radius * Math.sin(angle); // Y ajusté aussi
          
          return (
            <div 
              key={opponent.socketId}
              className={`opponent-player ${isActive ? 'active' : ''}`}
              style={{
                left: `${x}%`,
                top: `${y}%`
              }}
            >
              <CardGrid
                cards={opponent.cards || []}
                visibleIndices={[]}
                size="small"
                isClickable={false}
                showCardNumbers={true}
              />
              <div className="opponent-info">
                <span className="opponent-name">{opponent.name}</span>
                <span className="opponent-score">{opponent.totalScore || 0} pts</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ==================== CENTER (Pioche + Défausse) ==================== */}
      <div className="center-deck-zone">
        <DeckZone
          deckCount={gameState?.deckCount || 0}
          topDiscard={gameState?.lastDiscarded}
          onDrawDeck={handleDrawCard}
          onTakeDiscard={handleTakeFromDiscard}
          canDraw={isMyTurn && !drawnCard}
          canTakeDiscard={isMyTurn && !drawnCard}
        />
        
        {burnPhase && (
          <BurnTimer
            duration={burnPhase.duration}
            onTimeout={() => {
              if (selectedBurnCards.length > 0) {
                gameService.emit('burnCard', {
                  cardIndex: selectedBurnCards[0].index
                });
              }
            }}
          />
        )}
      </div>

      {/* ==================== MY CARDS (Bottom) ==================== */}
      <div className={`my-cards-bottom ${isMyTurn ? 'my-turn' : ''}`}>
        <CardGrid
          cards={myPlayer?.cards || []}
          onCardClick={(card, index) => handleCardClick(card, index)}
          selectedIndices={
            selectedCard ? [selectedCard.index] : 
            burnPhase ? selectedBurnCards.map(c => c.index) : 
            []
          }
          visibleIndices={visibleCardIndices}
          size="normal"
          showPower={true}
          isClickable={burnPhase || (isMyTurn && drawnCard)}
          showCardNumbers={true}
        />
        
        <div className="my-info">
          <span className="my-name">{myPlayer?.name}</span>
          <span className="my-score">{myPlayer?.totalScore || 0} pts</span>
          <button 
            className="btn-tamalou-mini"
            onClick={handleAnnounceTamalou}
            disabled={!isMyTurn}
          >
            🎯
          </button>
        </div>
      </div>

      {/* ==================== MODALS & OVERLAYS ==================== */}
      
      {drawnCard && (
        <DrawnCardDisplay
          drawnCard={drawnCard}
          myCards={myPlayer?.cards || []}
          onSwap={(index) => handleCardClick(drawnCard, index)}
          onDiscard={handleDiscardDrawnCard}
          onUsePower={handleUsePower}
        />
      )}

      {activePower && (
        <PowerModal
          powerType={activePower.powerType}
          playerName={activePower.playerName}
          card={activePower.card}
          players={gameState?.players || []}
          mySocketId={currentPlayer?.socketId}
          onUsePower={(data) => {
            gameService.emit('usePower', data);
            setActivePower(null);
            setDrawnCard(null);
          }}
          onClose={() => {
            setActivePower(null);
            setDrawnCard(null);
          }}
        />
      )}

      {peekCard && (
        <PeekCardModal
          card={peekCard}
          onClose={() => setPeekCard(null)}
        />
      )}

      {showScoreBoard && (
        <ScoreBoard
          players={gameState?.players || []}
          onClose={() => setShowScoreBoard(false)}
        />
      )}

      {notification && (
        <div className="notification">
          {notification}
        </div>
      )}

    </div>
  );
};

export default GameTable;
