import {io, app, pubClient, subClient, dataClient} from './socket.js';

 async function runDm (){

  io.on('connection', async(socket) => {
    console.log(`user connected: ${socket.id}`);
    // console.log(`user connected with auth: ${JSON.stringify(socket.handshake)}`);
    const {uid}=socket?.handshake?.auth;
    if (uid) {
        await dataClient.set(`socket:${uid}`, socket.id);
    }
  });

};
