import React, { useRef, useEffect, useState, useCallback } from 'react';
import '../styles/TamalouCanvas.css';

// ==================== PLAYER COLORS ====================
const PLAYER_COLORS = [
  { main: '#3b82f6', light: 'rgba(59, 130, 246, 0.4)', glow: 'rgba(59, 130, 246, 0.6)' },
  { main: '#10b981', light: 'rgba(16, 185, 129, 0.4)', glow: 'rgba(16, 185, 129, 0.6)' },
  { main: '#f59e0b', light: 'rgba(245, 158, 11, 0.4)', glow: 'rgba(245, 158, 11, 0.6)' },
  { main: '#ef4444', light: 'rgba(239, 68, 68, 0.4)', glow: 'rgba(239, 68, 68, 0.6)' },
  { main: '#8b5cf6', light: 'rgba(139, 92, 246, 0.4)', glow: 'rgba(139, 92, 246, 0.6)' },
  { main: '#ec4899', light: 'rgba(236, 72, 153, 0.4)', glow: 'rgba(236, 72, 153, 0.6)' },
];

const getColorForName = (name) => {
  if (!name) return PLAYER_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return PLAYER_COLORS[Math.abs(hash) % PLAYER_COLORS.length];
};

// ==================== CARD HELPERS ====================
const cardImagesCache = {};
const CARD_BASE_PATH = '/cards/default';
const getSuitFolder = (suit) => ({ '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs', '♠': 'spades' }[suit] || 'hearts');
const getCardImagePath = (card) => card?.value && card?.suit ? `${CARD_BASE_PATH}/${getSuitFolder(card.suit)}/${card.value}.svg` : null;
const getCardBackPath = () => `${CARD_BASE_PATH}/backs/card_bg.svg`;
const loadImage = (src) => new Promise((resolve, reject) => {
  if (cardImagesCache[src]) return resolve(cardImagesCache[src]);
  const img = new Image();
  img.onload = () => { cardImagesCache[src] = img; resolve(img); };
  img.onerror = reject;
  img.src = src;
});

// ==================== ANIMATION ====================
class CardAnimation {
  constructor(c) {
    Object.assign(this, { card: c.card, startX: c.startX, startY: c.startY, endX: c.endX, endY: c.endY,
      duration: c.duration || 500, onComplete: c.onComplete, elapsed: 0, currentX: c.startX, currentY: c.startY,
      startWidth: c.startWidth || 65, startHeight: c.startHeight || 91,
      endWidth: c.endWidth || c.startWidth || 65, endHeight: c.endHeight || c.startHeight || 91,
      arcHeight: c.arcHeight || 60, showFace: c.showFace ?? false, rotation: 0, isComplete: false });
    this.currentWidth = this.startWidth; this.currentHeight = this.startHeight;
  }
  update(dt) {
    if (this.isComplete) return true;
    this.elapsed += dt;
    const p = Math.min(this.elapsed / this.duration, 1), e = 1 - Math.pow(1 - p, 3);
    this.currentX = this.startX + (this.endX - this.startX) * e;
    this.currentY = this.startY + (this.endY - this.startY) * e - Math.sin(p * Math.PI) * this.arcHeight;
    this.currentWidth = this.startWidth + (this.endWidth - this.startWidth) * e;
    this.currentHeight = this.startHeight + (this.endHeight - this.startHeight) * e;
    this.rotation = Math.sin(p * Math.PI) * 0.1;
    if (p >= 1) { this.isComplete = true; this.onComplete?.(); return true; }
    return false;
  }
}

