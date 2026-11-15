import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { ClientToServerEvents, ServerToClientEvents } from '@territoria/shared';
import { setupSocketHandlers } from './network/socketHandler';

const app = express();
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: '*', // For development, allow any origin. Update for production.
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Territoria Backend is running');
});

// Setup socket logic
setupSocketHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
