import React, { useState, useEffect } from 'react';
import './App.css';
import ContactList from './components/ContactList';
import ChatInterface from './components/ChatInterface';
import ContactDetail from './components/ContactDetail';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import CampaignManagement from './components/CampaignManagement';

function App() {
  const [view, setView] = useState('contacts');
  const [selectedContact, setSelectedContact] = useState(null);

  return (
    <div className="App">
      <header className="header">
        <div className="logo">WhatsApp CRM</div>
        <nav className="nav">
          <button className={`nav-link ${view === 'contacts' ? 'active' : ''}`} onClick={() => setView('contacts')}>Contacts</button>
          <button className={`nav-link ${view === 'messages' ? 'active' : ''}`} onClick={() => setView('messages')}>Messages</button>
          <button className={`nav-link ${view === 'analytics' ? 'active' : ''}`} onClick={() => setView('analytics')}>Analytics</button>
          <button className={`nav-link ${view === 'settings' ? 'active' : ''}`} onClick={() => setView('settings')}>Settings</button>
        </nav>
      </header>

      <main className="dashboard">
        {view === 'contacts' && (
          <section className="section">
            <div className="section-header">
              <h2>Contacts</h2>
              <button className="btn btn-primary" onClick={() => setSelectedContact(null)}>
                Add Contact
              </button>
            </div>
            <ContactList onContactSelect={(contact) => {
              setSelectedContact(contact);
              setView('messages');
            }} />
          </section>
        )}

        {view === 'messages' && (
          <section className="section">
            <div className="section-header">
              <button className="btn btn-secondary" onClick={() => setView('contacts')} style={{ marginBottom: '1rem' }}>
                ← Back to Contacts
              </button>
              <h2>Chat - {selectedContact ? selectedContact.name || selectedContact.phone_number : 'Select a contact'}</h2>
            </div>
            {selectedContact ? (
              <ChatInterface contact={selectedContact} />
            ) : (
              <p className="empty-state">Select a contact to start chatting</p>
            )}
          </section>
        )}

        {view === 'analytics' && (
          <section className="section">
            <h2>Analytics Dashboard</h2>
            <AnalyticsDashboard />
          </section>
        )}

        {view === 'settings' && (
          <section className="section">
            <h2>Settings</h2>
            <div className="settings-card">
              <h3>WhatsApp Business API Configuration</h3>
              <form className="settings-form">
                <div className="form-group">
                  <label>Phone Number ID</label>
                  <input type="text" placeholder="your_phone_number_id" />
                </div>
                <div className="form-group">
                  <label>Access Token</label>
                  <input type="password" placeholder="your_access_token" />
                </div>
                <div className="form-group">
                  <label>Webhook Verify Token</label>
                  <input type="text" placeholder="webhook_verify_token" />
                </div>
                <div className="form-group">
                  <label>Company Name</label>
                  <input type="text" defaultValue="WhatsApp CRM" />
                </div>
                <button type="submit" className="btn btn-primary">Save Settings</button>
              </form>
              <div className="api-status">
                <span className="status-indicator status-connected">●</span>
                <span>API Connected</span>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;