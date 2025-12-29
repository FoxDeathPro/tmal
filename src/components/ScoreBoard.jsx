import React from 'react';
import { motion } from 'framer-motion';
import '../styles/ScoreBoard.css';

const ScoreBoard = ({ players, onClose }) => {
  
  // Trier les joueurs par score
  const sortedPlayers = [...players].sort((a, b) => 
    (a.totalScore || 0) - (b.totalScore || 0)
  );

  return (
    <motion.div 
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className="scoreboard-modal"
        initial={{ scale: 0.8, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.8, y: 50 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 className="modal-title">
            <span className="modal-icon">📊</span>
            Tableau des scores
          </h3>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body scoreboard-body">
          <div className="scoreboard-table">
            <div className="scoreboard-header-row">
              <div className="col-rank">Rang</div>
              <div className="col-player">Joueur</div>
              <div className="col-cards">Cartes</div>
              <div className="col-score">Score total</div>
            </div>

            <div className="scoreboard-rows">
              {sortedPlayers.map((player, index) => (
                <motion.div 
                  key={player.id}
                  className="scoreboard-row"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="col-rank">
                    <span className={`rank-badge rank-${index + 1}`}>
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                    </span>
                  </div>

                  <div className="col-player">
                    <div className="player-avatar-small">
                      {index === 0 ? '👑' : '👤'}
                    </div>
                    <span className="player-name-score">{player.name}</span>
                  </div>

                  <div className="col-cards">
                    <span className="card-count-badge">
                      🃏 {player.cards?.length || 0}
                    </span>
                  </div>

                  <div className="col-score">
                    <span className={`score-badge ${player.totalScore >= 100 ? 'score-danger' : player.totalScore >= 50 ? 'score-warning' : 'score-success'}`}>
                      {player.totalScore || 0} pts
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="scoreboard-footer">
            <div className="score-info">
              <span className="info-icon">ℹ️</span>
              <span>La partie se termine à 100 points</span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            Fermer
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ScoreBoard;