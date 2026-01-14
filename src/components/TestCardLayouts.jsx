import React, { useState } from 'react';
import Card from './Card';
import CardGrid from './CardGrid';
import PowerModal from './PowerModal';
import '../styles/TestCardLayouts.css';

// Générer des cartes aléatoires
const generateRandomCards = (count) => {
  const suits = ['♥', '♦', '♠', '♣'];
  const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const cards = [];
  
  for (let i = 0; i < count; i++) {
    const suit = suits[Math.floor(Math.random() * suits.length)];
    const value = values[Math.floor(Math.random() * values.length)];
    
    // Calculer points
    let points;
    if (value === 'K') {
      points = (suit === '♥' || suit === '♦') ? 0 : 15;
    } else if (value === 'J' || value === 'Q') {
      points = 10;
    } else if (value === 'A') {
      points = 1;
    } else {
      points = parseInt(value);
    }
    
    cards.push({
      value,
      suit,
      id: `${value}_${suit}_${i}`,
      points
    });
  }
  
  return cards;
};

const TestCardLayouts = () => {
  // Générer les cartes UNE SEULE FOIS pour toute la page
  const [testCards] = useState(() => {
    const player1Cards = generateRandomCards(4);
    const player2Cards = generateRandomCards(6);
    
    return {
      player1: player1Cards,
      player2: player2Cards,
      one: [player1Cards[0]], // 1ère carte du joueur 1
      two: [player1Cards[0], player1Cards[1]], // 2 premières
      three: [player1Cards[0], player1Cards[1], player1Cards[2]], // 3 premières
      four: player1Cards, // Toutes les 4
      five: [player1Cards[0], player1Cards[1], player1Cards[2], player1Cards[3], player2Cards[0]], // 4 de J1 + 1 de J2
      six: player2Cards // Toutes les 6 de J2
    };
  });
  
  // Joueurs fictifs avec cartes fixes
  const [player1] = useState({
    socketId: 'player1',
    name: 'Joueur 1',
    cards: testCards.player1
  });
  
  const [player2] = useState({
    socketId: 'player2',
    name: 'Joueur 2',
    cards: testCards.player2
  });
  
  const [showPowerModal, setShowPowerModal] = useState(null);
  const [selectedCard, setSelectedCard] = useState(null);

  return (
    <div className="test-container">
      <h1>🧪 Page de Test - Layouts de Cartes</h1>
      
      <div className="test-legend">
        <h3>🎴 Jeu de cartes utilisé sur TOUTE la page :</h3>
        <div className="legend-cards">
          <div><strong>Joueur 1 (4 cartes) :</strong> {testCards.player1.map((c, i) => `[${i}]: ${c.value}${c.suit} (${c.points}pts)`).join(', ')}</div>
          <div><strong>Joueur 2 (6 cartes) :</strong> {testCards.player2.map((c, i) => `[${i}]: ${c.value}${c.suit} (${c.points}pts)`).join(', ')}</div>
        </div>
      </div>
      
      {/* Section 1 : CardGrid avec différents nombres */}
      <section className="test-section">
        <h2>1. CardGrid - Tous les layouts (1 à 6 cartes)</h2>
        <p className="section-desc">Même jeu de cartes utilisé partout pour comparaison</p>
        
        <div className="test-grid">
          {[
            { count: 1, cards: testCards.one, desc: '1ère carte de J1' },
            { count: 2, cards: testCards.two, desc: '2 premières de J1' },
            { count: 3, cards: testCards.three, desc: '3 premières de J1' },
            { count: 4, cards: testCards.four, desc: 'Toutes J1 (carré)' },
            { count: 5, cards: testCards.five, desc: '4 de J1 + 1 de J2 (croix)' },
            { count: 6, cards: testCards.six, desc: 'Toutes J2 (rectangle)' }
          ].map(({ count, cards, desc }) => (
            <div key={count} className="test-item">
              <h3>{count} carte{count > 1 ? 's' : ''}</h3>
              <p className="test-desc">{desc}</p>
              <div className="card-display-wrapper">
                <CardGrid
                  cards={cards}
                  visibleIndices={cards.map((_, i) => i)} // Toutes visibles
                  size="small"
                  isClickable={false}
                />
              </div>
              <div className="indices-display">
                {cards.map((c, i) => `[${i}]: ${c.value}${c.suit}`).join(', ')}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2 : Joueur 1 (4 cartes) */}
      <section className="test-section">
        <h2>2. Joueur 1 - 4 cartes (Carré 2x2)</h2>
        
        <div className="player-test">
          <h3>{player1.name}</h3>
          
          <div className="test-subsection">
            <h4>a) CardGrid - Cartes VISIBLES</h4>
            <CardGrid
              cards={player1.cards}
              visibleIndices={[0, 1, 2, 3]}
              size="normal"
              isClickable={false}
            />
          </div>
          
          <div className="test-subsection">
            <h4>b) CardGrid - Cartes CACHÉES (avec numéros)</h4>
            <CardGrid
              cards={player1.cards}
              visibleIndices={[]} // Aucune visible = dos
              size="normal"
              isClickable={false}
              showCardNumbers={true}
            />
          </div>
          
          <div className="test-subsection">
            <h4>c) Cartes individuelles (pour comparaison)</h4>
            <div className="cards-row">
              {player1.cards.map((card, index) => (
                <div key={index} className="card-with-label">
                  <div className="card-label">[{index}]</div>
                  <Card
                    card={card}
                    isVisible={true}
                    size="small"
                    cardIndex={index}
                  />
                  <div className="card-info">{card.value}{card.suit}</div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="indices-display">
            📋 Ordre : {player1.cards.map((c, i) => `[${i}]: ${c.value}${c.suit} (${c.points}pts)`).join(', ')}
          </div>
        </div>
      </section>

      {/* Section 3 : Joueur 2 (6 cartes) */}
      <section className="test-section">
        <h2>3. Joueur 2 - 6 cartes (Rectangle 3x2)</h2>
        
        <div className="player-test">
          <h3>{player2.name}</h3>
          
          <div className="test-subsection">
            <h4>a) CardGrid - Cartes VISIBLES</h4>
            <CardGrid
              cards={player2.cards}
              visibleIndices={[0, 1, 2, 3, 4, 5]}
              size="normal"
              isClickable={false}
            />
          </div>
          
          <div className="test-subsection">
            <h4>b) CardGrid - Cartes CACHÉES (avec numéros)</h4>
            <CardGrid
              cards={player2.cards}
              visibleIndices={[]} // Aucune visible = dos
              size="normal"
              isClickable={false}
              showCardNumbers={true}
            />
          </div>
          
          <div className="test-subsection">
            <h4>c) Cartes individuelles (pour comparaison)</h4>
            <div className="cards-row">
              {player2.cards.map((card, index) => (
                <div key={index} className="card-with-label">
                  <div className="card-label">[{index}]</div>
                  <Card
                    card={card}
                    isVisible={true}
                    size="small"
                    cardIndex={index}
                  />
                  <div className="card-info">{card.value}{card.suit}</div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="indices-display">
            📋 Ordre : {player2.cards.map((c, i) => `[${i}]: ${c.value}${c.suit} (${c.points}pts)`).join(', ')}
          </div>
        </div>
      </section>

      {/* Section 4 : PowerModal PEEK */}
      <section className="test-section">
        <h2>4. PowerModal - PEEK (Regarder une carte)</h2>
        
        <button 
          className="test-button"
          onClick={() => setShowPowerModal('PEEK')}
        >
          Ouvrir Modal PEEK
        </button>
        
        <div className="modal-preview">
          <h4>Test :</h4>
          <p>Vérifie que les cartes affichées dans le modal sont dans le MÊME ordre que ci-dessus</p>
        </div>
      </section>

      {/* Section 5 : PowerModal EXCHANGE */}
      <section className="test-section">
        <h2>5. PowerModal - EXCHANGE (Échanger deux cartes)</h2>
        
        <button 
          className="test-button"
          onClick={() => setShowPowerModal('EXCHANGE')}
        >
          Ouvrir Modal EXCHANGE
        </button>
        
        <div className="modal-preview">
          <h4>Test :</h4>
          <p>Sélectionne [0] de J1 et [3] de J2, vérifie que ce sont les bonnes cartes</p>
        </div>
      </section>

      {/* Section 6 : PowerModal ADD_CARD */}
      <section className="test-section">
        <h2>6. PowerModal - ADD_CARD (Ajouter une carte)</h2>
        
        <button 
          className="test-button"
          onClick={() => setShowPowerModal('ADD_CARD')}
        >
          Ouvrir Modal ADD_CARD
        </button>
      </section>

      {/* Section 7 : Test d'ordre */}
      <section className="test-section">
        <h2>7. Test d'ordre - Click et vérification</h2>
        
        <div className="order-test">
          <h4>Click sur une carte pour voir son index :</h4>
          <CardGrid
            cards={player1.cards}
            visibleIndices={[0, 1, 2, 3]}
            size="normal"
            isClickable={true}
            onCardClick={(card, index) => {
              setSelectedCard({ card, index });
            }}
          />
          
          {selectedCard && (
            <div className="selection-info">
              ✅ Carte sélectionnée : <strong>[{selectedCard.index}] {selectedCard.card.value}{selectedCard.card.suit}</strong>
              <br />
              Points : {selectedCard.card.points}
              <br />
              <br />
              📋 Compare avec l'ordre ci-dessus pour vérifier !
            </div>
          )}
        </div>
      </section>

      {/* PowerModal (si ouvert) */}
      {showPowerModal && (
        <PowerModal
          powerType={showPowerModal}
          playerName="Testeur"
          card={{ value: 'Q', suit: '♥', points: 10 }}
          players={[player1, player2]}
          mySocketId="player1"
          onUsePower={(data) => {
            console.log('Pouvoir utilisé:', data);
            alert(`Pouvoir ${showPowerModal} utilisé !\n\nDonnées: ${JSON.stringify(data, null, 2)}`);
            setShowPowerModal(null);
          }}
          onClose={() => setShowPowerModal(null)}
        />
      )}
    </div>
  );
};

export default TestCardLayouts;
