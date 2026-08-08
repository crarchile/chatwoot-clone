import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

import authRoutes from './routes/auth.js';
import instancesRoutes from './routes/instances.js';
import conversationsRoutes from './routes/conversations.js';
import contactsRoutes from './routes/contacts.js';

import { webhookConnections } from './utils/data-store.js';

dotenv.config();

const app = express();
const server = createServer(app);

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  console.log('Cliente WebSocket conectado');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      console.log('Mensaje WS recibido:', data);
      
      if (data.type === 'register_webhook') {
        webhookConnections.set(data.instanceId, {
          ws,
          instanceId: data.instanceId
        });
        ws.send(JSON.stringify({ type: 'webhook_registered', instanceId: data.instanceId }));
      }
    } catch (error) {
      console.error('Error procesando mensaje WS:', error);
    }
  });
  
  ws.on('close', () => {
    console.log('Cliente WebSocket desconectado');
    for (const [key, value] of webhookConnections.entries()) {
      if (value.ws === ws) {
        webhookConnections.delete(key);
      }
    }
  });
});

export function broadcastToInstance(instanceId, data) {
  const connection = webhookConnections.get(instanceId);
  if (connection && connection.ws.readyState === WebSocket.OPEN) {
    connection.ws.send(JSON.stringify({
      type: 'new_message',
      instanceId,
      data
    }));
  }
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/instances', instancesRoutes);
app.use('/api/conversations', conversationsRoutes);
app.use('/api/contacts', contactsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  console.error('Error en servidor:', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`🔌 WebSocket disponible en ws://localhost:${PORT}/ws`);
  console.log(`📡 Evolution API URL: ${process.env.EVOLUTION_API_URL}`);
});

export default app;
