// msg.controller.js
import { Message } from '../models/msg.model.js'; // your mongoose model
import { dataClient } from '../socket_server/socket.js';        // your Redis client
import { io } from '../socket_server/socket.js';
const kPresence    = (uid)    => `presence:${uid}`;
 const createGroup = async (req, res) => {
    try { 
        const { groupName, userId } = req.body;

        if (!groupName || !userId) {
            return res.status(400).json({ error: 'Group name and members are required' });
        }

        //generate GroupId using snowflake

        

        return res.status(201).json({ message: 'Group created successfully' });
    } catch (err) {
        console.error('Error creating group:', err);  

    }
}
 const sendGroupMessage = async (req, res) => {
    try {
        const { from, groupId, content } = req.body;
    
        if (!from || !groupId || !content?.trim()) {
        return res.status(400).json({ error: 'All fields are required' });
        }
    
        // Save message in MongoDB
        const message = await Message.create({
        from,
        groupId,
        content: content.trim(),
        timestamp: new Date()
        });
    
        // Emit message to the group via Socket.IO
        io.to(groupId).emit('groupChat', {
        from,
        groupId,
        content: message.content,
        timestamp: message.timestamp
        });
    
        return res.status(201).json({
        message: 'Group message sent successfully',
        data: message
        });
    }
    
    catch (err) {
        console.error('Error in sendGroupMessage:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }

};

 const getAllDirectMessgaes = async (req, res) => {
    try {
        const { to, from } = req.params;
        const messages = await Message.find({
            $or: [
                { from: to, to: from },
                { from: from, to: to }
            ]
        }).sort({ timestamp: -1 });

        const sortedMessages = messages.sort((a, b) => {
            return new Date(a.createdAt) - new Date(b.createdAt);
          });
        const resp= await dataClient.hGetAll(kPresence(to));

        const lastSeen= resp.lastSeen ? new Date(resp.lastSeen).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }) : null;

        const status= resp.status || "offline";
        return res.status(200).json({data:sortedMessages,lastSeen:lastSeen,status:status});
    } catch (err) {
        console.error('Error fetching messages:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

 const getAllGroupMessages = async (req, res) => {
    try {
        const { groupId } = req.params;
        const messages = await Message.find({ groupId }).sort({ timestamp: 1 });
        return res.status(200).json(messages);
    } catch (err) {
        console.error('Error fetching group messages:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

export {getAllDirectMessgaes}



