import { WebSocket } from 'ws';
import { UserListMessage } from './types.js';

const users = new Map<string, WebSocket>();

export function registerUser(username: string, ws: WebSocket): boolean {
  if (users.has(username)) {
    return false;
  }
  users.set(username, ws);
  return true;
}

export function removeUser(ws: WebSocket): string | null {
  for (const [username, socket] of users) {
    if (socket === ws) {
      users.delete(username);
      return username;
    }
  }
  return null;
}

export function getSocket(username: string): WebSocket | undefined {
  return users.get(username);
}

export function getUsernameBySocket(ws: WebSocket): string | null {
  for (const [username, socket] of users) {
    if (socket === ws) {
      return username;
    }
  }
  return null;
}

export function getOnlineUsers(): string[] {
  return Array.from(users.keys());
}

export function broadcastUserList(): void {
  const message: UserListMessage = {
    type: 'user-list',
    users: getOnlineUsers(),
  };
  const payload = JSON.stringify(message);
  for (const socket of users.values()) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(payload);
    }
  }
}
