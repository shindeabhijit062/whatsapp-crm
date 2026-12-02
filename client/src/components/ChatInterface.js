import React, { useState } from 'react';
import axios from 'axios';
import './ChatInterface.css';

function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);

  const handleSend = async () => {
    if (!input.trim() || !selectedContact) return;

    const message = {
      contactId: selectedContact.id,
      content: input,
      type: 'text',
      status: 'sent',
    };

    try {
      const response = await axios.post('/api/messages', message);
      setMessages([...messages, { ...message, id: response.data.id }]);
      setInput('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="chat-interface">
      {selectedContact ? (
        <>
          <div className="chat-header">
            <h3>{selectedContact.name}</h3>
            <button onClick={() => setSelectedContact(null)}>Close</button>
          </div>
          <div className="chat-messages">
            {messages.map(message => (
              <div
                key={message.id}
                className={`message message-${message.direction || 'outbound'}`}
              >
                <p>{message.content}</p>
                <span className="message-status">{message.status}</span>
              </div>
            ))}
          </div>
          <div className="chat-input">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
            />
            <button onClick={handleSend}>Send</button>
          </div>
        </>
      ) : (
        <p>Select a contact to start chatting</p>
      )}
    </div>
  );
}

export default ChatInterface;