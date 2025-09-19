// runDm.js  ───────────────────────────────────────────────────────────────
import { Message } from '../models/msg.model.js';
import { userModel } from '../models/user.model.js';
import { io, dataClient } from './socket.js';   // pubClient/subClient not needed

export function runDm() {

const kRoomMembers = (roomId) => `room:${roomId}:members`; // SET of uids
const kRoomMeta    = (roomId) => `room:${roomId}:meta`;    // HASH name/owner/createdAt
const kUserRooms   = (uid)    => `userrooms:${uid}`;       // SET of roomIds
const kSocketId    = (uid)    => `socket:${uid}`;          // STRING socket.id
const kPresence    = (uid)    => `presence:${uid}`;
     // HASH status,lastSeen

  io.on('connection', async (socket) => {
    const uid = socket.handshake.auth?.userId;
    

    if (uid) {
      
                try {
        
          const user = await userModel.findById(uid).lean();

          await dataClient.sAdd("online_users", String(uid));

          await dataClient.hSet(`user:${uid}:info`, {
              fullName: String(user.fullName),
              _id: String(user._id),
              username: String(user.username),
              profilePicture: String(user.profilePicture),
          });


        const ids = await dataClient.sMembers("online_users");
        const uniqueIds = [...new Set(ids)]; // remove duplicates

          
        const users = await Promise.all(
          uniqueIds.map(async (id) => {
            return await dataClient.hGetAll(`user:${id}:info`);
          })
        );
        

        io.emit("getOnlineUsers", users);
        
        
        // live socket
        await dataClient.set(kSocketId(uid), socket.id);
        const pKey  = kPresence(uid);
        const pType = await dataClient.type(pKey);

        if (pType !== "hash" && pType !== "none") await dataClient.del(pKey);

        await dataClient.hSet(pKey, { status: "online", lastSeen:new Date().toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })});
        
        
        
    
      } catch (err) {
        console.error('Redis presence init failed:', err);
      }

    }



    // socket.on("group:create", async ({ name, members = [] }, ack = () => {}) => {
    //   try {
    //     const roomId = crypto.randomUUID();     // your Snowflake can go here instead
    //     const all    = Array.from(new Set([uid, ...members.map(String)]));

    //     await dataClient.sAdd(kRoomMembers(roomId), all);
    //     await dataClient.hSet(kRoomMeta(roomId), {
    //       name: name || roomId,
    //       owner: uid,
    //       createdAt: new Date().toISOString(),
    //     });
    //     for (const u of all) await dataClient.sAdd(kUserRooms(u), roomId);

    //     // Make the room "exist" in Socket.IO by joining sockets
    //     socket.join(roomId); // creator
    //     const socketKeys = all.map(kSocketId);
    //     const sids = (await dataClient.mGet(socketKeys)).filter(Boolean);
    //     if (sids.length) {
    //       // remote-join any online members across the cluster
    //       await io.in(sids).socketsJoin(roomId);
    //     }

    //     ack({ ok: true, roomId });
    //   } catch (err) {
    //     console.error("group:create", err);
    //     ack({ ok: false, error: err.message });
    //   }
    // });

    // ─── 2. direct-message handler ───
    socket.on('dm', async ({ to, text }) => {
      try {
        if (!to || !text) throw new Error('Invalid payload');

        // 2-a  Persist exactly once (idempotent on clientId)
        const doc = await Message.create({
            from: uid,
            to,
            content: text,// keep or drop, up to you
            timestamp: new Date()
          });

        // 2-b  Live delivery if recipient online
        try {
          const targetSocketId = await dataClient.get(`socket:${to}`);
          
          if (targetSocketId) io.to(targetSocketId).emit('dm', doc.toObject());
        } catch (e) {
          console.error('Redis lookup failed:', e);
        }

      } catch (err) {
        console.error('DM handler error:', err);
      }
    });

    socket.on("group:create", async ({ name, members = [] }, ack = () => {}) => {
      try {
        const roomId = crypto.randomUUID();     // your Snowflake can go here instead
        const all    = Array.from(new Set([uid, ...members.map(String)]));

        await dataClient.sAdd(kRoomMembers(roomId), all);
        await dataClient.hSet(kRoomMeta(roomId), {
          name: name || roomId,
          owner: uid,
          createdAt: new Date().toISOString(),
        });
        for (const u of all) await dataClient.sAdd(kUserRooms(u), roomId);

        // Make the room "exist" in Socket.IO by joining sockets
        socket.join(roomId); // creator
        const socketKeys = all.map(kSocketId);
        const sids = (await dataClient.mGet(socketKeys)).filter(Boolean);
        if (sids.length) {
          // remote-join any online members across the cluster
          await io.in(sids).socketsJoin(roomId);
        }

        ack({ ok: true, roomId });
      } catch (err) {
        console.error("group:create", err);
        ack({ ok: false, error: err.message });
      }
    });

    socket.on("group:create", async ({ name, members = [] }, ack = () => {}) => {
      try {
        const roomId = crypto.randomUUID();     // your Snowflake can go here instead
        const all    = Array.from(new Set([uid, ...members.map(String)]));

        await dataClient.sAdd(kRoomMembers(roomId), all);
        await dataClient.hSet(kRoomMeta(roomId), {
          name: name || roomId,
          owner: uid,
          createdAt: new Date().toISOString(),
        });
        for (const u of all) await dataClient.sAdd(kUserRooms(u), roomId);

        // Make the room "exist" in Socket.IO by joining sockets
        socket.join(roomId); // creator
        const socketKeys = all.map(kSocketId);
        const sids = (await dataClient.mGet(socketKeys)).filter(Boolean);
        if (sids.length) {
          // remote-join any online members across the cluster
          console.log("joining" ,sids, roomId);
          
          await io.in(sids).socketsJoin(roomId);

          io.to(sids).emit("group:joined", {
            roomId,
            invitedBy: uid,
            at: Date.now()
          });

          console.log("group:joined", roomId, uid,sids);
          
          
        }

        ack({ ok: true, roomId });
      } catch (err) {
        console.error("group:create", err);
        ack({ ok: false, error: err.message });
      }
    });

    /* Join a group */
    socket.on("group:join", async ({ roomId }, ack = () => {}) => {
      try {
        if (!roomId) throw new Error("roomId required");
        await dataClient.sAdd(kRoomMembers(roomId), uid);
        await dataClient.sAdd(kUserRooms(uid), roomId);
        socket.join(roomId);
        io.to(roomId).emit("group:system", { type: "join", uid, roomId, at: Date.now() });
        ack({ ok: true });
      } catch (err) {
        ack({ ok: false, error: err.message });
      }
    });

    /* Leave a group */
    socket.on("group:leave", async ({ roomId }, ack = () => {}) => {
      try {
        if (!roomId) throw new Error("roomId required");
        await dataClient.sRem(kRoomMembers(roomId), uid);
        await dataClient.sRem(kUserRooms(uid), roomId);
        socket.leave(roomId);
        io.to(roomId).emit("group:system", { type: "leave", uid, roomId, at: Date.now() });

        // optional cleanup if empty
        const remain = await dataClient.sCard(kRoomMembers(roomId));
        if (remain === 0) {
          await Promise.all([dataClient.del(kRoomMembers(roomId)), dataClient.del(kRoomMeta(roomId))]);
        }
        ack({ ok: true });
      } catch (err) {
        ack({ ok: false, error: err.message });
      }
    });

    /* Send a group message */
    socket.on("group:message", async ({ roomId, text }, ack = () => {}) => {
      try {
        if (!roomId || !text) throw new Error("roomId & text required");

        const isMember = await dataClient.sIsMember(kRoomMembers(roomId), uid);
        if (!isMember) throw new Error("not a member");

        const doc = await Message.create({
          groupId:roomId, from: uid, content: text, timestamp: new Date(),
        });

        io.to(roomId).emit("group:message:recv", {
          roomid:roomId,
          from: uid,
          text : text,
          timestamp: new Date().toISOString(),
        });
        ack({ ok: true, id: doc._id });
      } catch (err) {
        ack({ ok: false, error: err.message });
      }
    });

    /* Listing helpers (optional) */
    socket.on("group:list:mine", async (_, ack = () => {}) => {
      try {
        const rooms = await dataClient.sMembers(kUserRooms(uid));
        ack({ ok: true, rooms });
      } catch (e) {
        ack({ ok: false, error: e.message });
      }
    });

    socket.on("group:list:members", async ({ roomId }, ack = () => {}) => {
      try {
        const members = await dataClient.sMembers(kRoomMembers(roomId));
        ack({ ok: true, members });
      } catch (e) {
        ack({ ok: false, error: e.message });
      }
    });

    /* Disconnect cleanup */
    socket.on("disconnect", async () => {
      try {
        await dataClient.hSet(kPresence(uid), { status: "offline", lastSeen: new Date().toISOString() });
        await dataClient.del(kSocketId(uid));
         await dataClient.sRem("online_users", uid);


        io.emit("getOnlineUsers", {
          onlineUsers: await dataClient.sMembers('online_users')
        });

      } catch (e) {
        console.error("disconnect cleanup failed", e);
      }
    });
  });
}

