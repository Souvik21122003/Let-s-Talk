import { runDm } from './dm.js';
import {io,server, app, pubClient, subClient, dataClient} from './socket.js';

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => { 
  console.log(`Server listening on port ${PORT}`);
});
runDm();


