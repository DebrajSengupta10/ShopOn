import { io } from 'socket.io-client';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const derivedBackendOrigin = rawApiUrl ? rawApiUrl.replace(/\/api$/, '') : '';
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || derivedBackendOrigin || 'http://localhost:5000').replace(/\/+$/, '');

let socketInstance = null;

export const getSocket = () => {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 15,
      reconnectionDelay: 2000,
      autoConnect: true
    });
  }

  return socketInstance;
};

export default getSocket;
