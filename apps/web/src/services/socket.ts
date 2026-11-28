import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io('/', {
      withCredentials: true,
      autoConnect: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('🔌 Connected to Discord Clone real-time socket');
    });

    socket.on('disconnect', reason => {
      console.log('🔌 Disconnected from socket:', reason);
    });
  }
  return socket;
}
