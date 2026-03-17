import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { SwarmCoordinator } from './orchestrator/SwarmCoordinator';
import { logger } from './utils/logger';
import { SwarmConfig, Agent } from './types/Swarm';

const app = express();
const server = createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const swarmCoordinator = new SwarmCoordinator();

// Middleware
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    activeSwarms: swarmCoordinator.listActiveSwarms().length
  });
});

// Criar swarm
app.post('/swarm/create', async (req, res) => {
  try {
    const config: SwarmConfig = req.body;
    const swarm = await swarmCoordinator.createSwarm(config);

    io.emit('swarm:created', { swarmId: swarm.id });

    res.status(201).json({
      success: true,
      swarmId: swarm.id,
      swarm
    });
  } catch (error) {
    logger.error('Error creating swarm:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Executar swarm
app.post('/swarm/:id/execute', async (req, res) => {
  try {
    const { id } = req.params;

    io.emit('swarm:started', { swarmId: id });

    const result = await swarmCoordinator.executeSwarm(id);

    io.emit('swarm:complete', { swarmId: id, result });

    res.json({
      success: true,
      result
    });
  } catch (error) {
    logger.error('Error executing swarm:', error);

    io.emit('swarm:failed', {
      swarmId: req.params.id,
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Obter status do swarm
app.get('/swarm/:id', (req, res) => {
  const { id } = req.params;
  const swarm = swarmCoordinator.getSwarmStatus(id);

  if (!swarm) {
    res.status(404).json({
      success: false,
      error: 'Swarm not found'
    });
    return;
  }

  res.json({
    success: true,
    swarm
  });
});

// Listar swarms
app.get('/swarms', (req, res) => {
  const swarms = swarmCoordinator.listActiveSwarms();

  res.json({
    success: true,
    swarms,
    count: swarms.length
  });
});

// Cancelar swarm
app.post('/swarm/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    await swarmCoordinator.cancelSwarm(id);

    io.emit('swarm:cancelled', { swarmId: id });

    res.json({
      success: true,
      message: 'Swarm cancelled'
    });
  } catch (error) {
    logger.error('Error cancelling swarm:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Socket.IO connection
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });

  socket.on('subscribe:swarm', (swarmId: string) => {
    socket.join(`swarm:${swarmId}`);
    logger.info(`Client ${socket.id} subscribed to swarm ${swarmId}`);
  });
});

// Cleanup job (executa a cada hora)
setInterval(() => {
  swarmCoordinator.cleanupOldSwarms();
}, 3600000);

// Start server
server.listen(PORT, () => {
  logger.info(`Swarm Coordinator server running on port ${PORT}`);
  logger.info(`WebSocket server ready`);
});

export default app;
