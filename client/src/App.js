import React from 'react';
import './App.css';
import ContactList from './components/ContactList';
import ChatInterface from './components/ChatInterface';

function App() {
  return (
    <div className="App">
      <header className="header">
        <div className="logo">WhatsApp CRM</div>
        <nav className="nav">
          <a href="#">Contacts</a>
          <a href="#">Messages</a>
          <a href="#">Analytics</a>
          <a href="#">Settings</a>
        </nav>
      </header>

      <main className="dashboard">
        <section className="section">
          <h2>Contacts</h2>
          <ContactList />
        </section>

        <section className="section">
          <h2>Chat Interface</h2>
          <ChatInterface />
        </section>
      </main>
    </div>
  );
}

export default App;