// ==================== COMPONENT ====================
const TamalouCanvas = ({ gameState: initialGameState, currentUsername, gameService, onBackToLobby }) => {
  const canvasRef = useRef(null), containerRef = useRef(null);
  const animFrameRef = useRef(null), lastTimeRef = useRef(performance.now());
  const animsRef = useRef([]), imgsRef = useRef({ back: null, cards: {} });
  const logsEndRef = useRef(null), loadedRef = useRef(false), gsRef = useRef(initialGameState);

  const [gameState, setGameState] = useState(initialGameState);
  const [hovered, setHovered] = useState(null);
  const [drawnCard, setDrawnCard] = useState(null);
  const [isFromDiscard, setIsFromDiscard] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [logs, setLogs] = useState([]);
  
  // Phase initiale - basée sur gameState du backend
  const [initPhase, setInitPhase] = useState(() => {
    return initialGameState?.initialPeekPhase === true || initialGameState?.status === 'initial_peek';
  });
  const [initSelected, setInitSelected] = useState([]);
  const [initTimer, setInitTimer] = useState(15);
  const [initConfirmed, setInitConfirmed] = useState(false);
  const [revealPhase, setRevealPhase] = useState(false);
  const [revealTimer, setRevealTimer] = useState(6);
  const [revealedIndices, setRevealedIndices] = useState([]);
  
  const [burnPhase, setBurnPhase] = useState(null);
  const [burnTimer, setBurnTimer] = useState(0);
  const [burnSelected, setBurnSelected] = useState([]);
  const [activePower, setActivePower] = useState(null);
  const [powerSel, setPowerSel] = useState([]);
  const [peekCard, setPeekCard] = useState(null);
  const [peekTimer, setPeekTimer] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);
  const [gameResults, setGameResults] = useState(null);
  const [dims, setDims] = useState({ width: 0, height: 0, scale: 1 });
  const cardPosRef = useRef({ deck: {}, discard: {}, players: {} });

  useEffect(() => { gsRef.current = gameState; }, [gameState]);

  const addLog = useCallback((msg, type = 'info', pName = null) => {
    const ts = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const color = pName ? getColorForName(pName).main : null;
    setLogs(prev => [...prev.slice(-50), { message: msg, type, timestamp: ts, id: Date.now(), color }]);
  }, []);

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [logs]);

  // Load images once
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    addLog('🎮 Partie lancée !', 'system');
    (async () => {
      try {
        imgsRef.current.back = await loadImage(getCardBackPath());
        for (const s of ['♥', '♦', '♣', '♠']) {
          for (const v of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) {
            try { imgsRef.current.cards[`${v}${s}`] = await loadImage(getCardImagePath({ value: v, suit: s })); } catch {}
          }
        }
      } catch (e) { console.error(e); }
    })();
  }, [addLog]);

  const getPlayerName = useCallback((sid) => gsRef.current?.players?.find(p => p.socketId === sid)?.name || null, []);
  const getPowerName = (t) => ({ PEEK: 'Regarder', EXCHANGE: 'Échanger', ADD_CARD: 'Ajouter' }[t] || t);
  const getCardPower = (c) => {
    if (!c) return null;
    const red = c.suit === '♥' || c.suit === '♦';
    if (c.value === 'J' && red) return { type: 'EXCHANGE', name: 'Échanger', icon: '🔄' };
    if (c.value === 'J' && !red) return { type: 'ADD_CARD', name: 'Ajouter', icon: '➕' };
    if (c.value === 'Q') return { type: 'PEEK', name: 'Regarder', icon: '👁️' };
    return null;
  };

  const triggerSwapAnim = useCallback((data) => {
    const cPos = cardPosRef.current.players[data.playerSocketId]?.cards?.[data.cardIndex];
    const dPos = cardPosRef.current.discard;
    if (!cPos) return;
    animsRef.current.push(new CardAnimation({
      card: data.discardedCard, startX: cPos.x, startY: cPos.y, endX: dPos.x, endY: dPos.y,
      duration: 450, startWidth: cPos.w, startHeight: cPos.h, endWidth: dPos.w, endHeight: dPos.h,
      arcHeight: 40 * dims.scale, showFace: true
    }));
  }, [dims.scale]);

  // Socket listeners - incluant les événements directs du socket
  useEffect(() => {
    const h = {
      game_state_update: (s) => { 
        setGameState(s); 
        gsRef.current = s;
        // Mettre à jour initPhase selon le backend
        if (s?.status === 'playing' && !s?.initialPeekPhase) {
          setInitPhase(false);
          setRevealPhase(false);
        }
      },
      game_card_drawn: (d) => { 
        setDrawnCard(d.card); 
        setIsFromDiscard(d.fromDiscard || false); 
        setSelectedIdx(null); 
        setShowModal(true); 
      },
      player_action: (d) => {
        const name = d.playerName || getPlayerName(d.playerSocketId) || 'Joueur';
        if (d.action === 'swap') { 
          triggerSwapAnim(d); 
          if (d.discardedCard) addLog(`🔄 ${name} échange → ${d.discardedCard.value}${d.discardedCard.suit}`, 'action', name); 
        }
        else if (d.action === 'draw') addLog(`📥 ${name} pioche`, 'action', name);
        else if (d.action === 'discard' && d.card) addLog(`📤 ${name} défausse ${d.card.value}${d.card.suit}`, 'action', name);
        else if (d.action === 'take_discard') addLog(`📥 ${name} prend la défausse`, 'action', name);
      },
      burn_phase_start: (d) => { setBurnPhase(d.card); setBurnTimer(d.duration / 1000); setBurnSelected([]); addLog(`🔥 BURN ! ${d.card.value}${d.card.suit}`, 'burn'); },
      burn_phase_end: () => { burnSelected.forEach(i => gameService.burnCard(i)); setBurnPhase(null); setBurnTimer(0); setBurnSelected([]); },
      power_activated: (d) => {
        const name = d.playerName || getPlayerName(d.playerSocketId);
        if (d.playerSocketId === gameService.socket?.id) { setActivePower({ type: d.powerType, playerName: name, card: d.card }); setPowerSel([]); addLog(`✨ ${getPowerName(d.powerType)} activé`, 'power', name); }
        else addLog(`✨ ${name} utilise ${getPowerName(d.powerType)}`, 'power', name);
      },
      power_peek_result: (d) => { setPeekCard(d.card); setPeekTimer(5); setActivePower(null); addLog(`👁️ Carte : ${d.card.value}${d.card.suit}`, 'power', currentUsername); },
      power_exchange_result: () => { setActivePower(null); addLog('🔄 Échangées !', 'power', currentUsername); },
      power_add_card_result: (d) => { setActivePower(null); addLog(`➕ ${d.targetPlayerName} +1 carte`, 'power', d.targetPlayerName); },
      tamalou_announced: (d) => addLog(`🎯 ${d.playerName} TAMALOU !`, 'tamalou', d.playerName),
      game_ended: (d) => { setGameEnded(true); setGameResults(d); addLog('🏆 Fin !', 'system'); },
      initial_cards_chosen: (d) => {
        addLog('✓ Cartes mémorisées', 'success', currentUsername);
        // Les cartes choisies seront révélées quand le backend envoie revealPhaseStart
      },
      initial_peek_ended: () => { 
        console.log('[TamalouCanvas] initial_peek_ended received');
        setInitPhase(false); 
        setRevealPhase(false);
        setRevealedIndices([]);
        addLog('▶️ Le jeu commence !', 'system'); 
      },
      error: (d) => addLog(`⚠️ ${d.message || 'Erreur'}`, 'warning'),
    };
    
    Object.entries(h).forEach(([e, fn]) => gameService.on(e, fn));
    
    // Écouter directement game:revealPhaseStart sur le socket
    const socket = gameService.socket;
    const handleRevealPhase = (data) => {
      console.log('[TamalouCanvas] game:revealPhaseStart received', data);
      setInitConfirmed(true);
      setRevealPhase(true);
      setRevealTimer(6);
      // Utiliser les cartes choisies par le joueur OU les cartes auto-choisies du backend
      const myPlayer = gsRef.current?.players?.find(p => p.name === currentUsername);
      const indices = initSelected.length === 2 ? initSelected : (myPlayer?.revealedCards || [0, 1]);
      console.log('[TamalouCanvas] Revealing cards at indices:', indices);
      setRevealedIndices(indices);
      addLog('👁️ Mémorisez vos cartes !', 'system');
    };
    
    if (socket) {
      socket.on('game:revealPhaseStart', handleRevealPhase);
    }
    
    return () => {
      Object.entries(h).forEach(([e, fn]) => gameService.off(e, fn));
      if (socket) {
        socket.off('game:revealPhaseStart', handleRevealPhase);
      }
    };
  }, [gameService, addLog, currentUsername, getPlayerName, triggerSwapAnim, burnSelected, initSelected]);

  // Timer phase initiale (côté client pour l'UI seulement)
  useEffect(() => { 
    if (initPhase && !revealPhase && !initConfirmed && initTimer > 0) { 
      const t = setTimeout(() => setInitTimer(initTimer - 1), 1000); 
      return () => clearTimeout(t); 
    }
  }, [initPhase, revealPhase, initTimer, initConfirmed]);
  
  // Timer révélation
  useEffect(() => { 
    if (revealPhase && revealTimer > 0) { 
      const t = setTimeout(() => setRevealTimer(revealTimer - 1), 1000); 
      return () => clearTimeout(t); 
    }
  }, [revealPhase, revealTimer]);
  
  useEffect(() => { if (peekTimer > 0) { const t = setTimeout(() => { setPeekTimer(peekTimer - 1); if (peekTimer === 1) setPeekCard(null); }, 1000); return () => clearTimeout(t); } }, [peekTimer]);
  useEffect(() => { if (burnPhase && burnTimer > 0) { const t = setTimeout(() => setBurnTimer(burnTimer - 1), 1000); return () => clearTimeout(t); } }, [burnPhase, burnTimer]);

  // Dimensions - responsive
  const updateDims = useCallback(() => {
    if (!containerRef.current) return;
    const { clientWidth: w, clientHeight: h } = containerRef.current;
    const s = Math.min(w / 900, h / 600, 1.5);
    setDims({ width: w, height: h, scale: s });
    if (canvasRef.current) { canvasRef.current.width = w; canvasRef.current.height = h; }
  }, []);
  useEffect(() => { updateDims(); window.addEventListener('resize', updateDims); return () => window.removeEventListener('resize', updateDims); }, [updateDims]);

  // Players
  const getArrangedPlayers = useCallback(() => {
    if (!gameState?.players) return [];
    const mi = gameState.players.findIndex(p => p.name === currentUsername);
    return mi === -1 ? gameState.players : [...gameState.players.slice(mi), ...gameState.players.slice(0, mi)];
  }, [gameState?.players, currentUsername]);

  const getPlayerPositions = useCallback(() => {
    const { width: w, height: h, scale: s } = dims;
    const cx = w / 2, cy = h / 2;
    const mx = 80 * s, myT = 70 * s, myB = 75 * s;
    const players = getArrangedPlayers(), n = players.length;
    const posMap = {
      6: [{ x: cx, y: h - myB }, { x: mx, y: h * 0.65 }, { x: mx, y: h * 0.35 }, { x: cx, y: myT }, { x: w - mx, y: h * 0.35 }, { x: w - mx, y: h * 0.65 }],
      5: [{ x: cx, y: h - myB }, { x: mx, y: h * 0.60 }, { x: mx, y: h * 0.30 }, { x: w - mx, y: h * 0.30 }, { x: w - mx, y: h * 0.60 }],
      4: [{ x: cx, y: h - myB }, { x: mx, y: cy }, { x: cx, y: myT }, { x: w - mx, y: cy }],
      3: [{ x: cx, y: h - myB }, { x: mx, y: cy }, { x: w - mx, y: cy }],
      2: [{ x: cx, y: h - myB }, { x: cx, y: myT }]
    };
    return players.map((p, i) => ({ ...p, position: (posMap[n] || posMap[2])[i], isMe: i === 0, color: getColorForName(p.name) }));
  }, [dims, getArrangedPlayers]);

  // Render Canvas
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width: w, height: h, scale: s } = dims;
    if (!w || !h) return;
    const now = performance.now(), dt = now - lastTimeRef.current;
    lastTimeRef.current = now;
    const cx = w / 2, cy = h / 2;
    
    // Tailles des cartes - joueurs plus grands
    const CW = Math.floor(42 * s), CH = Math.floor(CW * 1.4);
    const DCW = Math.floor(60 * s), DCH = Math.floor(DCW * 1.4);
    
    ctx.clearRect(0, 0, w, h);
    
    // Table - rectangle simple qui remplit l'espace avec padding
    const padding = 15;
    const tableX = padding;
    const tableY = padding;
    const tableW = w - padding * 2;
    const tableH = h - padding * 2;
    const radius = 20 * s;
    
    // Fond vert
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#0d5c2e';
    roundRect(ctx, tableX, tableY, tableW, tableH, radius);
    ctx.fill();
    ctx.restore();
    
    // Bordure bois
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = Math.max(6, 6 * s);
    roundRect(ctx, tableX, tableY, tableW, tableH, radius);
    ctx.stroke();
    
    // Ligne intérieure décorative
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.5;
    const innerPad = 12 * s;
    roundRect(ctx, tableX + innerPad, tableY + innerPad, tableW - innerPad * 2, tableH - innerPad * 2, radius - 5);
    ctx.stroke();
    
    // Texte TAMALOU
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.font = `bold ${Math.min(50 * s, 70)}px Poppins, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAMALOU', cx, cy);
    ctx.restore();

    // Deck & Discard au centre
    const gap = 14 * s;
    const deckX = cx - DCW - gap / 2;
    const deckY = cy - DCH / 2;
    const discX = cx + gap / 2;
    const discY = cy - DCH / 2;
    
    cardPosRef.current.deck = { x: deckX, y: deckY, w: DCW, h: DCH };
    cardPosRef.current.discard = { x: discX, y: discY, w: DCW, h: DCH };

    // Draw deck
    const deckCnt = gameState?.deckCount || 0;
    const canInteract = !initPhase && !activePower;
    for (let i = 0; i < Math.min(4, Math.ceil(deckCnt / 12)); i++) {
      drawCardBack(ctx, deckX + i * 1.5, deckY - i * 1.5, DCW, DCH, hovered === 'deck' && canInteract, s);
    }
    // Badge compteur
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.beginPath();
    ctx.arc(deckX + DCW - 5, deckY + 10, 10 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${8 * s}px Poppins,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(deckCnt, deckX + DCW - 5, deckY + 10);
    ctx.restore();

    // Draw discard
    if (gameState?.lastDiscarded) {
      drawCardFace(ctx, gameState.lastDiscarded, discX, discY, DCW, DCH, hovered === 'discard' && canInteract, s);
    }

    // Players
    const playersPos = getPlayerPositions();
    cardPosRef.current.players = {};
    
    playersPos.forEach(p => {
      const { position: pos, isMe, cards, name, socketId, color } = p;
      const isTurn = gameState?.currentPlayerId === socketId;
      const sp = 5 * s, cpr = 2, cc = cards?.length || 4, rows = Math.ceil(cc / cpr);
      const tw = Math.min(cc, cpr) * (CW + sp) - sp, th = rows * (CH + sp) - sp;
      const sx = pos.x - tw / 2, sy = pos.y - th / 2;

      // Name badge
      ctx.save();
      ctx.font = `600 ${10 * s}px Poppins,sans-serif`;
      const nw = ctx.measureText(name).width + 14 * s;
      const ny = isMe ? sy - 12 * s : (pos.y < cy ? sy + th + 16 * s : sy - 12 * s);
      ctx.fillStyle = isTurn && !initPhase ? color.main : 'rgba(0,0,0,0.5)';
      roundRect(ctx, pos.x - nw / 2, ny - 8 * s, nw, 16 * s, 8 * s);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, pos.x, ny);
      if (isTurn && !initPhase) {
        ctx.beginPath();
        ctx.arc(pos.x - nw / 2 + 6 * s, ny, 3 * s, 0, Math.PI * 2);
        ctx.fillStyle = '#4ade80';
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 5;
        ctx.fill();
      }
      ctx.restore();

      // Cards
      cardPosRef.current.players[socketId] = { cards: [] };
      (cards || []).forEach((card, idx) => {
        const row = Math.floor(idx / cpr), col = idx % cpr;
        const x = sx + col * (CW + sp), y = sy + row * (CH + sp);
        cardPosRef.current.players[socketId].cards[idx] = { x, y, w: CW, h: CH };
        
        const isHov = hovered?.type === 'playerCard' && hovered.socketId === socketId && hovered.cardIndex === idx;
        const isPowSel = powerSel.some(z => z.socketId === socketId && z.cardIndex === idx);
        const isInitSel = initPhase && !revealPhase && isMe && initSelected.includes(idx);
        const isBurnSel = burnPhase && isMe && burnSelected.includes(idx);
        
        // Révélation : pendant revealPhase, montrer les cartes aux indices révélés
        const shouldReveal = revealPhase && isMe && revealedIndices.includes(idx);

        if (shouldReveal && card) {
          drawCardFace(ctx, card, x, y, CW, CH, true, s);
        } else if (card?.value && isMe && card.isRevealed) {
          drawCardFace(ctx, card, x, y, CW, CH, isHov || isPowSel, s);
        } else {
          drawCardBack(ctx, x, y, CW, CH, isHov || isPowSel || isInitSel || isBurnSel, s);
        }

        // Selection indicators
        if (isPowSel || isInitSel || isBurnSel) {
          ctx.save();
          ctx.strokeStyle = isPowSel ? '#4caf50' : isInitSel ? '#f59e0b' : '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.shadowColor = ctx.strokeStyle;
          ctx.shadowBlur = 10;
          roundRect(ctx, x - 3, y - 3, CW + 6, CH + 6, 5 * s);
          ctx.stroke();
          if (isPowSel || isInitSel) {
            const si = isPowSel ? powerSel.findIndex(z => z.socketId === socketId && z.cardIndex === idx) + 1 : initSelected.indexOf(idx) + 1;
            ctx.fillStyle = ctx.strokeStyle;
            ctx.beginPath();
            ctx.arc(x + CW - 5, y + 5, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 9px Poppins,sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(si, x + CW - 5, y + 5);
          }
          ctx.restore();
        }
      });
    });

    // Animations
    animsRef.current = animsRef.current.filter(a => {
      const done = a.update(dt);
      if (!done) {
        ctx.save();
        ctx.translate(a.currentX + a.currentWidth / 2, a.currentY + a.currentHeight / 2);
        ctx.rotate(a.rotation);
        ctx.translate(-a.currentWidth / 2, -a.currentHeight / 2);
        ctx.shadowColor = 'rgba(138,43,226,0.4)';
        ctx.shadowBlur = 8;
        if (a.showFace && a.card) drawCardFaceRaw(ctx, a.card, 0, 0, a.currentWidth, a.currentHeight, s);
        else drawCardBackRaw(ctx, 0, 0, a.currentWidth, a.currentHeight, s);
        ctx.restore();
      }
      return !done;
    });

    animFrameRef.current = requestAnimationFrame(render);
  }, [dims, gameState, hovered, powerSel, getPlayerPositions, initPhase, revealPhase, initSelected, revealedIndices, burnPhase, burnSelected, activePower]);

  // Card drawing helpers
  const drawCardFace = (ctx, c, x, y, w, h, hov, s) => {
    ctx.save();
    if (hov) { ctx.shadowColor = 'rgba(138,43,226,0.5)'; ctx.shadowBlur = 10; }
    else { ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2; }
    drawCardFaceRaw(ctx, c, x, y + (hov ? -4 * s : 0), w, h, s);
    ctx.restore();
  };
  
  const drawCardFaceRaw = (ctx, c, x, y, w, h, s) => {
    const img = imgsRef.current.cards[`${c.value}${c.suit}`];
    if (img) {
      ctx.save();
      roundRect(ctx, x, y, w, h, 4 * s);
      ctx.clip();
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
    } else {
      const red = c.suit === '♥' || c.suit === '♦';
      ctx.fillStyle = '#fff';
      roundRect(ctx, x, y, w, h, 4 * s);
      ctx.fill();
      ctx.fillStyle = red ? '#dc143c' : '#1a1a2e';
      ctx.font = `bold ${11 * s}px Poppins,sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.value, x + w / 2, y + h * 0.32);
      ctx.font = `${15 * s}px serif`;
      ctx.fillText(c.suit, x + w / 2, y + h * 0.65);
    }
  };
  
  const drawCardBack = (ctx, x, y, w, h, hov, s) => {
    ctx.save();
    if (hov) { ctx.shadowColor = 'rgba(138,43,226,0.5)'; ctx.shadowBlur = 8; }
    else { ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2; }
    drawCardBackRaw(ctx, x, y + (hov ? -4 * s : 0), w, h, s);
    ctx.restore();
  };
  
  const drawCardBackRaw = (ctx, x, y, w, h, s) => {
    const img = imgsRef.current.back;
    if (img) {
      ctx.save();
      roundRect(ctx, x, y, w, h, 4 * s);
      ctx.clip();
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#8a2be2');
      g.addColorStop(1, '#dc143c');
      ctx.fillStyle = g;
      roundRect(ctx, x, y, w, h, 4 * s);
      ctx.fill();
    }
  };
  
  const roundRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  useEffect(() => { render(); return () => { if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current); }; }, [render]);

  // Interactions
  const inRect = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const pos = cardPosRef.current;
    let h = null;
    if (!initPhase && !activePower) {
      if (inRect(mx, my, pos.deck)) h = 'deck';
      else if (inRect(mx, my, pos.discard)) h = 'discard';
    }
    if (!h) {
      for (const [sid, d] of Object.entries(pos.players)) {
        for (let i = 0; i < d.cards.length; i++) {
          if (d.cards[i] && inRect(mx, my, d.cards[i])) {
            h = { type: 'playerCard', socketId: sid, cardIndex: i };
            break;
          }
        }
        if (h) break;
      }
    }
    setHovered(h);
    canvas.style.cursor = h ? 'pointer' : 'default';
  };

  const handleClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const pos = cardPosRef.current, myPlayer = getArrangedPlayers()[0], mySid = myPlayer?.socketId;

    // Phase initiale - sélection des cartes
    if (initPhase && !revealPhase && !initConfirmed && pos.players[mySid]) {
      for (let i = 0; i < pos.players[mySid].cards.length; i++) {
        if (pos.players[mySid].cards[i] && inRect(mx, my, pos.players[mySid].cards[i])) {
          setInitSelected(prev => {
            if (prev.includes(i)) return prev.filter(x => x !== i);
            if (prev.length < 2) return [...prev, i];
            return prev;
          });
          return;
        }
      }
      return;
    }
    
    if (burnPhase && pos.players[mySid]) {
      for (let i = 0; i < pos.players[mySid].cards.length; i++) {
        if (pos.players[mySid].cards[i] && inRect(mx, my, pos.players[mySid].cards[i])) {
          setBurnSelected(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i]);
          return;
        }
      }
      return;
    }
    
    if (activePower) {
      for (const [sid, d] of Object.entries(pos.players)) {
        if (activePower.type === 'ADD_CARD' && sid === mySid) continue;
        for (let i = 0; i < d.cards.length; i++) {
          if (d.cards[i] && inRect(mx, my, d.cards[i])) {
            const ei = powerSel.findIndex(z => z.socketId === sid && z.cardIndex === i);
            if (ei >= 0) setPowerSel(p => p.filter((_, idx) => idx !== ei));
            else if (activePower.type === 'EXCHANGE' && powerSel.length < 2) setPowerSel(p => [...p, { socketId: sid, cardIndex: i }]);
            else if (activePower.type !== 'EXCHANGE') setPowerSel([{ socketId: sid, cardIndex: i }]);
            return;
          }
        }
      }
      return;
    }
    
    if (inRect(mx, my, pos.deck)) { handleDrawCard(); return; }
    if (inRect(mx, my, pos.discard)) { handleTakeDiscard(); return; }
  };

  // Game actions
  const handleDrawCard = () => {
    if (drawnCard) return;
    const mp = getArrangedPlayers()[0];
    if (gameState?.currentPlayerId !== mp?.socketId) return addLog('⚠️ Pas votre tour', 'warning');
    if (gameState?.turnPhase !== 'draw') return addLog('⚠️ Impossible', 'warning');
    gameService.drawCard();
  };
  
  const handleTakeDiscard = () => {
    if (drawnCard) return;
    const mp = getArrangedPlayers()[0];
    if (gameState?.currentPlayerId !== mp?.socketId) return addLog('⚠️ Pas votre tour', 'warning');
    if (gameState?.turnPhase !== 'draw') return addLog('⚠️ Impossible', 'warning');
    if (!gameState?.lastDiscarded) return addLog('⚠️ Défausse vide', 'warning');
    gameService.takeDiscard();
  };
  
  const handleConfirmInit = () => {
    if (initSelected.length !== 2) return addLog('⚠️ Sélectionnez 2 cartes', 'warning');
    setInitConfirmed(true);
    gameService.chooseInitialCards(initSelected);
    addLog('✓ Cartes choisies !', 'success', currentUsername);
  };
  
  const handleExchange = () => {
    if (!drawnCard || selectedIdx === null) return addLog('⚠️ Sélectionnez une carte', 'warning');
    gameService.playCard(selectedIdx);
    setDrawnCard(null);
    setSelectedIdx(null);
    setShowModal(false);
    setIsFromDiscard(false);
  };
  
  const handleDiscard = () => {
    if (!drawnCard) return;
    if (isFromDiscard) return addLog('⚠️ Échangez cette carte', 'warning');
    gameService.discardDrawnCard();
    setDrawnCard(null);
    setSelectedIdx(null);
    setShowModal(false);
    setIsFromDiscard(false);
  };
  
  const handleConfirmPower = () => {
    if (!activePower) return;
    if (activePower.type === 'PEEK' && powerSel.length === 1) {
      gameService.usePowerPeek(powerSel[0].socketId, powerSel[0].cardIndex);
    } else if (activePower.type === 'EXCHANGE' && powerSel.length === 2) {
      gameService.usePowerExchange(powerSel[0].socketId, powerSel[0].cardIndex, powerSel[1].socketId, powerSel[1].cardIndex);
    } else if (activePower.type === 'ADD_CARD' && powerSel.length === 1) {
      gameService.usePowerAddCard(powerSel[0].socketId);
    }
    setPowerSel([]);
  };

  const myPlayer = getArrangedPlayers()[0];
  const isMyTurn = gameState?.currentPlayerId === myPlayer?.socketId;
  const power = drawnCard ? getCardPower(drawnCard) : null;
  const canConfirmPow = activePower && ((activePower.type === 'EXCHANGE' && powerSel.length === 2) || (activePower.type !== 'EXCHANGE' && powerSel.length === 1));

  return (
    <div className="tamalou-game-container">
      {/* LEFT PANEL */}
      <div className="tamalou-left-panel">
        <div className="tlp-header">
          <span className="tlp-title">🎴 Tamalou</span>
          <button className="tlp-leave-btn" onClick={onBackToLobby}>Quitter</button>
        </div>
        
        <div className="tlp-logs">
          <div className="tlp-logs-header">📋 Historique</div>
          <div className="tlp-logs-content">
            {logs.map(l => (
              <div key={l.id} className={`tlp-log-entry ${l.type}`} style={l.color ? { borderLeftColor: l.color, background: `${l.color}15` } : {}}>
                <span className="tlp-log-time">{l.timestamp}</span>
                <span className="tlp-log-message">{l.message}</span>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>
        
        <div className="tlp-chat">
          <div className="tlp-chat-header">💬 Chat</div>
          <div className="tlp-chat-content">
            <div className="tlp-chat-placeholder">Bientôt...</div>
          </div>
          <div className="tlp-chat-input">
            <input type="text" placeholder="Message..." disabled />
            <button disabled>Envoyer</button>
          </div>
        </div>
        
        <div className="tlp-actions">
          {initPhase && !revealPhase && !initConfirmed && (
            <div className="tlp-action-panel initial">
              <div className="tlp-action-title">🎴 Choisissez 2 cartes</div>
              <div className="tlp-action-subtitle">à mémoriser</div>
              <div className="tlp-action-timer">{initTimer}s</div>
              <div className="tlp-action-info">Sélectionnées: {initSelected.length}/2</div>
              <button className="tlp-action-btn" onClick={handleConfirmInit} disabled={initSelected.length !== 2}>
                {initSelected.length === 2 ? '✓ Confirmer' : 'Choisir 2 cartes'}
              </button>
            </div>
          )}
          {initConfirmed && !revealPhase && initPhase && (
            <div className="tlp-action-panel initial">
              <div className="tlp-action-title">⏳ En attente</div>
              <div className="tlp-action-subtitle">des autres joueurs...</div>
            </div>
          )}
          {revealPhase && (
            <div className="tlp-action-panel reveal">
              <div className="tlp-action-title">👁️ Mémorisez !</div>
              <div className="tlp-action-subtitle">Vos cartes se cachent dans</div>
              <div className="tlp-action-timer">{revealTimer}s</div>
            </div>
          )}
          {burnPhase && (
            <div className="tlp-action-panel burn">
              <div className="tlp-action-title">🔥 BURN</div>
              <div className="tlp-burn-card">
                <span className={burnPhase.suit === '♥' || burnPhase.suit === '♦' ? 'red' : ''}>
                  {burnPhase.value}{burnPhase.suit}
                </span>
              </div>
              <div className="tlp-action-timer">{burnTimer}s</div>
            </div>
          )}
          {activePower && (
            <div className="tlp-action-panel power">
              <div className="tlp-action-title">
                {activePower.type === 'PEEK' ? '👁️' : activePower.type === 'EXCHANGE' ? '🔄' : '➕'} {getPowerName(activePower.type)}
              </div>
              <div className="tlp-action-info">
                {activePower.type === 'EXCHANGE' ? `${powerSel.length}/2` : powerSel.length > 0 ? '✓' : '...'}
              </div>
              <button className={`tlp-action-btn ${canConfirmPow ? 'ready' : ''}`} onClick={handleConfirmPower} disabled={!canConfirmPow}>OK</button>
            </div>
          )}
          {isMyTurn && gameState?.turnPhase === 'draw' && !initPhase && !burnPhase && !activePower && (
            <button className="tlp-tamalou-btn" onClick={() => gameService.announceTamalou()}>🎯 TAMALOU</button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <div className="tamalou-table-wrapper" ref={containerRef}>
        <canvas ref={canvasRef} className="tamalou-canvas" onMouseMove={handleMouseMove} onClick={handleClick} />
        
        {/* Overlay phase initiale */}
        {initPhase && !initConfirmed && !revealPhase && (
          <div className="init-overlay">
            <div className="init-overlay-content">
              <div className="init-overlay-icon">🎴</div>
              <div className="init-overlay-title">Choisissez 2 cartes</div>
              <div className="init-overlay-subtitle">Cliquez sur vos cartes pour les mémoriser</div>
              <div className="init-overlay-timer">{initTimer}</div>
              <div className="init-overlay-dots">
                <span className={`dot ${initSelected.length >= 1 ? 'active' : ''}`}></span>
                <span className={`dot ${initSelected.length >= 2 ? 'active' : ''}`}></span>
              </div>
            </div>
          </div>
        )}
        
        {/* Overlay révélation */}
        {revealPhase && (
          <div className="init-overlay reveal">
            <div className="init-overlay-content">
              <div className="init-overlay-icon">👁️</div>
              <div className="init-overlay-title">Mémorisez vos cartes !</div>
              <div className="init-overlay-subtitle">Elles vont se retourner...</div>
              <div className="init-overlay-timer">{revealTimer}</div>
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      {showModal && drawnCard && (
        <div className="tc-modal-overlay">
          <div className="tc-modal-content">
            <div className="tc-modal-left">
              <div className="tc-modal-title">Carte piochée</div>
              <div className="tc-drawn-card-container">
                <img src={getCardImagePath(drawnCard)} alt="" className="tc-drawn-card-img" onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling && (e.target.nextSibling.style.display = 'flex'); }} />
                <div className={`tc-drawn-card-fallback ${drawnCard.suit === '♥' || drawnCard.suit === '♦' ? 'red' : 'black'}`} style={{ display: 'none' }}>
                  <div className="tc-card-value">{drawnCard.value}</div>
                  <div className="tc-card-suit">{drawnCard.suit}</div>
                </div>
              </div>
              {power && !isFromDiscard && <div className={`tc-power-badge ${power.type.toLowerCase()}`}>{power.icon} {power.name}</div>}
            </div>
            <div className="tc-modal-separator" />
            <div className="tc-modal-right">
              <div className="tc-modal-subtitle">Échanger avec</div>
              <div className="tc-my-cards-grid">
                {myPlayer?.cards?.map((_, i) => (
                  <div key={i} className={`tc-my-card-slot ${selectedIdx === i ? 'selected' : ''}`} onClick={() => setSelectedIdx(i)}>
                    <img src={getCardBackPath()} alt="" className="tc-slot-card-img" onError={(e) => { e.target.style.display = 'none'; }} />
                    <span className="tc-card-index">{i + 1}</span>
                    {selectedIdx === i && <span className="tc-card-check">✓</span>}
                  </div>
                ))}
              </div>
              <div className="tc-modal-actions">
                <button className="tc-btn primary" onClick={handleExchange} disabled={selectedIdx === null}>Échanger</button>
                {!isFromDiscard && <button className="tc-btn secondary" onClick={handleDiscard}>Défausser</button>}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {peekCard && (
        <div className="tc-peek-modal">
          <div className="tc-peek-content">
            <div className="tc-peek-title">🔍 Révélée</div>
            <img src={getCardImagePath(peekCard)} alt="" className="tc-peek-card-img" />
            <div className="tc-peek-timer">{peekTimer}</div>
          </div>
        </div>
      )}
      
      {gameEnded && gameResults && (
        <div className="tc-end-modal">
          <div className="tc-end-content">
            <div className="tc-end-title">🏆 Fin !</div>
            <div className="tc-end-players">
              {gameResults.players?.sort((a, b) => a.roundScore - b.roundScore).map((p, i) => {
                const c = getColorForName(p.name);
                return (
                  <div key={p.socketId} className={`tc-end-player ${i === 0 ? 'winner' : ''}`} style={{ borderLeftColor: c.main }}>
                    <span className="tc-end-rank" style={{ background: c.light, color: c.main }}>{i + 1}</span>
                    <span className="tc-end-name">{p.name}</span>
                    <span className="tc-end-score">{p.roundScore}pts</span>
                  </div>
                );
              })}
            </div>
            <button className="tc-btn primary" onClick={onBackToLobby}>Retour</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TamalouCanvas;
