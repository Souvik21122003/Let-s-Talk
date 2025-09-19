import connectToMongoDB from './db/db.connect.js';
import { runDm } from './socket_server/dm.js';
import { app, server} from './socket_server/socket.js';
import 'dotenv/config';  
// import { /router } from './routes/msg_routes.js';
import express from 'express';
import cors from 'cors';
import { userRouter } from './routes/user_routes.js';
import { MsgRouter } from './routes/msg_routes.js';

app.use(cors({ origin: true, credentials: true }));
// app.options('*', cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json())
// app.use("/api/messages", router);
app.use('/api/users', userRouter)
app.use('/api/msgs', MsgRouter);
const PORT = process.env.PORT || 3000;


server.listen(PORT, () => { 
  connectToMongoDB();
  runDm();
  console.log(`Server listening on port ${PORT}`);
});


