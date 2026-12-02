import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './ContactDetail.css';

function ContactDetail({ contact, onBack }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    const fetchMessages = async () => {
      if (!contact) return;
      try {
        const response = await axios.get(`/api/messages?contact_id=${contact.id}`);
        setMessages(response.data);
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };

    fetchMessages();
  }, [contact]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !contact) return;

    const message = {
      contactId: contact.id,
      content: newMessage,
      type: 'text',
      status: 'sent',
    };

    try {
      const response = await axios.post('/api/messages', message);
      setMessages([...messages, { ...message, id: response.data.id }]);
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  return (
    <div className="contact-detail">
      <div className="contact-header">
        <h2>{contact.name || 'Unknown Contact'}</h2>
        <div className="contact-info">
          <p><strong>Phone:</strong> {contact.phone_number}</p>
          <p><strong>Email:</strong> {contact.email || 'Not provided'}</p>
          <p><strong>Company:</strong> {contact.company || 'Not provided'}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${contact.status}`}>{contact.status}</span></p>
          <p><strong>Source:</strong> {contact.source}</p>
        </div>
        <button className="btn btn-primary" onClick={onBack}>
          ← Back to Contacts
        </button>
      </div>

      <div className="contact-content">
        <div className="messages-section">
          <h3>Message History</h3>
          <div className="messages-container">
            {messages.map(message => (
              <div key={message.id} className={`message-wrapper message-${message.direction || 'outbound'}`}>
                <p className="message-text">{message.content}</p>
                <span className={`message-status {message.status}`}>{message.status}</span>
              </div>
            ))}
            {messages.length === 0 && (
              <div className="empty-messages">No messages yet</div>
            )}
          </div>
        </div>

        <div className="send-message-container">
          <input
            type="text"
            className="message-input"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && newMessage.trim()) {
                sendMessage();
              }
            }}
          />
          <button className="btn btn-primary" onClick={sendMessage} disabled={!newMessage.trim()}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

export default ContactDetail;