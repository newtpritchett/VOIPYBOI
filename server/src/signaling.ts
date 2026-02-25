import { WebSocket } from 'ws';
import { ClientMessage, ServerMessage } from './types.js';
import {
  registerUser,
  removeUser,
  getSocket,
  getUsernameBySocket,
  broadcastUserList,
} from './rooms.js';

function send(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

export function handleMessage(ws: WebSocket, raw: string): void {
  let message: ClientMessage;
  try {
    message = JSON.parse(raw);
  } catch {
    return;
  }

  switch (message.type) {
    case 'register': {
      const username = message.username.trim();
      if (!username || username.length > 20) {
        send(ws, { type: 'register-error', reason: 'Invalid username' });
        return;
      }
      const success = registerUser(username, ws);
      if (!success) {
        send(ws, { type: 'register-error', reason: 'Username already taken' });
        return;
      }
      send(ws, { type: 'registered', username });
      broadcastUserList();
      break;
    }

    case 'call-offer': {
      const targetSocket = getSocket(message.target);
      const from = getUsernameBySocket(ws);
      if (!targetSocket || !from) return;
      send(targetSocket, {
        type: 'incoming-call',
        from,
        sdp: message.sdp,
      });
      break;
    }

    case 'call-answer': {
      const targetSocket = getSocket(message.target);
      const from = getUsernameBySocket(ws);
      if (!targetSocket || !from) return;
      send(targetSocket, {
        type: 'call-answered',
        from,
        sdp: message.sdp,
      });
      break;
    }

    case 'ice-candidate': {
      const targetSocket = getSocket(message.target);
      const from = getUsernameBySocket(ws);
      if (!targetSocket || !from) return;
      send(targetSocket, {
        type: 'ice-candidate',
        from,
        candidate: message.candidate,
      });
      break;
    }

    case 'call-reject': {
      const targetSocket = getSocket(message.target);
      const from = getUsernameBySocket(ws);
      if (!targetSocket || !from) return;
      send(targetSocket, {
        type: 'call-rejected',
        from,
      });
      break;
    }

    case 'call-hangup': {
      const targetSocket = getSocket(message.target);
      const from = getUsernameBySocket(ws);
      if (!targetSocket || !from) return;
      send(targetSocket, {
        type: 'call-ended',
        from,
      });
      break;
    }
  }
}

export function handleDisconnect(ws: WebSocket): void {
  const username = removeUser(ws);
  if (username) {
    broadcastUserList();
  }
}
