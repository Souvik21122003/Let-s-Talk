import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export default function App() {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    // Connect to backend
    const newSocket = io('http://localhost:3000');
    setSocket(newSocket);

    // Listen for incoming chat messages
    newSocket.on('chat message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => newSocket.disconnect();
  }, []);

  const sendMessage = () => {
    if (input.trim() && socket) {
      socket.emit('chat message', input.trim());
      setInput('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') sendMessage();
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow p-4">
        <h1 className="text-xl font-bold mb-4 text-center">Socket.IO Chat</h1>
        <div className="h-64 overflow-y-auto mb-4 border rounded p-2">
          {messages.map((msg, idx) => (
            <div key={idx} className="mb-1">
              <span className="text-gray-800">{msg}</span>
            </div>
          ))}
        </div>
        <div className="flex">
          <input
            className="flex-1 p-2 border rounded-l-lg focus:outline-none"
            type="text"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <button
            className="p-2 bg-blue-500 text-white rounded-r-lg hover:bg-blue-600"
            onClick={sendMessage}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
