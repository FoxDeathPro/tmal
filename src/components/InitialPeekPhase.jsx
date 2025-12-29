import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import '../styles/InitialPeekPhase.css';

const InitialPeekPhase = ({ gameState, gameService, currentUsername }) => {
  const [selectedCards, setSelectedCards] = useState([]);
  const [timeLeft, setTimeLeft] = useState(15);
  const [confirmed, setConfirmed] = useState(false);
  const [revealPhase, setRevealPhase] = useState(false);
  const [revealTimer, setRevealTimer] = useState(6);
  const [readyCount, setReadyCount] = useState(0);
  const [cardsToReveal, setCardsToReveal] = useState([]); // Cartes à afficher pendant la révélation

  // Récupérer le joueur actuel et ses cartes
  const currentPlayer = gameState?.players?.find(p => {
    if (gameService?.socket?.id) {
      if (p.socketId === gameService.socket.id || p.id === gameService.socket.id) {
        return true;
      }
    }
    if (currentUsername && p.name === currentUsername) {
      return true;
    }
    return false;
  });

  const myCards = currentPlayer?.cards || [];
  const totalPlayers = gameState?.players?.length || 0;
  
  // Pour l'affichage des cartes révélées, utiliser hand qui contient toutes les cartes
  // car revealedCards vient du backend et peut être [] pour les autres joueurs
  const myRevealedCards = currentPlayer?.revealedCards || [];

  // Initialiser readyCount depuis gameState
  useEffect(() => {
    if (gameState?.playersReadyCount !== undefined) {
      setReadyCount(gameState.playersReadyCount);
    }
  }, [gameState?.playersReadyCount]);

  // Debug logs - et initialiser cardsToReveal si on a déjà revealedCards
  useEffect(() => {
    console.log('[InitialPeekPhase] gameState:', gameState);
    console.log('[InitialPeekPhase] myCards:', myCards);
    console.log('[InitialPeekPhase] currentPlayer:', currentPlayer);
    console.log('[InitialPeekPhase] myRevealedCards:', myRevealedCards);
    
    // Si on a déjà des revealedCards et qu'on n'a pas encore de cardsToReveal
    // (cas où le joueur n'a pas confirmé mais le backend a déjà initialisé [0, 1])
    if (myRevealedCards.length > 0 && cardsToReveal.length === 0 && !confirmed) {
      console.log('[InitialPeekPhase] Initialisation cardsToReveal avec défaut:', myRevealedCards);
      setCardsToReveal(myRevealedCards);
    }
  }, [gameState, myCards, currentPlayer, myRevealedCards, cardsToReveal, confirmed]);

  // Timer de sélection (15 secondes) - S'ARRÊTE si tous ont validé
  useEffect(() => {
    if (revealPhase) return; // Si déjà en révélation, ne rien faire
    
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [revealPhase]);

  // Écouter la mise à jour du nombre de joueurs prêts
  useEffect(() => {
    const handlePlayersReadyUpdate = (data) => {
      console.log('[InitialPeekPhase] Mise à jour joueurs prêts:', data);
      setReadyCount(data.readyCount);
    };

    const handleGameStateUpdate = (adaptedState) => {
      console.log('[InitialPeekPhase] 📨 Réception game_state_update');
      const me = adaptedState?.players?.find(p => 
        p.socketId === gameService?.socket?.id || p.name === currentUsername
      );
      
      // Mettre à jour cardsToReveal si ça a changé (joueur a confirmé entre temps)
      if (me?.revealedCards?.length > 0) {
        const currentCards = JSON.stringify(cardsToReveal.sort());
        const newCards = JSON.stringify([...me.revealedCards].sort());
        if (currentCards !== newCards) {
          console.log('[InitialPeekPhase] 📨 Mise à jour cardsToReveal:', me.revealedCards);
          setCardsToReveal(me.revealedCards);
        }
      }
    };

    const handleRevealPhaseStart = () => {
      console.log('[InitialPeekPhase] 🎴 Événement revealPhaseStart reçu du backend !');
      if (!revealPhase) {
        setRevealPhase(true);
      }
    };

    gameService.on('players_ready_update', handlePlayersReadyUpdate);
    gameService.on('game_state_update', handleGameStateUpdate);
    gameService.on('game:revealPhaseStart', handleRevealPhaseStart);

    return () => {
      gameService.off('players_ready_update', handlePlayersReadyUpdate);
      gameService.off('game_state_update', handleGameStateUpdate);
      gameService.off('game:revealPhaseStart', handleRevealPhaseStart);
    };
  }, [gameService, currentUsername, revealPhase, cardsToReveal]);

  // Timer visuel (juste pour l'affichage)
  useEffect(() => {
    console.log('[InitialPeekPhase] Timer:', timeLeft);
  }, [timeLeft]);

  // Quand myRevealedCards est rempli → passer en révélation
  useEffect(() => {
    if (timeLeft === 0 && !revealPhase && myRevealedCards.length > 0) {
      console.log('[InitialPeekPhase] ✅ revealedCards reçu:', myRevealedCards);
      console.log('[InitialPeekPhase] 🎴 Passage en phase révélation !');
      setRevealPhase(true);
    }
  }, [timeLeft, revealPhase, myRevealedCards]);

  // Timer de révélation (6 secondes)
  useEffect(() => {
    if (!revealPhase) return;

    console.log('[InitialPeekPhase] 🎴 Timer de révélation démarré (6s)');
    
    const interval = setInterval(() => {
      setRevealTimer(prev => {
        console.log('[InitialPeekPhase] Révélation timer:', prev);
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [revealPhase]);

  // Gérer la sélection d'une carte
  const toggleCardSelection = (index) => {
    if (confirmed || revealPhase) return;

    setSelectedCards(prev => {
      if (prev.includes(index)) {
        // Désélectionner
        return prev.filter(i => i !== index);
      } else if (prev.length < 2) {
        // Sélectionner (max 2)
        return [...prev, index];
      } else {
        // Remplacer la première carte sélectionnée
        return [prev[1], index];
      }
    });
  };

  // Confirmer le choix
  const handleConfirm = () => {
    if (selectedCards.length !== 2 || confirmed || revealPhase) return;

    console.log('[InitialPeekPhase] Confirmation du choix:', selectedCards);
    setConfirmed(true);
    setCardsToReveal(selectedCards); // Stocker pour la révélation
    gameService.chooseInitialCards(selectedCards);
  };

  return (
    <motion.div 
      className="initial-peek-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="initial-peek-container">
        {/* Header avec timer */}
        <div className="initial-peek-header">
          <h2>
            {!revealPhase 
              ? '🎯 Choisissez 2 cartes à mémoriser' 
              : '👀 Mémorisez vos cartes !'}
          </h2>
          <div className={`initial-peek-timer ${
            !revealPhase && timeLeft <= 5 ? 'urgent' : ''
          }`}>
            <span className="timer-icon">⏱️</span>
            <span className="timer-value">
              {!revealPhase ? `${timeLeft}s` : `${revealTimer}s`}
            </span>
          </div>
        </div>

        {/* Instructions */}
        <div className="initial-peek-instructions">
          {!confirmed && !revealPhase ? (
            <>
              <p>Cliquez sur <strong>2 cartes</strong> que vous souhaitez mémoriser.</p>
              <p className="instruction-detail">Les cartes seront révélées une fois le timer terminé.</p>
            </>
          ) : !revealPhase ? (
            <p className="confirmed-message">
              ✅ Choix confirmé ! En attente de la fin du timer... ({readyCount}/{totalPlayers})
            </p>
          ) : (
            <p className="reveal-message">
              🔥 Mémorisez bien vos cartes, elles vont se cacher dans {revealTimer} secondes !
            </p>
          )}
        </div>

        {/* Grille de cartes 2x2 */}
        <div className="initial-peek-cards">
          {myCards.length > 0 ? (
            myCards.map((card, index) => (
              <motion.div
                key={`initial-card-${index}`}
                className={`initial-card-wrapper ${
                  selectedCards.includes(index) ? 'selected' : ''
                } ${confirmed ? 'locked' : ''}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1
                }}
                transition={{ 
                  delay: index * 0.1,
                  type: 'spring',
                  stiffness: 200
                }}
                onClick={() => toggleCardSelection(index)}
                whileHover={!confirmed && !revealPhase ? { scale: 1.05, y: -5 } : {}}
                whileTap={!confirmed && !revealPhase ? { scale: 0.95 } : {}}
              >
                <Card 
                  card={card}
                  // En phase de révélation : afficher les cartes dans cardsToReveal
                  isVisible={revealPhase && cardsToReveal.includes(index)}
                  isHidden={!revealPhase || !cardsToReveal.includes(index)}
                  size="medium"
                  showPower={false}
                />
                
                {/* Badge de sélection (1 ou 2) */}
                {selectedCards.includes(index) && !revealPhase && (
                  <motion.div 
                    className="selection-badge"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring' }}
                  >
                    {selectedCards.indexOf(index) + 1}
                  </motion.div>
                )}
              </motion.div>
            ))
          ) : (
            <div style={{ 
              gridColumn: '1 / -1',
              textAlign: 'center',
              color: 'white',
              fontSize: '1.2rem',
              padding: '2rem'
            }}>
              Chargement de vos cartes...
            </div>
          )}
        </div>

        {/* Bouton de confirmation */}
        {!revealPhase && (
          <motion.button
            className="btn-confirm-selection"
            disabled={selectedCards.length !== 2 || confirmed}
            onClick={handleConfirm}
            whileHover={selectedCards.length === 2 && !confirmed ? { scale: 1.05 } : {}}
            whileTap={selectedCards.length === 2 && !confirmed ? { scale: 0.95 } : {}}
            animate={selectedCards.length === 2 && !confirmed ? {
              boxShadow: [
                '0 0 20px rgba(138, 43, 226, 0.5)',
                '0 0 40px rgba(138, 43, 226, 0.8)',
                '0 0 20px rgba(138, 43, 226, 0.5)',
              ]
            } : {}}
            transition={{
              boxShadow: {
                repeat: Infinity,
                duration: 1.5
              }
            }}
          >
            {confirmed 
              ? '✓ Choix confirmé'
              : selectedCards.length === 2 
                ? '✓ Confirmer mon choix'
                : `Sélectionnez ${2 - selectedCards.length} carte${selectedCards.length === 1 ? '' : 's'}`
            }
          </motion.button>
        )}

        {/* Compteur de joueurs prêts */}
        <div className="players-ready-indicator">
          <div className="ready-dots">
            {Array.from({ length: totalPlayers }).map((_, i) => (
              <motion.div
                key={`ready-dot-${i}`}
                className={`ready-dot ${i < readyCount ? 'ready' : ''}`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.05 }}
              />
            ))}
          </div>
          <p>{readyCount}/{totalPlayers} joueur{totalPlayers > 1 ? 's' : ''} prêt{readyCount > 1 ? 's' : ''}</p>
        </div>
      </div>
    </motion.div>
  );
};

export default InitialPeekPhase;
