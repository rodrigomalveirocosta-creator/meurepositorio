import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import http from 'http';

// Importar middlewares
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Importar rotas
import authRoutes from './routes/auth';
import coachRoutes from './routes/coaches';
import trainingRoutes from './routes/training';
import checkinRoutes from './routes/checkins';
import chatRoutes from './routes/chat';

// Carregar variáveis de ambiente
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configurar CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:19006',
  credentials: true,
}));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API está funcionando corretamente',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/coaches', coachRoutes);
app.use('/api/training', trainingRoutes);
app.use('/api/checkins', checkinRoutes);
app.use('/api/chat', chatRoutes);

// Swagger documentation endpoint (placeholder)
app.get('/api/docs', (req, res) => {
  res.json({
    success: true,
    message: 'Documentação da API',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        refresh: 'POST /api/auth/refresh',
        logout: 'POST /api/auth/logout',
        me: 'GET /api/auth/me',
      },
      coaches: {
        clients: 'GET /api/coaches/clients',
        clientDetails: 'GET /api/coaches/client/:clientId',
        dashboard: 'GET /api/coaches/dashboard',
      },
      training: {
        programs: 'GET /api/training/programs',
        today: 'GET /api/training/today',
        log: 'POST /api/training/log',
        history: 'GET /api/training/history',
      },
      checkins: {
        create: 'POST /api/checkins',
        myCheckins: 'GET /api/checkins/my',
        clientCheckins: 'GET /api/checkins/client/:clientId',
      },
      chat: {
        conversations: 'GET /api/chat/conversations',
        conversation: 'GET /api/chat/conversation/:userId',
        sendMessage: 'POST /api/chat/message',
      },
    },
  });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Criar servidor HTTP
const server = http.createServer(app);

// Configurar Socket.IO para chat em tempo real
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:19006',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

// Disponibilizar io para as rotas
app.set('io', io);

// Socket.IO connection handler
io.on('connection', (socket) => {
  console.log(`Cliente conectado: ${socket.id}`);

  // Entrar numa sala de conversa específica
  socket.on('join-conversation', (conversationId: string) => {
    socket.join(conversationId);
    console.log(`Cliente ${socket.id} entrou na conversa ${conversationId}`);
  });

  // Sair de uma sala de conversa
  socket.on('leave-conversation', (conversationId: string) => {
    socket.leave(conversationId);
    console.log(`Cliente ${socket.id} saiu da conversa ${conversationId}`);
  });

  // Enviar mensagem em tempo real
  socket.on('send-message', async (data: {
    conversationId: string;
    senderId: string;
    content: string;
    messageType?: string;
  }) => {
    // Emitir para todos na conversa exceto o remetente
    socket.to(data.conversationId).emit('new-message', {
      conversationId: data.conversationId,
      senderId: data.senderId,
      content: data.content,
      messageType: data.messageType || 'text',
      createdAt: new Date().toISOString(),
    });
  });

  // Confirmar leitura de mensagem
  socket.on('message-read', (data: { messageId: string; conversationId: string }) => {
    socket.to(data.conversationId).emit('message-read', {
      messageId: data.messageId,
    });
  });

  // Typing indicator
  socket.on('typing', (data: { conversationId: string; userId: string }) => {
    socket.to(data.conversationId).emit('user-typing', {
      userId: data.userId,
      conversationId: data.conversationId,
    });
  });

  socket.on('stop-typing', (data: { conversationId: string; userId: string }) => {
    socket.to(data.conversationId).emit('user-stop-typing', {
      userId: data.userId,
      conversationId: data.conversationId,
    });
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`Cliente desconectado: ${socket.id}`);
  });
});

// Iniciar servidor
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║   Fitness Coach API - Servidor Iniciado       ║
╠════════════════════════════════════════════════╣
║   URL: http://localhost:${PORT}                 ║
║   Ambiente: ${process.env.NODE_ENV || 'development'}                          ║
║   WebSocket: Ativo                            ║
╚════════════════════════════════════════════════╝
  `);
});

export default app;
