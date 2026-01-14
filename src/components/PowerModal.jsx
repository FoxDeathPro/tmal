import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './Card';
import CardGrid from './CardGrid';
import '../styles/PowerModal.css';

const PowerModal = ({ 
  powerType,      // 'PEEK' | 'EXCHANGE' | 'ADD_CARD'
  playerName,     // Nom du joueur qui a le pouvoir
  card,           // Carte qui a déclenché le pouvoir
  players,        // Liste des joueurs
  mySocketId,     // Mon ID
  onUsePower,     // Callback quand le pouvoir est utilisé
  onClose         // Callback pour fermer (pas utilisé car auto)
}) => {
  // States pour PEEK
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [selectedCardIndex, setSelectedCardIndex] = useState(null);
  
  // States pour EXCHANGE
  const [exchange1Player, setExchange1Player] = useState(null);
  const [exchange1Card, setExchange1Card] = useState(null);
  const [exchange2Player, setExchange2Player] = useState(null);
  const [exchange2Card, setExchange2Card] = useState(null);
  
  // State pour ADD_CARD
  const [targetPlayer, setTargetPlayer] = useState(null);

  // Obtenir les infos du pouvoir
  const getPowerInfo = () => {
    switch (powerType) {
      case 'PEEK':
        return {
          icon: '👑',
          title: 'Regarder une carte',
          color: '#9b59b6'
        };
      case 'EXCHANGE':
        return {
          icon: '🔴',
          title: 'Échanger deux cartes',
          color: '#e74c3c'
        };
      case 'ADD_CARD':
        return {
          icon: '⚫',
          title: 'Ajouter une carte',
          color: '#34495e'
        };
      default:
        return { icon: '🃏', title: 'Pouvoir', color: '#3498db' };
    }
  };

  const powerInfo = getPowerInfo();

  // Validation
  const canSubmit = () => {
    switch (powerType) {
      case 'PEEK':
        return selectedPlayer !== null && selectedCardIndex !== null;
      case 'EXCHANGE':
        return exchange1Player && exchange1Card !== null && 
               exchange2Player && exchange2Card !== null;
      case 'ADD_CARD':
        return targetPlayer !== null;
      default:
        return false;
    }
  };

  // Soumettre
  const handleSubmit = () => {
    if (!canSubmit()) return;

    switch (powerType) {
      case 'PEEK':
        onUsePower({
          type: 'PEEK',
          targetPlayerId: selectedPlayer,
          cardIndex: selectedCardIndex
        });
        break;
      case 'EXCHANGE':
        onUsePower({
          type: 'EXCHANGE',
          player1Id: exchange1Player,
          card1Index: exchange1Card,
          player2Id: exchange2Player,
          card2Index: exchange2Card
        });
        break;
      case 'ADD_CARD':
        onUsePower({
          type: 'ADD_CARD',
          targetPlayerId: targetPlayer
        });
        break;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="power-modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="power-modal"
          style={{ borderColor: powerInfo.color }}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
        >
          {/* Header */}
          <div className="power-modal-header" style={{ background: powerInfo.color }}>
            <div className="power-icon">{powerInfo.icon}</div>
            <div className="power-title">{powerInfo.title}</div>
            <div className="power-player">{playerName} utilise ce pouvoir</div>
          </div>

          {/* Body */}
          <div className="power-modal-body">
            {powerType === 'PEEK' && (
              <PeekInterface
                players={players}
                mySocketId={mySocketId}
                selectedPlayer={selectedPlayer}
                setSelectedPlayer={setSelectedPlayer}
                selectedCardIndex={selectedCardIndex}
                setSelectedCardIndex={setSelectedCardIndex}
              />
            )}

            {powerType === 'EXCHANGE' && (
              <ExchangeInterface
                players={players}
                mySocketId={mySocketId}
                exchange1Player={exchange1Player}
                setExchange1Player={setExchange1Player}
                exchange1Card={exchange1Card}
                setExchange1Card={setExchange1Card}
                exchange2Player={exchange2Player}
                setExchange2Player={setExchange2Player}
                exchange2Card={exchange2Card}
                setExchange2Card={setExchange2Card}
              />
            )}

            {powerType === 'ADD_CARD' && (
              <AddCardInterface
                players={players}
                mySocketId={mySocketId}
                targetPlayer={targetPlayer}
                setTargetPlayer={setTargetPlayer}
              />
            )}
          </div>

          {/* Footer */}
          <div className="power-modal-footer">
            <button
              className="power-btn-submit"
              onClick={handleSubmit}
              disabled={!canSubmit()}
              style={{ 
                background: canSubmit() ? powerInfo.color : '#95a5a6',
                cursor: canSubmit() ? 'pointer' : 'not-allowed'
              }}
            >
              Valider
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Interface PEEK
const PeekInterface = ({ 
  players, mySocketId, selectedPlayer, setSelectedPlayer, 
  selectedCardIndex, setSelectedCardIndex 
}) => {
  const selectedPlayerData = players.find(p => p.socketId === selectedPlayer);

  return (
    <div className="peek-interface">
      <div className="power-section">
        <div className="power-section-title">Choisissez un joueur :</div>
        <div className="players-grid">
          {players.map(player => (
            <button
              key={player.socketId}
              className={`player-btn ${selectedPlayer === player.socketId ? 'selected' : ''}`}
              onClick={() => {
                setSelectedPlayer(player.socketId);
                setSelectedCardIndex(null); // Reset carte
              }}
            >
              {player.socketId === mySocketId ? 'MOI' : player.name}
            </button>
          ))}
        </div>
      </div>

      {selectedPlayer && selectedPlayerData && (
        <div className="power-section">
          <div className="power-section-title">Choisissez une carte :</div>
          <CardGrid
            cards={selectedPlayerData.cards || []}
            onCardClick={(card, index) => setSelectedCardIndex(index)}
            selectedIndices={selectedCardIndex !== null ? [selectedCardIndex] : []}
            size="small"
            isVisible={false}
            isHidden={true}
          />
        </div>
      )}
    </div>
  );
};

// Interface EXCHANGE (à continuer dans le prochain fichier car trop long)
const ExchangeInterface = ({ 
  players, mySocketId,
  exchange1Player, setExchange1Player, exchange1Card, setExchange1Card,
  exchange2Player, setExchange2Player, exchange2Card, setExchange2Card
}) => {
  const player1Data = players.find(p => p.socketId === exchange1Player);
  const player2Data = players.find(p => p.socketId === exchange2Player);

  return (
    <div className="exchange-interface">
      {/* Carte 1 */}
      <div className="power-section">
        <div className="power-section-title">Carte 1 :</div>
        <select
          className="power-select"
          value={exchange1Player || ''}
          onChange={(e) => {
            setExchange1Player(e.target.value);
            setExchange1Card(null);
          }}
        >
          <option value="">Choisir un joueur...</option>
          {players.map(p => (
            <option key={p.socketId} value={p.socketId}>
              {p.socketId === mySocketId ? 'MOI' : p.name}
            </option>
          ))}
        </select>

        {player1Data && (
          <CardGrid
            cards={player1Data.cards || []}
            onCardClick={(card, index) => setExchange1Card(index)}
            selectedIndices={exchange1Card !== null ? [exchange1Card] : []}
            size="small"
            isVisible={false}
            isHidden={true}
          />
        )}
      </div>

      {/* Carte 2 */}
      <div className="power-section">
        <div className="power-section-title">Carte 2 :</div>
        <select
          className="power-select"
          value={exchange2Player || ''}
          onChange={(e) => {
            setExchange2Player(e.target.value);
            setExchange2Card(null);
          }}
        >
          <option value="">Choisir un joueur...</option>
          {players
            .filter(p => p.socketId !== exchange1Player) // Ne pas proposer le joueur déjà sélectionné
            .map(p => (
              <option key={p.socketId} value={p.socketId}>
                {p.socketId === mySocketId ? 'MOI' : p.name}
              </option>
            ))}
        </select>

        {player2Data && (
          <CardGrid
            cards={player2Data.cards || []}
            onCardClick={(card, index) => setExchange2Card(index)}
            selectedIndices={exchange2Card !== null ? [exchange2Card] : []}
            size="small"
            isVisible={false}
            isHidden={true}
          />
        )}
      </div>
    </div>
  );
};

// Interface ADD_CARD
const AddCardInterface = ({ players, mySocketId, targetPlayer, setTargetPlayer }) => {
  // Filtrer pour ne pas inclure le joueur actuel
  const opponents = players.filter(p => p.socketId !== mySocketId);

  return (
    <div className="addcard-interface">
      <div className="power-section">
        <div className="power-section-title">Choisissez un adversaire :</div>
        <div className="players-grid">
          {opponents.map(player => (
            <button
              key={player.socketId}
              className={`player-btn ${targetPlayer === player.socketId ? 'selected' : ''}`}
              onClick={() => setTargetPlayer(player.socketId)}
            >
              {player.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PowerModal;
