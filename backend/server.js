const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const GameManager = require('./game/GameManager');
const LobbyManager = require('./game/LobbyManager');
const socketHandler = require('./socket/socketHandler');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // En prod, mettre l'URL exacte du frontend
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Instances globales
const gameManager = new GameManager();
const lobbyManager = new LobbyManager();

// Routes HTTP basiques
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    games: gameManager.getGamesCount(),
    players: lobbyManager.getPlayerCount()
  });
});

app.get('/stats', (req, res) => {
  res.json(gameManager.getGlobalStats());
});

// Gestion des connexions Socket.io
io.on('connection', (socket) => {
  console.log(`🔌 Nouveau joueur connecté: ${socket.id}`);
  
  // Passer le socket au handler
  socketHandler(socket, io, gameManager, lobbyManager);
  
  socket.on('disconnect', () => {
    console.log(`❌ Joueur déconnecté: ${socket.id}`);
    gameManager.handleDisconnect(socket.id, io, lobbyManager);
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🎮 Serveur Tamalou lancé sur le port ${PORT}`);
  console.log(`📡 Socket.io prêt pour les connexions`);
});

module.exports = { io, gameManager, lobbyManager };