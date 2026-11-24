import http from 'http';
import { createApp } from './app';
import { initializeSockets } from './sockets';
import { config } from './config';

const app = createApp();
const server = http.createServer(app);

initializeSockets(server);

server.listen(config.port, '0.0.0.0', () => {
  console.log(`🚀 Discord Clone API running at http://localhost:${config.port}`);
  console.log(`🔌 Socket.IO server ready for connections`);
});

export { app, server };
