import { io } from 'socket.io-client';
import { API_URL } from './api.js';

// Default namespace only — /p2p is reserved for backend node-to-node traffic.
export const socket = io(API_URL, {
  autoConnect: true,
  transports: ['websocket', 'polling']
});

export default socket;
