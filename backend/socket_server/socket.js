
// npm install express socket.io redis @socket.io/redis-adapter
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';

const app = express();
const server = http.createServer(app);

// Redis connection URL
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
// Redis clients for pub/sub
const pubClient = createClient({ url: redisUrl });
const subClient = pubClient.duplicate();
const dataClient = pubClient.duplicate();

// Connect Redis clients
await pubClient.connect();
await subClient.connect();
await dataClient.connect();

// Initialize Socket.IO with Redis adapter for scaling
const io = new Server(server, {
    cors: {
      origin: '*',                 // ⚠️ dev-only: allow any origin
      methods: ['GET', 'POST'],    // polling / upgrade methods
      allowedHeaders: ['Content-Type'],
      credentials: false           // true only if you use cookies
    }
  });
io.adapter(createAdapter(pubClient, subClient));


export {io,server,app,pubClient,subClient,dataClient};


