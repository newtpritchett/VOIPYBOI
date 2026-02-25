import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { handleMessage, handleDisconnect } from './signaling.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const HEARTBEAT_INTERVAL = 30_000;

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', connections: wss.clients.size });
});

// Track alive state on each socket
const aliveMap = new WeakMap<WebSocket, boolean>();

wss.on('connection', (ws) => {
  aliveMap.set(ws, true);

  ws.on('pong', () => {
    aliveMap.set(ws, true);
  });

  ws.on('message', (data) => {
    handleMessage(ws, data.toString());
  });

  ws.on('close', () => {
    handleDisconnect(ws);
  });

  ws.on('error', () => {
    handleDisconnect(ws);
  });
});

// Heartbeat: ping every 30s, terminate unresponsive clients
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (aliveMap.get(ws) === false) {
      handleDisconnect(ws);
      ws.terminate();
      return;
    }
    aliveMap.set(ws, false);
    ws.ping();
  });
}, HEARTBEAT_INTERVAL);

wss.on('close', () => {
  clearInterval(heartbeat);
});

server.listen(PORT, () => {
  console.log(`VOIPYBOI signaling server running on port ${PORT}`);
});
